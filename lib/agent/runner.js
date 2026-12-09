import {
  HumanMessage,
} from "@langchain/core/messages";

import {
  createAgentGraph,
} from "./graph.js";

export async function runAcademicAgent({
  model,
  tools,
  question,
  previousMessages = [],
}) {
  if (
    typeof question !== "string" ||
    !question.trim() ||
    question.trim().length > 2000
  ) {
    throw new Error("Invalid academic question.");
  }

  const graph = createAgentGraph({
    model,
    tools,
  });

  const result = await graph.invoke(
    {
      messages: [
        ...previousMessages,
        new HumanMessage(question.trim()),
      ],
    },
    {
      recursionLimit: 12,
    }
  );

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
  };
}
