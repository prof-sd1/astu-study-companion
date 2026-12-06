import { headers } from "next/headers";
import { auth } from "./auth.js";

export async function getCurrentSession() {
  return auth.api.getSession({
    headers: await headers(),
  });
}

export async function requireAdmin() {
  const session = await getCurrentSession();

  if (!session) {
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
      user: session.user,
    };
  }

  return {
    authorized: true,
    status: 200,
    user: session.user,
  };
}
