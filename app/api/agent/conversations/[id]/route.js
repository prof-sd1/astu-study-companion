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
  getConversation,
  getConversationMessages,
  deleteConversation,
} from "@/lib/agent/memory";

import {
  logServerError,
} from "@/lib/serverConfig";

export const runtime = "nodejs";

const idSchema = z.string().uuid();

export async function GET(request, { params }) {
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

    const { id } = await params;

    if (!idSchema.safeParse(id).success) {
      return NextResponse.json({
        success: false,
        error: "Invalid conversation ID.",
      }, { status: 400 });
    }

    const conversation = await getConversation(
      user,
      id
    );

    if (!conversation) {
      return NextResponse.json({
        success: false,
        error: "Conversation not found.",
      }, { status: 404 });
    }

    const messages = await getConversationMessages(
      user,
      id,
      100
    );

    await revalidateAgentUser(user);

    return NextResponse.json({
      success: true,
      conversation,
      messages,
    });

  } catch (error) {
    if (error instanceof AgentAuthorizationError) {
      return NextResponse.json({
        success: false,
        error: error.message,
      }, { status: error.status });
    }

    logServerError("Load agent conversation", error);

    return NextResponse.json({
      success: false,
      error: "Unable to load conversation.",
    }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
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

    const { id } = await params;

    if (!idSchema.safeParse(id).success) {
      return NextResponse.json({
        success: false,
        error: "Invalid conversation ID.",
      }, { status: 400 });
    }

    const deleted = await deleteConversation(
      user,
      id
    );

    if (!deleted) {
      return NextResponse.json({
        success: false,
        error: "Conversation not found.",
      }, { status: 404 });
    }

    await revalidateAgentUser(user);

    return NextResponse.json({
      success: true,
    });

  } catch (error) {
    if (error instanceof AgentAuthorizationError) {
      return NextResponse.json({
        success: false,
        error: error.message,
      }, { status: error.status });
    }

    logServerError("Delete agent conversation", error);

    return NextResponse.json({
      success: false,
      error: "Unable to delete conversation.",
    }, { status: 500 });
  }
}
