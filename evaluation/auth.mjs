import { readFile } from "node:fs/promises";
import { createEvaluationClient } from "./client.mjs";

export async function createAuthenticatedEvaluationClient() {
  const client = await createEvaluationClient();

  const account = JSON.parse(
    await readFile(
      "evaluation/reports/account.json",
      "utf8"
    )
  );

  const seedReport = JSON.parse(
    await readFile(
      "evaluation/reports/seed-report.json",
      "utf8"
    )
  );

  if (
    account.databaseHost !== client.testHost ||
    seedReport.databaseHost !== client.testHost ||
    seedReport.runId !== account.runId ||
    seedReport.passed !== true ||
    !account.email.startsWith("evaluation-") ||
    !account.email.endsWith("@example.com")
  ) {
    throw new Error("Invalid evaluation account or seed report.");
  }

  const signin = await client.postJSON(
    "/api/auth/sign-in/email",
    {
      email: account.email,
      password: account.password,
    }
  );

  if (!signin.ok) {
    throw new Error(
      `Evaluation sign-in failed: HTTP ${signin.status}`
    );
  }

  const session = await client.request(
    "/api/auth/get-session"
  );

  const user = session.data?.user;

  if (
    !session.ok ||
    user?.id !== account.userId ||
    user?.email !== account.email ||
    user?.role !== "student"
  ) {
    throw new Error("Unexpected evaluation session.");
  }

  const rows = await client.sql`
    SELECT id, role, banned
    FROM "user"
    WHERE id = ${account.userId}
      AND email = ${account.email}
  `;

  if (
    rows.length !== 1 ||
    rows[0].role !== "student" ||
    rows[0].banned
  ) {
    throw new Error("Evaluation account verification failed.");
  }

  console.log("Evaluation student authenticated.");

  return {
    ...client,
    userId: account.userId,
    runId: account.runId,
  };
}
