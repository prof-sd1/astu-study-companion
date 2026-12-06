import { NextResponse } from "next/server";
import chroma from "@/lib/chroma";
import {
  getCollectionName,
  getGeminiClient,
  logServerError,
  safeServerError,
  statusFromError,
} from "@/lib/serverConfig";

export const runtime = "nodejs";
export const maxDuration = 120;
const MAX_QUESTION_LENGTH = 2_000;

export async function POST(request) {
  try {
    let body;
    try { body = await request.json(); } catch { return NextResponse.json({ success: false, error: "Request body must be valid JSON." }, { status: 400 }); }
    const question = body?.question;
    if (typeof question !== "string" || !question.trim()) return NextResponse.json({ success: false, error: "Please provide a question." }, { status: 400 });
    if (question.trim().length > MAX_QUESTION_LENGTH) return NextResponse.json({ success: false, error: `Question must be ${MAX_QUESTION_LENGTH} characters or fewer.` }, { status: 400 });

    const ai = getGeminiClient();
    const embeddingResponse = await ai.models.embedContent({ model: "gemini-embedding-001", contents: question.trim(), config: { taskType: "RETRIEVAL_QUERY", outputDimensionality: 768 } });
    const queryEmbedding = embeddingResponse.embeddings?.[0]?.values;
    if (!queryEmbedding || queryEmbedding.length !== 768) throw new Error("Invalid query embedding.");

    const collection = await chroma.getCollection({ name: getCollectionName(), embeddingFunction: null });
    const results = await collection.query({ queryEmbeddings: [queryEmbedding], nResults: 5, include: ["documents", "metadatas", "distances"] });
    const documents = (results.documents?.[0] || []).map((content, index) => ({ id: results.ids?.[0]?.[index], content, metadata: results.metadatas?.[0]?.[index] || {}, distance: results.distances?.[0]?.[index] ?? null }));
    return NextResponse.json({ success: true, question: question.trim(), resultsCount: documents.length, results: documents });
  } catch (error) {
    logServerError("Document search failed", error);
    return NextResponse.json({ success: false, error: safeServerError(error, "Document search failed.") }, { status: statusFromError(error) });
  }
}
