import { NextResponse } from "next/server";
import { z } from "zod";

import { getCurrentSession } from "@/lib/auth-guard";
import { getDatabase } from "@/lib/database";
import {
  getFreshAgentUser,
} from "@/lib/agent/authorizationService";
import {
  logServerError,
  statusFromError,
} from "@/lib/serverConfig";

export const runtime = "nodejs";

const idSchema = z.string().regex(/^[A-Za-z0-9_-]{1,120}$/);

export async function DELETE(request, { params }) {
  try {
    const session = await getCurrentSession();

    if (!session?.user?.id) {
      return NextResponse.json({
        success: false,
        error: "Authentication required.",
      }, { status: 401 });
    }

    const user = await getFreshAgentUser(session.user.id);
    const { id } = await params;

    if (!idSchema.safeParse(id).success) {
      return NextResponse.json({
        success: false,
        error: "Invalid document ID.",
      }, { status: 400 });
    }

    const sql = getDatabase();

    const rows = await sql`
      WITH deleted AS (
        DELETE FROM lecture_chunks AS lc
        WHERE lc.document_id = ${id}
          AND lc.owner_id = ${user.id}
          AND EXISTS (
            SELECT 1
            FROM "user" u
            WHERE u.id = lc.owner_id
              AND u.banned = FALSE
              AND u.role = ${user.role}
          )
        RETURNING lc.id
      )
      SELECT COUNT(*)::integer AS count
      FROM deleted
    `;

    const deletedChunks = rows[0]?.count ?? 0;

    if (!deletedChunks) {
      return NextResponse.json({
        success: false,
        error: "Document not found.",
      }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      documentId: id,
      deletedChunks,
      message: "Document removed from the knowledge base.",
    });

  } catch (error) {
    logServerError("Document deletion", error);

    return NextResponse.json({
      success: false,
      error: "Unable to delete the document.",
    }, {
      status: statusFromError(error),
    });
  }
}
