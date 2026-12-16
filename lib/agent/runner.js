import {
  HumanMessage,
} from "@langchain/core/messages";

import {
  createAgentGraph,
} from "./graph.js";

import { AGENT_LIMITS } from "./limits.js";
import {
  createExecutionBudget,
  AgentLimitError,
} from "./budget.js";

export async function runAcademicAgent({
  model,
  tools,
  question,
  previousMessages = [],
  signal,
  authorize,
}) {
  if (
    typeof question !== "string" ||
    !question.trim() ||
    question.trim().length > AGENT_LIMITS.questionCharacters
  ) {
    throw new Error("Invalid academic question.");
  }

  const budget = createExecutionBudget();

  const timeoutSignal = AbortSignal.timeout(
    AGENT_LIMITS.timeoutMs
  );

  const executionSignal = signal
    ? AbortSignal.any([signal, timeoutSignal])
    : timeoutSignal;

  const graph = createAgentGraph({
    model,
    tools,
    budget,
    authorize,
  });

  let result;

  try {
    result = await graph.invoke(
    {
      messages: [
        ...previousMessages,
        new HumanMessage(question.trim()),
      ],
    },
    {
      recursionLimit: AGENT_LIMITS.recursionLimit,
      signal: executionSignal,
    }
  );

    executionSignal.throwIfAborted();
  } catch (error) {
    if (timeoutSignal.aborted) {
      throw new AgentLimitError(
        "The academic agent timed out.",
        504
      );
    }

    throw error;
  }

  const finalMessage = result.messages.at(-1);

  if (
    !finalMessage ||
    finalMessage.getType() !== "ai" ||
    finalMessage.tool_calls?.length
  ) {
    throw new Error("Agent did not produce a final answer.");
  }

  const answer =
    typeof finalMessage.content === "string"
      ? finalMessage.content
      : finalMessage.content
          .filter((item) => item.type === "text")
          .map((item) => item.text)
          .join("\n");

  if (!answer.trim()) {
    throw new Error("Agent returned an empty answer.");
  }

  return {
    answer,
    messages: result.messages,
    usage: budget.snapshot(),
  };
}
