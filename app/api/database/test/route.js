import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guard";
import { checkDatabaseConnection, countLectureChunks } from "@/lib/database";
import { logServerError, safeServerError } from "@/lib/serverConfig";

export const runtime = "nodejs";

export async function GET() {
  try {
    const authorization = await requireAdmin();

    if (!authorization.authorized) {
      return NextResponse.json(
        { success: false, error: "Administrator access required." },
        { status: authorization.status }
      );
    }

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
