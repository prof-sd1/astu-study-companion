import { NextResponse } from "next/server";
import chroma from "@/lib/chroma";
import { getCollectionName, logServerError, safeServerError } from "@/lib/serverConfig";

export const runtime = "nodejs";

export async function POST() {
  try {
    const collection = await chroma.getOrCreateCollection({
      name: getCollectionName(),
      metadata: { "hnsw:space": "cosine" },
      embeddingFunction: null,
    });
    return NextResponse.json({ success: true, message: "ChromaDB collection is ready.", collection: collection.name, documents: await collection.count() });
  } catch (error) {
    logServerError("Collection request failed", error);
    return NextResponse.json({ success: false, error: safeServerError(error, "Could not initialize the vector collection.") }, { status: 503 });
  }
}
