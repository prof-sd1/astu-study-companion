import { NextResponse } from "next/server";
import { z } from "zod";

import { getCurrentSession } from "@/lib/auth-guard";
import {
  getFreshAgentUser,
  revalidateAgentUser,
} from "@/lib/agent/authorizationService";

import {
  AgentAuthorizationError,
} from "@/lib/agent/authorization";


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

    const user = await getFreshAgentUser(
      session.user.id
    );

    const conversations = await listConversations(
      user
    );

    await revalidateAgentUser(user);

    return NextResponse.json({
      success: true,
      conversations,
    });
  } catch (error) {
    if (error instanceof AgentAuthorizationError) {
      return NextResponse.json({
        success: false,
        error: error.message,
      }, { status: error.status });
    }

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

    const user = await getFreshAgentUser(
      session.user.id
    );

    const body = await request.json().catch(() => null);
    const parsed = schema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({
        success: false,
        error: "Invalid conversation request.",
      }, { status: 400 });
    }

    const conversation = await createConversation(
      user,
      parsed.data.title
    );

    await revalidateAgentUser(user);

    return NextResponse.json({
      success: true,
      conversation,
    }, { status: 201 });

  } catch (error) {
    if (error instanceof AgentAuthorizationError) {
      return NextResponse.json({
        success: false,
        error: error.message,
      }, { status: error.status });
    }

    logServerError("Create agent conversation", error);

    return NextResponse.json({
      success: false,
      error: "Unable to create conversation.",
    }, { status: 500 });
  }
}
