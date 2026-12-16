import {
  validateAgentUser,
} from "./authorization.js";

export function getConversationScope(user) {
  validateAgentUser(user);

  return user.role === "admin"
    ? "admin"
    : "student";
}

export function getAllowedConversationScopes(user) {
  validateAgentUser(user);

  return user.role === "admin"
    ? ["student", "admin"]
    : ["student"];
}

export function canAccessConversation(user, conversation) {
  validateAgentUser(user);

  if (!conversation || conversation.user_id !== user.id) {
    return false;
  }

  return getAllowedConversationScopes(user).includes(
    conversation.access_scope
  );
}

export function getConversationExecutionUser(
  user,
  conversation
) {
  validateAgentUser(user);

  if (!canAccessConversation(user, conversation)) {
    throw new Error("Conversation is unavailable.");
  }

  return {
    ...user,
    role: conversation.access_scope,
  };
}
