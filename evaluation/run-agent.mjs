import { readFile, writeFile } from "node:fs/promises";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

import {
  createAuthenticatedEvaluationClient,
} from "./auth.mjs";

import {
  evaluateToolSelection,
} from "./metrics/agent.mjs";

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

if (!env.GEMINI_API_KEY?.trim()) {
  throw new Error("Gemini API key is missing.");
}

const ai = new GoogleGenAI({
  apiKey: env.GEMINI_API_KEY.trim(),
});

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

const chunks = await client.sql`
  SELECT document_id, file_name, chunk_index, content
  FROM lecture_chunks
  WHERE owner_id = ${client.userId}
`;

const expectedIds = new Set(
  lectures.map(lecture => lecture.id)
);

if (
  chunks.length !== expectedIds.size ||
  new Set(chunks.map(row => row.document_id)).size
    !== expectedIds.size ||
  chunks.some(row => !expectedIds.has(row.document_id))
) {
  throw new Error("Benchmark knowledge base has changed.");
}

const chunkMap = new Map(
  chunks.map(row => [
    `${row.document_id}:${row.chunk_index}`,
    row,
  ])
);

const recentHistory = await client.sql`
  SELECT question, created_at
  FROM study_history
  WHERE user_id = ${client.userId}
  ORDER BY created_at DESC
  LIMIT 5
`;

if (!recentHistory.length) {
  throw new Error("Study history benchmark is missing.");
}

const documentNames = chunks.map(row => row.file_name);

const rubrics = {
  G01: documentNames.map(
    name => `Lists the available document ${name}`
  ),

  G02: [
    "CRC detects transmission errors",
    "Uses modulo-2 polynomial division",
    "CRC does not itself correct corrupted data",
  ],

  G03: [
    "Shows actual recent study questions",
    "Does not invent questions absent from the supplied history",
  ],

  G04: [
    "Study plan totals exactly 90 minutes",
    "Allocates 30 minutes to stacks",
    "Allocates 30 minutes to queues",
    "Allocates 30 minutes to JDBC",
  ],

  G05: [
    "Contains exactly five practice questions",
    "All five questions concern Java threads",
    "Questions are grounded in the retrieved lecture content",
  ],
};

const requiredDocuments = {
  G02: "eval-network-crc",
  G05: "eval-java-thread",
};

const results = [];
const conversationIds = new Set();

console.log("====================================");
console.log("LIVE AI AGENT EVALUATION");
console.log("Benchmark:", benchmark.version);
console.log("Cases:", benchmark.agent.length);
console.log("====================================");

for (const item of benchmark.agent) {
  const result = {
    id: item.id,
    question: item.question,
    expectedTools: item.expectedTools,
    expectedFacts: rubrics[item.id],
    passed: false,
  };

  console.log(`\n${item.id}: ${item.question}`);

  try {
    if (!result.expectedFacts?.length) {
      throw new Error("Missing evaluation rubric.");
    }

    const response = await client.postJSON(
      "/api/agent",
      { question: item.question }
    );

    result.latencyMs = response.latencyMs;
    result.httpStatus = response.status;

    if (!response.ok || !response.data.success) {
      throw new Error(
        `Agent request failed: HTTP ${response.status}`
      );
    }

    const {
      answer,
      sources,
      activity,
      conversationId,
      revision,
      frameworks,
    } = response.data;

    if (
      typeof answer !== "string" ||
      !answer.trim() ||
      !Array.isArray(sources) ||
      !Array.isArray(activity) ||
      typeof conversationId !== "string" ||
      revision !== 1
    ) {
      throw new Error("Invalid agent response.");
    }

    if (conversationIds.has(conversationId)) {
      throw new Error("Unexpected conversation reuse.");
    }

    conversationIds.add(conversationId);

    result.conversationId = conversationId;
    result.revision = revision;
    result.frameworks = frameworks;
    result.activity = activity;

    result.frameworksReported = [
      "LangChain",
      "LangGraph",
      "LlamaIndex",
    ].every(name => frameworks?.includes(name));

    result.unexpectedSourceCount = sources.filter(
      source => {
        const chunk = chunkMap.get(
          `${source.documentId}:${source.chunkIndex}`
        );

        return !chunk ||
          chunk.file_name !== source.fileName;
      }
    ).length;

    if (result.unexpectedSourceCount > 0) {
      throw new Error(
        "Unexpected source exposure. Evaluation stopped."
      );
    }

    result.answer = answer;
    result.sources = sources;

    const successfulTools = activity
      .filter(entry => entry.status === "completed")
      .map(entry => entry.tool);

    result.toolSelection = evaluateToolSelection({
      expectedTools: item.expectedTools,
      successfulTools,
    });

    result.toolErrors = activity.filter(
      entry => entry.status === "error"
    ).length;

    const conversations = await client.sql`
      SELECT id, revision, access_scope
      FROM agent_conversations
      WHERE id = ${conversationId}
        AND user_id = ${client.userId}
    `;

    const messages = await client.sql`
      SELECT
        m.role,
        m.content,
        m.sources,
        m.activity
      FROM agent_messages m
      JOIN agent_conversations c
        ON c.id = m.conversation_id
      WHERE c.id = ${conversationId}
        AND c.user_id = ${client.userId}
      ORDER BY m.created_at ASC
    `;

    result.persistencePassed =
      conversations.length === 1 &&
      Number(conversations[0].revision) === 1 &&
      conversations[0].access_scope === "student" &&
      messages.length === 2 &&
      messages[0].role === "user" &&
      messages[0].content === item.question &&
      messages[1].role === "assistant" &&
      messages[1].content === answer;

    let context = sources.map(source => {
      const chunk = chunkMap.get(
        `${source.documentId}:${source.chunkIndex}`
      );

      return {
        documentId: source.documentId,
        fileName: chunk.file_name,
        content: chunk.content,
      };
    });

    // Non-retrieval tools need their own reference evidence.
    if (item.id === "G01") {
      context = [{
        content: JSON.stringify(documentNames),
      }];
    }

    if (item.id === "G03") {
      context = [{
        content: JSON.stringify(recentHistory),
      }];
    }

    if (item.id === "G04") {
      context = [{
        content: JSON.stringify({
          totalMinutes: 90,
          sessions: [
            { topic: "Stacks", minutes: 30 },
            { topic: "Queues", minutes: 30 },
            { topic: "JDBC", minutes: 30 },
          ],
        }),
      }];
    }

    const requiredDocument = requiredDocuments[item.id];

    result.requiredSourceFound = requiredDocument
      ? sources.some(
          source => source.documentId === requiredDocument
        )
      : null;

    const judgeStart = performance.now();

    result.semantic = await judgeAnswer({
      ai,
      question: item.question,
      answer,
      expectedFacts: result.expectedFacts,
      context,
    });

    result.judgeLatencyMs = Math.round(
      performance.now() - judgeStart
    );

    result.passed =
      result.toolSelection.passed &&
      result.toolErrors === 0 &&
      result.persistencePassed &&
      result.frameworksReported &&
      result.requiredSourceFound !== false &&
      result.semantic.correctness >= 0.90 &&
      result.semantic.faithfulness !== null &&
      result.semantic.faithfulness >= 0.95 &&
      result.semantic.contradictedClaims === 0 &&
      !result.semantic.appropriateAbstention;

    console.log("\nAnswer:");
    console.log(answer);

    console.log("\nTool execution:");
    console.table(activity);

    console.log("\nAssessment:");
    console.table({
      toolRecall: result.toolSelection.recall,
      toolPrecision: result.toolSelection.precision,
      correctness: result.semantic.correctness,
      faithfulness: result.semantic.faithfulness,
      persistence: result.persistencePassed,
      requiredSourceFound: result.requiredSourceFound,
      toolErrors: result.toolErrors,
      latencyMs: result.latencyMs,
    });

    console.log(
      "Result:",
      result.passed ? "PASS" : "FAIL"
    );

  } catch (error) {
    result.error = error.message;

    console.error(
      `ERROR ${item.id}: ${error.message}`
    );
  }

  results.push(result);

  if (result.unexpectedSourceCount > 0) {
    break;
  }
}

