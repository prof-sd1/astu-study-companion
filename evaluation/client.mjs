import { readFileSync } from "node:fs";
import { getEvaluationConfig } from "./config.mjs";

export async function createEvaluationClient() {
  const config = await getEvaluationConfig();

  const token = readFileSync(
    "evaluation/reports/.server-token",
    "utf8"
  ).trim();

  const cookies = new Map();

  const verification = await fetch(
    `${config.baseUrl}/api/evaluation/verify`,
    {
      headers: {
        "x-evaluation-token": token,
      },
      redirect: "error",
      signal: AbortSignal.timeout(120000),
    }
  );

  if (!verification.ok) {
    throw new Error(
      "Evaluation server verification failed."
    );
  }

  const identity = await verification.json();

  if (
    identity.success !== true ||
    identity.evaluationMode !== true ||
    identity.databaseHost !== config.testHost
  ) {
    throw new Error(
      "Unexpected application database. Execution blocked."
    );
  }

  async function request(path, options = {}) {
    if (!path.startsWith("/api/") || path.startsWith("//")) {
      throw new Error("Invalid API path.");
    }

    const headers = new Headers(options.headers);

    headers.set("Origin", config.baseUrl);

    if (cookies.size) {
      headers.set(
        "Cookie",
        [...cookies.entries()]
          .map(([name, value]) => `${name}=${value}`)
          .join("; ")
      );
    }

    const start = performance.now();

    const response = await fetch(
      `${config.baseUrl}${path}`,
      {
        ...options,
        headers,
        redirect: "error",
        signal: AbortSignal.timeout(300000),
      }
    );

    for (const cookie of response.headers.getSetCookie()) {
      const pair = cookie.split(";")[0];
      const separator = pair.indexOf("=");

      if (separator > 0) {
        cookies.set(
          pair.slice(0, separator),
          pair.slice(separator + 1)
        );
      }
    }

    const data = await response.json();

    return {
      ok: response.ok,
      status: response.status,
      latencyMs: Math.round(performance.now() - start),
      data,
    };
  }

  function postJSON(path, body) {
    return request(path, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
  }

  return {
    ...config,
    request,
    postJSON,
  };
}
