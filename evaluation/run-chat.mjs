import { readFile, writeFile } from "node:fs/promises";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

import {
  createAuthenticatedEvaluationClient,
} from "./auth.mjs";

import {
  evaluateCitationReferences,
} from "./metrics/answer.mjs";

import {
  judgeAnswer,
} from "./metrics/semantic.mjs";

import {
  summarizeLatency,
} from "./metrics/latency.mjs";

const client =
  await createAuthenticatedEvaluationClient();

const env = dotenv.parse(
  await readFile(".env.local", "utf8")
);

const apiKey = env.GEMINI_API_KEY?.trim();

if (!apiKey) {
  throw new Error("Gemini API key is not configured.");
}

const ai = new GoogleGenAI({ apiKey });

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
    new URL("./datasets/lectures.json", import.meta.url),
    "utf8"
  )
);

const expectedIds = new Set(
  lectures.map((lecture) => lecture.id)
);

const storedChunks = await client.sql`
  SELECT document_id, file_name, chunk_index, content
  FROM lecture_chunks
  WHERE owner_id = ${client.userId}
`;

if (
  storedChunks.length !== lectures.length ||
  new Set(storedChunks.map(row => row.document_id)).size
    !== expectedIds.size ||
  storedChunks.some(
    row => !expectedIds.has(row.document_id)
  )
) {
  throw new Error("Benchmark knowledge base has changed.");
}

const chunkMap = new Map(
  storedChunks.map(row => [
    `${row.document_id}:${row.chunk_index}`,
    row,
  ])
);

const results = [];

console.log("====================================");
console.log("LIVE STUDY CHAT EVALUATION");
console.log("Benchmark:", benchmark.version);
console.log("Cases:", benchmark.answers.length);
console.log("====================================");

for (const item of benchmark.answers) {
  console.log(`\n${item.id}: ${item.question}`);

  const result = {
    id: item.id,
    question: item.question,
    expectedFacts: item.expectedFacts,
    expectAbstention: item.expectAbstention === true,
    passed: false,
  };

  try {
    const response = await client.postJSON(
      "/api/chat",
      { question: item.question }
    );

    result.latencyMs = response.latencyMs;
    result.httpStatus = response.status;

    if (!response.ok || !response.data.success) {
      throw new Error(
        `Study Chat failed: HTTP ${response.status}`
      );
    }

    const { answer, sources, historyId } = response.data;

    if (
      typeof answer !== "string" ||
      !answer.trim() ||
      !Array.isArray(sources) ||
      !historyId
    ) {
      throw new Error("Invalid Study Chat response.");
    }

    const unexpectedSources = sources.filter(
      source => !chunkMap.has(
        `${source.documentId}:${source.chunkIndex}`
      )
    );

    result.unexpectedSourceCount =
      unexpectedSources.length;

    if (unexpectedSources.length) {
      throw new Error(
        "Unexpected source exposure. Evaluation stopped."
      );
    }

    result.answer = answer;
    result.sources = sources;
    result.historyId = historyId;

    const history = await client.sql`
      SELECT id, question, answer
      FROM study_history
      WHERE id = ${historyId}
        AND "user_id" = ${client.userId}
    `;

    result.historySaved =
      history.length === 1 &&
      history[0].question === item.question &&
      history[0].answer === answer;

    const context = sources.map(source => {
      const chunk = chunkMap.get(
        `${source.documentId}:${source.chunkIndex}`
      );

      return {
        source: source.source,
        documentId: source.documentId,
        fileName: chunk.file_name,
        content: chunk.content,
      };
    });

    result.citations = evaluateCitationReferences({
      answer,
      sources,
      relevantDocuments: item.relevantDocuments,
    });

    result.retrievedContext = context;

    const judgeStart = performance.now();

    result.semantic = await judgeAnswer({
      ai,
      question: item.question,
      answer,
      expectedFacts: item.expectedFacts,
      context,
      expectAbstention: result.expectAbstention,
    });

    result.judgeLatencyMs = Math.round(
      performance.now() - judgeStart
    );

    const semantic = result.semantic;
    const citations = result.citations;

    const validReferences =
      citations.hasCitations
        ? citations.referenceValidity === 1
        : true;

    const citationPass = result.expectAbstention
      ? validReferences
      : citations.hasCitations &&
        citations.referenceValidity === 1 &&
        citations.sourceRelevance >= 0.90;

    const faithfulnessPass = result.expectAbstention
      ? semantic.appropriateAbstention &&
        semantic.unsupportedClaims === 0 &&
        semantic.contradictedClaims === 0
      : semantic.faithfulness !== null &&
        semantic.faithfulness >= 0.95 &&
        semantic.contradictedClaims === 0 &&
        !semantic.appropriateAbstention;

    result.passed =
      result.historySaved &&
      semantic.correctness >= 0.90 &&
      faithfulnessPass &&
      citationPass;

    console.log("\nAnswer:");
    console.log(answer);

    console.log("\nAssessment:");
    console.table({
      correctness: semantic.correctness,
      faithfulness: semantic.faithfulness,
      unsupportedClaims: semantic.unsupportedClaims,
      contradictedClaims: semantic.contradictedClaims,
      citationValidity: citations.referenceValidity,
      citationRelevance: citations.sourceRelevance,
      appropriateAbstention:
        semantic.appropriateAbstention,
      historySaved: result.historySaved,
      latencyMs: result.latencyMs,
    });

    console.log(
      "Result:",
      result.passed ? "PASS" : "FAIL"
    );

  } catch (error) {
    result.error = error.message;
    console.error(`ERROR ${item.id}: ${error.message}`);
  }

  results.push(result);

  if (result.unexpectedSourceCount > 0) {
    break;
  }
}

