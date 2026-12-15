import { headers } from "next/headers";
import { auth } from "./auth.js";
import { getDatabase } from "./database.js";

export async function getCurrentSession() {
  return auth.api.getSession({
    headers: await headers(),
  });
}

export async function requireAdmin() {
  const session = await getCurrentSession();

  if (!session?.user?.id) {
    return {
      authorized: false,
      status: 401,
      user: null,
    };
  }

  const sql = getDatabase();

  const rows = await sql`
    SELECT id, role, banned
    FROM "user"
    WHERE id = ${session.user.id}
    LIMIT 1
  `;

  const currentUser = rows[0];

  if (
    !currentUser ||
    currentUser.role !== "admin" ||
    currentUser.banned
  ) {
    return {
      authorized: false,
      status: 403,
      user: null,
    };
  }

  return {
    authorized: true,
    status: 200,
    user: {
      ...session.user,
      ...currentUser,
    },
  };
}
