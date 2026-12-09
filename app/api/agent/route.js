import { NextResponse } from "next/server";
import { z } from "zod";

import { getCurrentSession } from "@/lib/auth-guard";
import { createAgentModel } from "@/lib/agent/model";
import { createAgentTools } from "@/lib/agent/tools";
import { runAcademicAgent } from "@/lib/agent/runner";
import { extractAgentResults } from "@/lib/agent/results";

import {
  createConversation,
  getConversation,
  loadConversationContext,
  saveConversationTurn,
  ConversationConflictError,
} from "@/lib/agent/memory";

import {
  logServerError,
  safeServerError,
  statusFromError,
} from "@/lib/serverConfig";

export const runtime = "nodejs";
export const maxDuration = 120;

const requestSchema = z.object({
  question: z.string().trim().min(1).max(2000),
  conversationId: z.string().uuid().optional(),
}).strict();

export async function POST(request) {
  try {
    const session = await getCurrentSession();

    if (!session?.user?.id) {
      return NextResponse.json({
        success: false,
        error: "Authentication required.",
      }, { status: 401 });
    }

    const user = session.user;

    if (user.banned) {
      return NextResponse.json({
        success: false,
        error: "Access denied.",
      }, { status: 403 });
    }

    const body = await request.json().catch(() => null);
    const parsed = requestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({
        success: false,
        error: "Invalid agent request.",
      }, { status: 400 });
    }

    const { question, conversationId } = parsed.data;

    let conversation;
    let previousMessages = [];

    if (conversationId) {
      conversation = await getConversation(
        user.id,
        conversationId
      );

      if (!conversation) {
        return NextResponse.json({
          success: false,
          error: "Conversation not found.",
        }, { status: 404 });
      }

      previousMessages = await loadConversationContext(
        user.id,
        conversation.id
      );
    }

    const result = await runAcademicAgent({
      model: createAgentModel(),
      tools: createAgentTools(user),
      question,
      previousMessages,
      signal: request.signal,
    });

    const { sources, activity } = extractAgentResults(
      result.messages.slice(previousMessages.length)
    );

    if (!conversation) {
      conversation = await createConversation(
        user.id,
        question.slice(0, 100)
      );
    }

    request.signal.throwIfAborted();

    const savedTurn = await saveConversationTurn({
      userId: user.id,
      conversationId: conversation.id,
      expectedRevision: conversation.revision,
      question,
      answer: result.answer,
      sources,
      activity,
    });

    return NextResponse.json({
      success: true,
      conversationId: conversation.id,
      revision: savedTurn.revision,
      question,
      answer: result.answer,
      sources,
      activity,
      frameworks: [
        "LangChain",
        "LangGraph",
        "LlamaIndex",
      ],
    });

  } catch (error) {
    if (error instanceof ConversationConflictError) {
      return NextResponse.json({
        success: false,
        error: error.message,
      }, { status: 409 });
    }

    logServerError("Academic agent", error);

    return NextResponse.json({
      success: false,
      error: safeServerError(
        error,
        "Unable to complete the agent request."
      ),
    }, {
      status: statusFromError(error),
    });
  }
}
