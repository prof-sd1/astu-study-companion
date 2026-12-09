import { NextResponse } from "next/server";
import { z } from "zod";

import { getCurrentSession } from "@/lib/auth-guard";
import { retrieveLectureContext } from "@/lib/rag";

import {
  logServerError,
  safeServerError,
  statusFromError,
} from "@/lib/serverConfig";

export const runtime = "nodejs";
export const maxDuration = 60;

const searchSchema = z.object({
  query: z.string().trim().min(1).max(2000),

  documentId: z.string()
    .regex(/^[A-Za-z0-9_-]{1,120}$/)
    .optional(),

  limit: z.number().int().min(1).max(10).default(5),
}).strict();

export async function POST(request) {
  try {
    const session = await getCurrentSession();

    if (!session?.user?.id) {
      return NextResponse.json(
        {
          success: false,
          error: "Authentication required.",
        },
        { status: 401 }
      );
    }

    if (session.user.banned) {
      return NextResponse.json(
        {
          success: false,
          error: "Access denied.",
        },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = searchSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid search request.",
        },
        { status: 400 }
      );
    }

    const results = await retrieveLectureContext({
      user: session.user,
      ...parsed.data,
    });

    return NextResponse.json({
      success: true,
      framework: "LlamaIndex",
      query: parsed.data.query,
      resultsCount: results.length,
      results,
    });
  } catch (error) {
    logServerError("LlamaIndex retrieval", error);

    return NextResponse.json(
      {
        success: false,
        error: safeServerError(
          error,
          "Unable to retrieve lecture materials."
        ),
      },
      { status: statusFromError(error) }
    );
  }
}
