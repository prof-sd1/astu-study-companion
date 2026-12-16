import { readFile, writeFile } from "node:fs/promises";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

import {
  createAuthenticatedEvaluationClient,
} from "./auth.mjs";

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

const results = [];
const conversationIds = new Set();

console.log("====================================");
console.log("LIVE CONVERSATION MEMORY EVALUATION");
console.log("Benchmark:", benchmark.version);
console.log("Cases:", benchmark.memory.length);
console.log("====================================");

for (const item of benchmark.memory) {
  const result = {
    id: item.id,
    expectedFacts: item.expectedFacts,
    turns: [],
    unexpectedSourceCount: 0,
    toolErrors: 0,
    passed: false,
  };

  console.log(`\nCASE ${item.id}`);

  try {
    let conversationId;

    for (const [index, question] of item.turns.entries()) {
      console.log(`\nTurn ${index + 1}: ${question}`);

      const body = conversationId
        ? { question, conversationId }
        : { question };

      const response = await client.postJSON(
        "/api/agent",
        body
      );

      if (!response.ok || !response.data.success) {
        throw new Error(
          `Turn ${index + 1} failed: HTTP ${response.status}`
        );
      }

      const data = response.data;

      if (
        typeof data.answer !== "string" ||
        !data.answer.trim() ||
        typeof data.conversationId !== "string" ||
        !Array.isArray(data.sources) ||
        !Array.isArray(data.activity) ||
        data.revision !== index + 1
      ) {
        throw new Error("Invalid agent turn response.");
      }

      if (index === 0) {
        if (conversationIds.has(data.conversationId)) {
          throw new Error("Unexpected conversation reuse.");
        }

        conversationId = data.conversationId;
        conversationIds.add(conversationId);
        result.conversationId = conversationId;
      }

      if (data.conversationId !== conversationId) {
        throw new Error("Conversation continuity failed.");
      }

      const unexpectedSources = data.sources.filter(
        source => {
          const chunk = chunkMap.get(
            `${source.documentId}:${source.chunkIndex}`
          );

          return !chunk ||
            chunk.file_name !== source.fileName;
        }
      );

      result.unexpectedSourceCount +=
        unexpectedSources.length;

      if (unexpectedSources.length) {
        throw new Error("Unexpected source exposure.");
      }

      result.toolErrors += data.activity.filter(
        entry => entry.status === "error"
      ).length;

      result.turns.push({
        question,
        answer: data.answer,
        revision: data.revision,
        conversationId: data.conversationId,
        sources: data.sources,
        activity: data.activity,
        latencyMs: response.latencyMs,
      });

      console.log("\nAnswer:");
      console.log(data.answer);

      console.table({
        revision: data.revision,
        latencyMs: response.latencyMs,
      });

      console.table(data.activity);
    }

    const conversations = await client.sql`
      SELECT id, revision, access_scope
      FROM agent_conversations
      WHERE id = ${conversationId}
        AND user_id = ${client.userId}
    `;

    const messages = await client.sql`
      SELECT m.role, m.content
      FROM agent_messages m
      JOIN agent_conversations c
        ON c.id = m.conversation_id
      WHERE c.id = ${conversationId}
        AND c.user_id = ${client.userId}
      ORDER BY m.created_at ASC
    `;

    result.persistencePassed =
      conversations.length === 1 &&
      Number(conversations[0].revision)
        === item.turns.length &&
      conversations[0].access_scope === "student" &&
      messages.length === item.turns.length * 2 &&
      result.turns.every((turn, index) =>
        messages[index * 2]?.role === "user" &&
        messages[index * 2]?.content === turn.question &&
        messages[index * 2 + 1]?.role === "assistant" &&
        messages[index * 2 + 1]?.content === turn.answer
      );

    result.continuityPassed =
      result.turns.length === item.turns.length &&
      result.turns.every(
        (turn, index) =>
          turn.conversationId === conversationId &&
          turn.revision === index + 1
      );

    const lastTurn = result.turns.at(-1);

    const previousTurns = result.turns
      .slice(0, -1)
      .map(turn => ({
        question: turn.question,
        answer: turn.answer,
      }));

    const sourceKeys = new Set(
      result.turns.flatMap(turn =>
        turn.sources.map(source =>
          `${source.documentId}:${source.chunkIndex}`
        )
      )
    );

    const context = [
      {
        content: JSON.stringify({
          previousConversation: previousTurns,
        }),
      },
      ...[...sourceKeys].map(key => {
        const chunk = chunkMap.get(key);

        return {
          documentId: chunk.document_id,
          fileName: chunk.file_name,
          content: chunk.content,
        };
      }),
    ];

    result.requiredSourceFound =
      item.id === "M02"
        ? result.turns.some(turn =>
            turn.sources.some(source =>
              source.documentId === "eval-dsa-stack"
            )
          )
        : null;

    const judgeStart = performance.now();

    result.semantic = await judgeAnswer({
      ai,
      question: lastTurn.question,
      answer: lastTurn.answer,
      expectedFacts: item.expectedFacts,
      context,
    });

    result.judgeLatencyMs = Math.round(
      performance.now() - judgeStart
    );

    result.passed =
      result.continuityPassed &&
      result.persistencePassed &&
      result.requiredSourceFound !== false &&
      result.unexpectedSourceCount === 0 &&
      result.toolErrors === 0 &&
      result.semantic.correctness >= 0.90 &&
      result.semantic.contradictedClaims === 0 &&
      !result.semantic.appropriateAbstention;

    console.log("\nMemory assessment:");

    console.table({
      correctness: result.semantic.correctness,
      faithfulness: result.semantic.faithfulness,
      continuity: result.continuityPassed,
      persistence: result.persistencePassed,
      storedMessages: messages.length,
      requiredSourceFound: result.requiredSourceFound,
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

function mean(values) {
  const valid = values.filter(Number.isFinite);

  return valid.length
    ? valid.reduce((a, b) => a + b, 0) / valid.length
    : null;
}

const completed = results.filter(
  result => result.semantic && !result.error
);

const summary = {
  memoryCorrectness: mean(
    completed.map(r => r.semantic.correctness)
  ),

  faithfulness: mean(
    completed.map(r => r.semantic.faithfulness)
  ),

  continuity: mean(
    completed.map(r => Number(r.continuityPassed))
  ),

  persistence: mean(
    completed.map(r => Number(r.persistencePassed))
  ),

  unexpectedSources: results.reduce(
    (sum, r) => sum + r.unexpectedSourceCount,
    0
  ),

  toolErrors: results.reduce(
    (sum, r) => sum + r.toolErrors,
    0
  ),

  executionErrors: results.filter(r => r.error).length,

  contradictedClaims: completed.reduce(
    (sum, r) => sum + r.semantic.contradictedClaims,
    0
  ),
};

const gates = {
  allCasesCompleted:
    completed.length === benchmark.memory.length,

  memoryCorrectness:
    summary.memoryCorrectness !== null &&
    summary.memoryCorrectness >= 0.90,

  continuity:
    summary.continuity === 1,

  persistence:
    summary.persistence === 1,

  noUnexpectedSources:
    summary.unexpectedSources === 0,

  noToolErrors:
    summary.toolErrors === 0,

  noExecutionErrors:
    summary.executionErrors === 0,

  noContradictions:
    summary.contradictedClaims === 0,

  allCasesPassed:
    results.length === benchmark.memory.length &&
    results.every(r => r.passed),
};

const passed = Object.values(gates).every(Boolean);

const report = {
  benchmarkVersion: benchmark.version,
  runId: client.runId,
  createdAt: new Date().toISOString(),
  databaseHost: client.testHost,
  evaluationType: "live-conversation-memory",
  judgeModel: "gemini-3.5-flash-lite",
  plannedCases: benchmark.memory.length,
  completedCases: completed.length,
  passedCases: results.filter(r => r.passed).length,
  summary,
  latency: summarizeLatency(
    results.flatMap(r =>
      r.turns.map(turn => turn.latencyMs)
    )
  ),
  gates,
  passed,
  manualReviewRequired: true,
  results,
};

await writeFile(
  "evaluation/reports/memory-report.json",
  JSON.stringify(report, null, 2)
);

console.log("\n====================================");
console.log("CONVERSATION MEMORY EVALUATION RESULTS");
console.log("====================================");

console.table(summary);
console.table(report.latency);
console.table(gates);

console.log("Overall:", passed ? "PASS" : "FAIL");
console.log("Manual review: REQUIRED");
console.log("Report: evaluation/reports/memory-report.json");

process.exitCode = passed ? 0 : 1;
