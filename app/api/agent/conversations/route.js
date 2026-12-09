import { NextResponse } from "next/server";
import { z } from "zod";

import { getCurrentSession } from "@/lib/auth-guard";

import {
  listConversations,
  createConversation,
} from "@/lib/agent/memory";

import {
  logServerError,
} from "@/lib/serverConfig";

export const runtime = "nodejs";

const schema = z.object({
  title: z.string().trim().min(1).max(100).optional(),
}).strict();

export async function GET() {
  try {
    const session = await getCurrentSession();

    if (!session?.user?.id) {
      return NextResponse.json({
        success: false,
        error: "Authentication required.",
      }, { status: 401 });
    }

    if (session.user.banned) {
      return NextResponse.json({
        success: false,
        error: "Access denied.",
      }, { status: 403 });
    }

    const conversations = await listConversations(
      session.user.id
    );

    return NextResponse.json({
      success: true,
      conversations,
    });
  } catch (error) {
    logServerError("List agent conversations", error);

    return NextResponse.json({
      success: false,
      error: "Unable to load conversations.",
    }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const session = await getCurrentSession();

    if (!session?.user?.id) {
      return NextResponse.json({
        success: false,
        error: "Authentication required.",
      }, { status: 401 });
    }

    if (session.user.banned) {
      return NextResponse.json({
        success: false,
        error: "Access denied.",
      }, { status: 403 });
    }

    const body = await request.json().catch(() => null);
    const parsed = schema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({
        success: false,
        error: "Invalid conversation request.",
      }, { status: 400 });
    }

    const conversation = await createConversation(
      session.user.id,
      parsed.data.title
    );

    return NextResponse.json({
      success: true,
      conversation,
    }, { status: 201 });

  } catch (error) {
    logServerError("Create agent conversation", error);

    return NextResponse.json({
      success: false,
      error: "Unable to create conversation.",
    }, { status: 500 });
  }
}
