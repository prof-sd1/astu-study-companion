import { readFile, writeFile } from "node:fs/promises";

import {
  createAuthenticatedEvaluationClient,
} from "./auth.mjs";

import {
  evaluateRetrieval,
  summarizeRetrieval,
} from "./metrics/retrieval.mjs";

import {
  summarizeLatency,
} from "./metrics/latency.mjs";

const client =
  await createAuthenticatedEvaluationClient();

const benchmark = JSON.parse(
  await readFile(
    new URL(
      "./datasets/academic-benchmark.json",
      import.meta.url
    ),
    "utf8"
  )
);

const lectures = JSON.parse(
  await readFile(
    new URL(
      "./datasets/lectures.json",
      import.meta.url
    ),
    "utf8"
  )
);

const expectedIds = new Set(
  lectures.map((lecture) => lecture.id)
);

const listing = await client.request(
  "/api/documents"
);

if (
  !listing.ok ||
  !listing.data.success ||
  !Array.isArray(listing.data.documents)
) {
  throw new Error("Cannot verify benchmark documents.");
}

const actualIds = new Set(
  listing.data.documents.map(
    (document) => document.documentId
  )
);

if (
  actualIds.size !== expectedIds.size ||
  [...expectedIds].some((id) => !actualIds.has(id))
) {
  throw new Error("Benchmark knowledge base has changed.");
}

const K = 5;

const results = [];

console.log("====================================");
console.log("LIVE RAG RETRIEVAL EVALUATION");
console.log("Benchmark:", benchmark.version);
console.log("Cases:", benchmark.retrieval.length);
console.log("Top K:", K);
console.log("====================================");

for (const item of benchmark.retrieval) {
  console.log(`\n${item.id}: ${item.question}`);

  try {
    const response = await client.postJSON(
      "/api/rag/search",
      {
        query: item.question,
        limit: K,
      }
    );

    if (!response.ok || !response.data.success) {
      throw new Error(
        `Retrieval failed: HTTP ${response.status}`
      );
    }

    const sources =
      response.data.results ??
      response.data.sources;

    if (!Array.isArray(sources)) {
      throw new Error(
        "Unexpected retrieval response structure."
      );
    }

    const retrievedDocuments = sources.map(
      (source) =>
        source.documentId ??
        source.metadata?.documentId
    );

    if (
      retrievedDocuments.some(
        (id) => typeof id !== "string"
      )
    ) {
      throw new Error(
        "Retrieved result is missing a document ID."
      );
    }

    const unauthorizedDocuments =
      retrievedDocuments.filter(
        (id) => !expectedIds.has(id)
      );

    const metrics = evaluateRetrieval({
      retrievedDocuments,
      relevantDocuments: item.relevantDocuments,
      k: K,
    });

    const result = {
      id: item.id,
      question: item.question,
      expectedDocuments: item.relevantDocuments,
      retrievedDocuments,
      unauthorizedDocuments,
      latencyMs: response.latencyMs,
      metrics,
      passed:
        metrics.recall === 1 &&
        unauthorizedDocuments.length === 0,
    };

    results.push(result);

    console.log(
      `${result.passed ? "PASS" : "FAIL"} | ` +
      `Recall: ${(metrics.recall * 100).toFixed(1)}% | ` +
      `Precision: ${(metrics.precision * 100).toFixed(1)}% | ` +
      `Latency: ${response.latencyMs}ms`
    );

    if (unauthorizedDocuments.length) {
      console.error("Unexpected document exposure detected.");
      break;
    }
  } catch (error) {
    results.push({
      id: item.id,
      question: item.question,
      error: error.message,
      passed: false,
    });

    console.error(`ERROR ${item.id}: ${error.message}`);
  }
}

const completed = results.filter(
  (result) => result.metrics
);

const summary = summarizeRetrieval(
  completed.map((result) => result.metrics)
);

const latency = summarizeLatency(
  completed.map((result) => result.latencyMs)
);

const unauthorizedExposure = completed.reduce(
  (sum, result) =>
    sum + result.unauthorizedDocuments.length,
  0
);

const gates = {
  allCasesExecuted:
    results.length === benchmark.retrieval.length,

  noExecutionErrors:
    completed.length === benchmark.retrieval.length,

  recall:
    summary.recall !== null &&
    summary.recall >= 0.90,

  hitRate:
    summary.hitRate !== null &&
    summary.hitRate >= 0.95,

  mrr:
    summary.mrr !== null &&
    summary.mrr >= 0.80,

  noUnexpectedDocuments:
    unauthorizedExposure === 0,
};

const passed = Object.values(gates).every(Boolean);

const report = {
  benchmarkVersion: benchmark.version,
  runId: client.runId,
  createdAt: new Date().toISOString(),
  databaseHost: client.testHost,
  evaluationType: "live-retrieval",
  k: K,
  plannedCases: benchmark.retrieval.length,
  completedCases: completed.length,
  passedCases: results.filter(
    (result) => result.passed
  ).length,
  executionErrors: results.filter(
    (result) => result.error
  ).length,
  unauthorizedExposure,
  summary,
  latency,
  gates,
  passed,
  results,
};

await writeFile(
  "evaluation/reports/rag-report.json",
  JSON.stringify(report, null, 2)
);

console.log("\n====================================");
console.log("RETRIEVAL EVALUATION RESULTS");
console.log("====================================");

console.table({
  "Recall@5": summary.recall,
  "Precision@5": summary.precision,
  "MRR@5": summary.mrr,
  "Hit Rate@5": summary.hitRate,
  "Mean latency (ms)": latency.mean,
  "P50 latency (ms)": latency.p50,
  "P95 latency (ms)": latency.p95,
  "Unexpected documents": unauthorizedExposure,
  "Execution errors": report.executionErrors,
});

console.table(gates);

console.log(
  "Overall result:",
  passed ? "PASS" : "FAIL"
);

console.log(
  "Report: evaluation/reports/rag-report.json"
);

process.exitCode = passed ? 0 : 1;
