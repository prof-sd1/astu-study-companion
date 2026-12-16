import { AGENT_LIMITS } from "./limits.js";

export function selectConversationContext(
  messages,
  limits = AGENT_LIMITS
) {
  if (!Array.isArray(messages)) {
    return [];
  }

  const selected = [];
  let characters = 0;

  // Preserve complete user-assistant turns.
  for (let i = messages.length - 1; i >= 1; i -= 2) {
    const assistant = messages[i];
    const user = messages[i - 1];

    if (
      assistant?.role !== "assistant" ||
      user?.role !== "user" ||
      typeof assistant.content !== "string" ||
      typeof user.content !== "string"
    ) {
      break;
    }

    const turnCharacters =
      user.content.length + assistant.content.length;

    if (
      selected.length + 2 > limits.contextMessages ||
      characters + turnCharacters > limits.contextCharacters
    ) {
      break;
    }

    selected.unshift(user, assistant);
    characters += turnCharacters;
  }

  return selected;
}
