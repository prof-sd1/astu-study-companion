export class AgentAuthorizationError extends Error {
  constructor(message = "Access denied.", status = 403) {
    super(message);
    this.name = "AgentAuthorizationError";
    this.status = status;
  }
}

export function validateAgentUser(user) {
  if (!user?.id) {
    throw new AgentAuthorizationError(
      "Authentication required.",
      401
    );
  }

  if (user.banned) {
    throw new AgentAuthorizationError();
  }

  if (!["student", "admin"].includes(user.role)) {
    throw new AgentAuthorizationError();
  }

  return user;
}

export function validatePermissionSnapshot(previous, current) {
  validateAgentUser(previous);
  validateAgentUser(current);

  if (
    previous.id !== current.id ||
    previous.role !== current.role
  ) {
    throw new AgentAuthorizationError(
      "Account permissions changed. Please try again."
    );
  }

  return current;
}
