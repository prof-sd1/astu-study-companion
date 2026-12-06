import { NextResponse } from "next/server";
import { searchLectureChunks } from "@/lib/database";
import { getCurrentSession } from "@/lib/auth-guard";
import {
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
    const session = await getCurrentSession();

    if (!session) {
      return NextResponse.json(
        { success: false, error: "Please sign in to search documents." },
        { status: 401 }
      );
    }

    let body;
    try { body = await request.json(); } catch { return NextResponse.json({ success: false, error: "Request body must be valid JSON." }, { status: 400 }); }
    const question = body?.question;
    if (typeof question !== "string" || !question.trim()) return NextResponse.json({ success: false, error: "Please provide a question." }, { status: 400 });
    if (question.trim().length > MAX_QUESTION_LENGTH) return NextResponse.json({ success: false, error: `Question must be ${MAX_QUESTION_LENGTH} characters or fewer.` }, { status: 400 });
    const documentId = body?.documentId;
    if (documentId !== undefined && (typeof documentId !== "string" || !/^[A-Za-z0-9_-]{1,120}$/.test(documentId))) return NextResponse.json({ success: false, error: "documentId is invalid." }, { status: 400 });

    const ai = getGeminiClient();
    const embeddingResponse = await ai.models.embedContent({ model: "gemini-embedding-001", contents: question.trim(), config: { taskType: "RETRIEVAL_QUERY", outputDimensionality: 768 } });
    const queryEmbedding = embeddingResponse.embeddings?.[0]?.values;
    if (!queryEmbedding || queryEmbedding.length !== 768) throw new Error("Invalid query embedding.");

    const results = await searchLectureChunks({
      embedding: queryEmbedding,
      limit: 5,
      documentId,
      ownerId: session.user.id,
      isAdmin: session.user.role === "admin",
    });
    const documents = results.map((row) => ({
      id: row.id,
      content: row.content,
      metadata: {
        documentId: row.document_id,
        fileName: row.file_name,
        chunkIndex: row.chunk_index,
        totalChunks: row.total_chunks,
        pages: row.pages,
      },
      distance: Number(row.distance),
    }));
    return NextResponse.json({ success: true, question: question.trim(), resultsCount: documents.length, results: documents });
  } catch (error) {
    logServerError("Document search failed", error);
    return NextResponse.json({ success: false, error: safeServerError(error, "Document search failed.") }, { status: statusFromError(error) });
  }
}
