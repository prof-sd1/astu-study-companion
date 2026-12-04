
import { NextResponse } from "next/server";
import chroma from "@/lib/chroma";

export const runtime = "nodejs";

export async function POST() {
  try {
    const collection = await chroma.getOrCreateCollection({
  name: "astu_lecture_chunks",
  metadata: {
    "hnsw:space": "cosine",
  },
  embeddingFunction: null,
}); 

    return NextResponse.json({
      success: true,
      message: "ChromaDB collection created successfully.",
      collection: collection.name,
      documents: await collection.count(),
    });

  } catch (error) {
    console.error("Collection Error:", error);

    return NextResponse.json(
      {
        success: false,
        error: error.message || "Could not create collection.",
      },
      { status: 500 }
    );
  }
}
