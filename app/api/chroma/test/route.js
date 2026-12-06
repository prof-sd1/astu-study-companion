import { NextResponse } from "next/server";
import chroma from "@/lib/chroma";
import { logServerError, safeServerError } from "@/lib/serverConfig";

export const runtime = "nodejs";

export async function GET() {
  try {
    const heartbeat = await chroma.heartbeat();
    const version = await chroma.version();
    const collections = await chroma.countCollections();
    return NextResponse.json({ success: true, message: "Connected to ChromaDB successfully.", heartbeat, version, collections });
  } catch (error) {
    logServerError("Chroma connectivity test failed", error);
    return NextResponse.json({ success: false, error: safeServerError(error, "Could not connect to ChromaDB.") }, { status: 503 });
  }
}