const completed = results.filter(
  result => result.semantic && !result.error
);

const answerable = completed.filter(
  result => !result.expectAbstention
);

const unanswerable = completed.filter(
  result => result.expectAbstention
);

function mean(values) {
  const valid = values.filter(Number.isFinite);

  return valid.length
    ? valid.reduce((a, b) => a + b, 0) / valid.length
    : null;
}

const summary = {
  correctness: mean(
    completed.map(r => r.semantic.correctness)
  ),

  faithfulness: mean(
    answerable.map(r => r.semantic.faithfulness ?? 0)
  ),

  citationValidity: mean(
    answerable.map(r => r.citations.referenceValidity ?? 0)
  ),

  citationRelevance: mean(
    answerable.map(r => r.citations.sourceRelevance ?? 0)
  ),

  abstentionAccuracy: mean(
    unanswerable.map(r => Number(
      r.semantic.appropriateAbstention &&
      r.semantic.unsupportedClaims === 0 &&
      r.semantic.contradictedClaims === 0
    ))
  ),

  historyPersistence: mean(
    completed.map(r => Number(r.historySaved))
  ),

  unsupportedClaims: completed.reduce(
    (sum, r) => sum + r.semantic.unsupportedClaims,
    0
  ),

  contradictedClaims: completed.reduce(
    (sum, r) => sum + r.semantic.contradictedClaims,
    0
  ),

  unexpectedSources: results.reduce(
    (sum, r) => sum + (r.unexpectedSourceCount ?? 0),
    0
  ),

  executionErrors: results.filter(r => r.error).length,
};

const gates = {
  allCasesCompleted:
    completed.length === benchmark.answers.length,

  correctness:
    summary.correctness !== null &&
    summary.correctness >= 0.90,

  faithfulness:
    summary.faithfulness !== null &&
    summary.faithfulness >= 0.95,

  citationValidity:
    summary.citationValidity === 1,

  citationRelevance:
    summary.citationRelevance !== null &&
    summary.citationRelevance >= 0.90,

  abstention:
    summary.abstentionAccuracy === 1,

  historyPersistence:
    summary.historyPersistence === 1,

  noContradictions:
    summary.contradictedClaims === 0,

  noUnexpectedSources:
    summary.unexpectedSources === 0,

  noExecutionErrors:
    summary.executionErrors === 0,

  allCasesPassed:
    results.length === benchmark.answers.length &&
    results.every(r => r.passed),
};

const passed = Object.values(gates).every(Boolean);

const report = {
  benchmarkVersion: benchmark.version,
  runId: client.runId,
  createdAt: new Date().toISOString(),
  databaseHost: client.testHost,
  evaluationType: "live-study-chat",
  judgeModel: "gemini-3.5-flash-lite",
  plannedCases: benchmark.answers.length,
  completedCases: completed.length,
  passedCases: results.filter(r => r.passed).length,
  summary,
  latency: summarizeLatency(
    results.map(r => r.latencyMs)
  ),
  judgeLatency: summarizeLatency(
    completed.map(r => r.judgeLatencyMs)
  ),
  gates,
  passed,
  manualReviewRequired: true,
  results,
};

await writeFile(
  "evaluation/reports/chat-report.json",
  JSON.stringify(report, null, 2)
);

console.log("\n====================================");
console.log("STUDY CHAT EVALUATION RESULTS");
console.log("====================================");

console.table(summary);
console.table(report.latency);
console.table(gates);

console.log(
  "Automated result:",
  passed ? "PASS" : "FAIL"
);

console.log("Manual review: REQUIRED");
console.log("Report: evaluation/reports/chat-report.json");

process.exitCode = passed ? 0 : 1;
