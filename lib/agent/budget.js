import { AGENT_LIMITS } from "./limits.js";

export class AgentLimitError extends Error {
  constructor(message, status = 422) {
    super(message);
    this.name = "AgentLimitError";
    this.status = status;
  }
}

export function createExecutionBudget(
  limits = AGENT_LIMITS
) {
  let modelCalls = 0;
  let toolCalls = 0;

  return {
    consumeModelCall() {
      if (modelCalls >= limits.modelCalls) {
        throw new AgentLimitError(
          "Agent model call limit reached."
        );
      }

      modelCalls++;
    },

    consumeToolCalls(count) {
      if (!Number.isInteger(count) || count < 0) {
        throw new AgentLimitError(
          "Invalid tool call count."
        );
      }

      if (toolCalls + count > limits.toolCalls) {
        throw new AgentLimitError(
          "Agent tool execution limit reached."
        );
      }

      toolCalls += count;
    },

    snapshot() {
      return {
        modelCalls,
        toolCalls,
      };
    },
  };
}
