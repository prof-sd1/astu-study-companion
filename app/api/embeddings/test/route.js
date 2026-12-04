
import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

export async function POST() {
  try {
    const response = await ai.models.embedContent({
      model: "gemini-embedding-001",
      contents: "The Data Link Layer is the second layer of the OSI model.",
      config: {
        taskType: "RETRIEVAL_DOCUMENT",
        outputDimensionality: 768,
      },
    });

    const embedding = response.embeddings?.[0]?.values;

    if (!embedding || embedding.length === 0) {
      throw new Error("Gemini returned an empty embedding.");
    }

    return NextResponse.json({
      success: true,
      message: "Gemini embedding generated successfully.",
      model: "gemini-embedding-001",
      dimensions: embedding.length,
      preview: embedding.slice(0, 5),
    });

  } catch (error) {
    console.error("Embedding Error:", error);

    return NextResponse.json(
      {
        success: false,
        error: error.message || "Embedding generation failed.",
      },
      { status: 500 }
    );
  }
}
