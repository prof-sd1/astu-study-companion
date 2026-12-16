import dotenv from "dotenv";
import { readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { getEvaluationConfig } from "./config.mjs";

const config = await getEvaluationConfig();

const production = dotenv.parse(
  readFileSync(".env.local")
);

const testing = dotenv.parse(
  readFileSync(".env.evaluation.local")
);

const token = randomBytes(32).toString("hex");

writeFileSync(
  "evaluation/reports/.server-token",
  token,
  { mode: 0o600 }
);

console.log("====================================");
console.log("ASTU AI EVALUATION SERVER");
console.log("Database:", config.testHost);
console.log("Port: 3100");
console.log("Production database: NOT USED");
console.log("====================================");

const child = spawn(
  "npm",
  ["run", "dev", "--", "--hostname", "127.0.0.1", "--port", "3100"],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      ...production,
      DATABASE_URL: testing.TEST_DATABASE_URL,
      BETTER_AUTH_URL: "http://localhost:3100",
      BETTER_AUTH_SECRET: randomBytes(32).toString("hex"),
      EVALUATION_MODE: "true",
      EVALUATION_TOKEN: token,
    },
  }
);

child.on("exit", (code) => {
  process.exitCode = code ?? 1;
});
