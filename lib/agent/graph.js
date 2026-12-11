import {
  StateGraph,
  MessagesAnnotation,
  START,
  END,
} from "@langchain/langgraph";

import { ToolNode } from "@langchain/langgraph/prebuilt";
import { SystemMessage } from "@langchain/core/messages";

import { AGENT_SYSTEM_PROMPT } from "./prompts.js";
import { createExecutionBudget } from "./budget.js";

export function createAgentGraph({
  model,
  tools,
  budget = createExecutionBudget(),
  authorize = async () => {},
}) {
  if (!model || !Array.isArray(tools) || !tools.length) {
    throw new Error("Agent model and tools are required.");
  }

  const modelWithTools = model.bindTools(tools);
  const toolNode = new ToolNode(tools);

  async function callModel(state, config) {
    config?.signal?.throwIfAborted();

    await authorize();

    config?.signal?.throwIfAborted();
    budget.consumeModelCall();

    const response = await modelWithTools.invoke(
      [
        new SystemMessage(AGENT_SYSTEM_PROMPT),
        ...state.messages,
      ],
      config
    );

    await authorize();
    config?.signal?.throwIfAborted();

    return {
      messages: [response],
    };
  }

  async function executeTools(state, config) {
    config?.signal?.throwIfAborted();

    await authorize();
    config?.signal?.throwIfAborted();

    const lastMessage = state.messages.at(-1);

    budget.consumeToolCalls(
      lastMessage?.tool_calls?.length ?? 0
    );

    const result = await toolNode.invoke(state, config);

    await authorize();
    config?.signal?.throwIfAborted();

    return result;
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
    .addNode("tools", executeTools)
    .addEdge(START, "agent")
    .addConditionalEdges("agent", determineNextStep, {
      tools: "tools",
      [END]: END,
    })
    .addEdge("tools", "agent");

  return workflow.compile();
}
