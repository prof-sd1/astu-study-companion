
import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import chroma from "@/lib/chroma";

export const runtime = "nodejs";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

export async function POST(request) {
  try {
    // 1. Receive the student's question
    const body = await request.json();
    const question = body.question;

    if (!question || typeof question !== "string" || !question.trim()) {
      return NextResponse.json(
        {
          success: false,
          error: "Please provide a question.",
        },
        { status: 400 }
      );
    }

    // 2. Generate an embedding for the question
    const embeddingResponse = await ai.models.embedContent({
      model: "gemini-embedding-001",
      contents: question.trim(),
      config: {
        taskType: "RETRIEVAL_QUERY",
        outputDimensionality: 768,
      },
    });

    const queryEmbedding = embeddingResponse.embeddings?.[0]?.values;

    if (!queryEmbedding || queryEmbedding.length !== 768) {
      throw new Error("Failed to generate a valid question embedding.");
    }

    // 3. Get our existing ChromaDB collection
    const collection = await chroma.getCollection({
  name: "astu_lecture_chunks",
  embeddingFunction: null,
});

    // 4. Search for the 5 most relevant chunks
    const results = await collection.query({
      queryEmbeddings: [queryEmbedding],
      nResults: 5,
      include: ["documents", "metadatas", "distances"],
    });

    // 5. Format the retrieved chunks
    const documents = (results.documents?.[0] || []).map(
      (content, index) => ({
        id: results.ids?.[0]?.[index],
        content,
        metadata: results.metadatas?.[0]?.[index] || {},
        distance: results.distances?.[0]?.[index] ?? null,
      })
    );

    return NextResponse.json({
      success: true,
      question,
      resultsCount: documents.length,
      results: documents,
    });

  } catch (error) {
    console.error("Document Search Error:", error);

    return NextResponse.json(
      {
        success: false,
        error: error.message || "Document search failed.",
      },
      { status: 500 }
    );
  }
}
