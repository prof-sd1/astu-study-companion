import { NextResponse } from "next/server";
import { checkDatabaseConnection, countLectureChunks } from "@/lib/database";
import { logServerError, safeServerError } from "@/lib/serverConfig";

export const runtime = "nodejs";

export async function GET() {
  try {
    const connection = await checkDatabaseConnection();
    const chunks = await countLectureChunks();
    return NextResponse.json({
      success: true,
      message: "Connected to Neon PostgreSQL successfully.",
      connectedAt: connection?.connected_at,
      chunks,
    });
  } catch (error) {
    logServerError("Database connectivity test failed", error);
    return NextResponse.json({ success: false, error: safeServerError(error, "Could not connect to the database.") }, { status: 503 });
  }
}
