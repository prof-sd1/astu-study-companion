import { getDatabase } from "@/lib/database";

import {
  validateAgentUser,
  validatePermissionSnapshot,
} from "./authorization.js";

export async function getFreshAgentUser(userId) {
  if (!userId) {
    return validateAgentUser(null);
  }

  const sql = getDatabase();

  const [user] = await sql`
    SELECT id, role, banned
    FROM "user"
    WHERE id = ${userId}
    LIMIT 1
  `;

  return validateAgentUser(user);
}

export async function revalidateAgentUser(previous) {
  validateAgentUser(previous);

  const current = await getFreshAgentUser(previous.id);

  return validatePermissionSnapshot(previous, current);
}
