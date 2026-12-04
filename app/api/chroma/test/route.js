
import { NextResponse } from "next/server";
import chroma from "@/lib/chroma";

export const runtime = "nodejs";

export async function GET() {
  try {
    const heartbeat = await chroma.heartbeat();
    const version = await chroma.version();
    const collections = await chroma.countCollections();

    return NextResponse.json({
      success: true,
      message: "Connected to ChromaDB successfully.",
      heartbeat,
      version,
      collections,
    });

  } catch (error) {
    console.error("ChromaDB Connection Error:", error);

    return NextResponse.json(
      {
        success: false,
        error: error.message || "Could not connect to ChromaDB.",
      },
      { status: 500 }
    );
  }
}
