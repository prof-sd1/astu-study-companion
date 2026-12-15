import { spawnSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";

import {
  createEvaluationClient,
} from "./client.mjs";

const client = await createEvaluationClient();

const runId = randomUUID();
const startedAt = new Date().toISOString();
const started = performance.now();

const seed = JSON.parse(
  await readFile(
    "evaluation/reports/seed-report.json",
    "utf8"
  )
);

const security = JSON.parse(
  await readFile(
    "evaluation/reports/security-report.json",
    "utf8"
  )
);

if (
  seed.passed !== true ||
  seed.databaseHost !== client.testHost
) {
  throw new Error("Invalid benchmark seed report.");
}

if (
  security.passed !== true ||
  security.passedChecks !== 17 ||
  security.cleanupPassed !== true ||
  security.pendingChecks.length !== 0 ||
  security.databaseHost !== client.testHost
) {
  throw new Error("Full security acceptance is required.");
}

const suites = [
  { name: "rag", cases: 10 },
  { name: "chat", cases: 6 },
  { name: "agent", cases: 5 },
  { name: "memory", cases: 2 },
];

const results = [];

console.log("====================================");
console.log("FINAL ACADEMIC REGRESSION");
console.log("Run:", runId);
console.log("Database:", client.testHost);
console.log("Production database: NOT USED");
console.log("====================================");

for (const suite of suites) {
  console.log(`\nRUNNING: ${suite.name.toUpperCase()}`);

  const start = performance.now();

  const execution = spawnSync(
    process.execPath,
    [`evaluation/run-${suite.name}.mjs`],
    {
      stdio: "inherit",
      env: process.env,
      timeout: 900000,
    }
  );

  const result = {
    name: suite.name,
    expectedCases: suite.cases,
    durationMs: Math.round(performance.now() - start),
    passed: false,
  };

  try {
    if (execution.error) {
      throw execution.error;
    }

    const report = JSON.parse(
      await readFile(
        `evaluation/reports/${suite.name}-report.json`,
        "utf8"
      )
    );

    if (
      report.runId !== seed.runId ||
      report.databaseHost !== client.testHost
    ) {
      throw new Error("Benchmark identity mismatch.");
    }

    if (
      !Number.isFinite(Date.parse(report.createdAt)) ||
      Date.parse(report.createdAt) < Date.parse(startedAt)
    ) {
      throw new Error("Stale evaluation report.");
    }

    result.completedCases = report.completedCases;
    result.passedCases = report.passedCases;
    result.summary = report.summary;
    result.latency = report.latency;
    result.gates = report.gates;

    result.exitStatus = execution.status;

    if (execution.status !== 0) {
      result.error =
        `Evaluation exited with status ${execution.status}`;
    }

    result.passed =
      execution.status === 0 &&
      report.passed === true &&
      report.plannedCases === suite.cases &&
      report.completedCases === suite.cases &&
      report.passedCases === suite.cases &&
      Object.values(report.gates).every(Boolean);

  } catch (error) {
    result.error = error.message;
  }

  results.push(result);

  console.log(
    suite.name.toUpperCase(),
    result.passed ? "PASS" : "FAIL"
  );

  if (!result.passed) {
    console.error("Regression stopped at failed suite.");
    break;
  }
}

const passedCases = results.reduce(
  (sum, result) => sum + (result.passedCases ?? 0),
  0
);

const passed =
  results.length === suites.length &&
  results.every(result => result.passed) &&
  passedCases === 23;

const report = {
  runId,
  benchmarkRunId: seed.runId,
  securityRunId: security.runId,
  startedAt,
  createdAt: new Date().toISOString(),
  databaseHost: client.testHost,
  evaluationType: "final-academic-regression",
  plannedSuites: suites.length,
  completedSuites: results.length,
  passedSuites: results.filter(r => r.passed).length,
  plannedCases: 23,
  passedCases,
  securityChecks: security.passedChecks,
  durationMs: Math.round(performance.now() - started),
  manualReviewRequired: true,
  passed,
  results,
};

await writeFile(
  "evaluation/reports/regression-report.json",
  JSON.stringify(report, null, 2)
);

console.log("\n====================================");
console.log("FINAL REGRESSION RESULTS");
console.log("====================================");

console.table(
  results.map(result => ({
    suite: result.name,
    expected: result.expectedCases,
    completed: result.completedCases,
    passedCases: result.passedCases,
    passed: result.passed,
    durationMs: result.durationMs,
    error: result.error ?? "",
  }))
);

console.log("Academic cases:", passedCases, "/ 23");
console.log("Security checks:", security.passedChecks, "/ 17");
console.log("Overall:", passed ? "PASS" : "FAIL");
console.log("Manual review: REQUIRED");
console.log("Report: evaluation/reports/regression-report.json");

process.exitCode = passed ? 0 : 1;
