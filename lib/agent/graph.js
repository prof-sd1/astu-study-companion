import {
  StateGraph,
  MessagesAnnotation,
  START,
  END,
} from "@langchain/langgraph";

import {
  ToolNode,
} from "@langchain/langgraph/prebuilt";

import {
  SystemMessage,
} from "@langchain/core/messages";

import {
  AGENT_SYSTEM_PROMPT,
} from "./prompts.js";

export function createAgentGraph({ model, tools }) {
  if (!model || !Array.isArray(tools) || !tools.length) {
    throw new Error("Agent model and tools are required.");
  }

  const modelWithTools = model.bindTools(tools);

  async function callModel(state) {
    const response = await modelWithTools.invoke([
      new SystemMessage(AGENT_SYSTEM_PROMPT),
      ...state.messages,
    ]);

    return {
      messages: [response],
    };
  }

  function determineNextStep(state) {
    const lastMessage = state.messages.at(-1);

    if (lastMessage?.tool_calls?.length) {
      return "tools";
    }

    return END;
  }

  const workflow = new StateGraph(MessagesAnnotation)
    .addNode("agent", callModel)
    .addNode("tools", new ToolNode(tools))
    .addEdge(START, "agent")
    .addConditionalEdges("agent", determineNextStep, {
      tools: "tools",
      [END]: END,
    })
    .addEdge("tools", "agent");

  return workflow.compile();
}