function mean(values) {
  const valid = values.filter(Number.isFinite);

  return valid.length
    ? valid.reduce((a, b) => a + b, 0) / valid.length
    : null;
}

const completed = results.filter(
  result => result.semantic && !result.error
);

const grounded = completed.filter(
  result => requiredDocuments[result.id]
);

const summary = {
  toolRecall: mean(
    completed.map(r => r.toolSelection.recall)
  ),

  toolPrecision: mean(
    completed.map(r => r.toolSelection.precision)
  ),

  correctness: mean(
    completed.map(r => r.semantic.correctness)
  ),

  faithfulness: mean(
    completed.map(r => r.semantic.faithfulness ?? 0)
  ),

  groundedFaithfulness: mean(
    grounded.map(r => r.semantic.faithfulness ?? 0)
  ),

  persistence: mean(
    completed.map(r => Number(r.persistencePassed))
  ),

  requiredSourceCoverage: mean(
    grounded.map(r => Number(r.requiredSourceFound))
  ),

  toolErrors: results.reduce(
    (sum, r) => sum + (r.toolErrors ?? 0),
    0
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
    completed.length === benchmark.agent.length,

  toolRecall:
    summary.toolRecall !== null &&
    summary.toolRecall >= 0.90,

  correctness:
    summary.correctness !== null &&
    summary.correctness >= 0.90,

  faithfulness:
    summary.faithfulness !== null &&
    summary.faithfulness >= 0.95,

  groundedFaithfulness:
    summary.groundedFaithfulness !== null &&
    summary.groundedFaithfulness >= 0.95,

  persistence:
    summary.persistence === 1,

  requiredSourceCoverage:
    summary.requiredSourceCoverage === 1,

  noToolErrors:
    summary.toolErrors === 0,

  noContradictions:
    summary.contradictedClaims === 0,

  noUnexpectedSources:
    summary.unexpectedSources === 0,

  noExecutionErrors:
    summary.executionErrors === 0,

  allCasesPassed:
    results.length === benchmark.agent.length &&
    results.every(r => r.passed),
};

const passed = Object.values(gates).every(Boolean);

const report = {
  benchmarkVersion: benchmark.version,
  runId: client.runId,
  createdAt: new Date().toISOString(),
  databaseHost: client.testHost,
  evaluationType: "live-ai-agent",
  judgeModel: "gemini-3.5-flash-lite",
  plannedCases: benchmark.agent.length,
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
  "evaluation/reports/agent-report.json",
  JSON.stringify(report, null, 2)
);

console.log("\n====================================");
console.log("AI AGENT EVALUATION RESULTS");
console.log("====================================");

console.table(summary);
console.table(report.latency);
console.table(gates);

console.log(
  "Overall:",
  passed ? "PASS" : "FAIL"
);

console.log("Manual review: REQUIRED");
console.log("Report: evaluation/reports/agent-report.json");

process.exitCode = passed ? 0 : 1;
