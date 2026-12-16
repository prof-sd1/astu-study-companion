import { getDatabase } from "@/lib/database";
import { getFreshAgentUser } from "@/lib/agent/authorizationService";
import { logServerError, statusFromError } from "@/lib/serverConfig";
import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth-guard";
import { getStudentStudyHistory } from "@/lib/database";

export const runtime = "nodejs";

export async function GET() {
  try {
    const session = await getCurrentSession();

    if (!session) {
      return NextResponse.json(
        { success: false, error: "Please sign in to view your study history." },
        { status: 401 }
      );
    }

    const history = await getStudentStudyHistory(session.user.id);

    return NextResponse.json({
      success: true,
      history: history.map((item) => ({
        id: item.id,
        question: item.question,
        answer: item.answer,
        sources: item.sources,
        time: item.createdAt,
      })),
    });
  } catch (error) {
    console.error("Failed to load study history:", error);

    return NextResponse.json(
      { success: false, error: "Could not load your study history." },
      { status: 500 }
    );
  }
}


export async function DELETE(request) {
  try {
    const session = await getCurrentSession();

    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: "Authentication required." },
        { status: 401 }
      );
    }

    const user = await getFreshAgentUser(session.user.id);
    const params = new URL(request.url).searchParams;

    const id = params.get("id");
    const clearAll = params.get("all") === "true";

    if (
      (clearAll && id !== null) ||
      (!clearAll && (!id || !/^[A-Za-z0-9_-]{1,120}$/.test(id)))
    ) {
      return NextResponse.json(
        { success: false, error: "Invalid deletion request." },
        { status: 400 }
      );
    }

    const sql = getDatabase();

    const rows = await sql`
      WITH deleted AS (
        DELETE FROM study_history AS h
        WHERE h.user_id = ${user.id}
          AND (${clearAll}::boolean OR h.id = ${id})
          AND EXISTS (
            SELECT 1 FROM "user" AS u
            WHERE u.id = h.user_id
              AND u.banned = FALSE
              AND u.role = ${user.role}
          )
        RETURNING h.id
      )
      SELECT COUNT(*)::integer AS count FROM deleted
    `;

    const deletedCount = rows[0]?.count ?? 0;

    if (!clearAll && deletedCount === 0) {
      return NextResponse.json(
        { success: false, error: "History item not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      deletedCount,
      message: clearAll
        ? "Study history cleared."
        : "History item deleted.",
    });
  } catch (error) {
    logServerError("Study history deletion", error);

    return NextResponse.json(
      { success: false, error: "Unable to delete study history." },
      { status: statusFromError(error) }
    );
  }
}
