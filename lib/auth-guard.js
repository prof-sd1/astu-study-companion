import { headers } from "next/headers";
import { auth } from "./auth.js";
import { getDatabase } from "./database.js";

export async function getCurrentSession() {
  const session = await auth.api.getSession({
    headers: await headers(),
    query: {
      disableCookieCache: true,
    },
  });

  if (!session?.user?.id || !session?.session?.id) {
    return null;
  }

  const sql = getDatabase();

  const rows = await sql`
    SELECT u.id, u.role, u.banned
    FROM "user" u
    JOIN "session" s
      ON s.user_id = u.id
    WHERE u.id = ${session.user.id}
      AND s.id = ${session.session.id}
      AND s.expires_at > NOW()
    LIMIT 1
  `;

  const currentUser = rows[0];

  if (
    !currentUser ||
    currentUser.banned ||
    !["student", "admin"].includes(currentUser.role)
  ) {
    return null;
  }

  return {
    ...session,
    user: {
      ...session.user,
      ...currentUser,
    },
  };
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

  if (session.user.role !== "admin") {
    return {
      authorized: false,
      status: 403,
      user: null,
    };
  }

  return {
    authorized: true,
    status: 200,
    user: session.user,
  };
}
