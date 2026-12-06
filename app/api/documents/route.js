import { NextResponse } from "next/server";
import { listLectureDocuments } from "@/lib/database";
import { getCurrentSession } from "@/lib/auth-guard";
import {
  logServerError,
  safeServerError,
} from "@/lib/serverConfig";

export const runtime = "nodejs";

export async function GET() {
  try {
    const session = await getCurrentSession();

    if (!session) {
      return NextResponse.json(
        { success: false, error: "Please sign in to view documents." },
        { status: 401 }
      );
    }

    const documents = await listLectureDocuments({
      ownerId: session.user.id,
      isAdmin: session.user.role === "admin",
    });

    return NextResponse.json({
      success: true,
      count: documents.length,
      documents,
    });
  } catch (error) {
    logServerError("Document listing failed", error);

    return NextResponse.json(
      {
        success: false,
        error: safeServerError(error, "Could not load documents."),
      },
      { status: 500 }
    );
  }
}
