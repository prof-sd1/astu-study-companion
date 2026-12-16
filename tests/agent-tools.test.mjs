import test from "node:test";
import assert from "node:assert/strict";

import {
  createAcademicTools,
} from "../lib/agent/tools/academic.js";

function setup(role = "student") {
  const calls = [];

  const tools = createAcademicTools({
    user: {
      id: "student-1",
      role,
    },

    listDocuments: async (params) => {
      calls.push(params);

      return [{
        documentId: "doc-1",
        fileName: "networking.pdf",
        pages: 54,
        chunks: 47,
        ownerEmail: "private@example.com",
      }];
    },

    retrieveContext: async (params) => {
      calls.push(params);

      return [{
        source: 1,
        content: "The network layer handles routing.",
        metadata: {
          fileName: "networking.pdf",
        },
        score: 0.85,
      }];
    },

    getHistory: async (userId, limit) => {
      calls.push({ userId, limit });

      return [{
        question: "What is routing?",
        createdAt: "2026-12-09",
      }];
    },
  });

  return {
    calls,
    getTool: (name) =>
      tools.find((item) => item.name === name),
  };
}

test("Agent exposes four academic tools", () => {
  const { getTool } = setup();

  for (const name of [
    "list_documents",
    "search_lectures",
    "get_study_history",
    "create_study_plan",
  ]) {
    assert.ok(getTool(name));
  }
});

test("Document listing preserves ownership", async () => {
  const { getTool, calls } = setup();

  const result = JSON.parse(
    await getTool("list_documents").invoke({})
  );

  assert.equal(result.count, 1);
  assert.equal(calls[0].ownerId, "student-1");
  assert.equal(calls[0].isAdmin, false);

  assert.equal(
    result.documents[0].ownerEmail,
    undefined
  );
});

test("Admin document listing preserves role", async () => {
  const { getTool, calls } = setup("admin");

  await getTool("list_documents").invoke({});

  assert.equal(calls[0].isAdmin, true);
});

test("Search tool uses authenticated retrieval", async () => {
  const { getTool, calls } = setup();

  const result = JSON.parse(
    await getTool("search_lectures").invoke({
      query: "Explain routing.",
      limit: 3,
    })
  );

  assert.equal(result.count, 1);
  assert.equal(calls[0].user.id, "student-1");
  assert.equal(calls[0].limit, 3);
});

test("History tool uses current user only", async () => {
  const { getTool, calls } = setup();

  await getTool("get_study_history").invoke({
    limit: 3,
  });

  assert.equal(calls[0].userId, "student-1");
  assert.equal(calls[0].limit, 3);
});

test("Study plan distributes available time", async () => {
  const { getTool } = setup();

  const result = JSON.parse(
    await getTool("create_study_plan").invoke({
      topics: [
        "Data Link Layer",
        "Network Layer",
        "Transport Layer",
      ],
      totalMinutes: 120,
    })
  );

  assert.equal(result.sessions.length, 3);
  assert.equal(result.sessions[0].minutes, 40);

  assert.equal(
    result.sessions.reduce(
      (sum, session) => sum + session.minutes,
      0
    ),
    120
  );
});

test("Unauthenticated tool creation is rejected", () => {
  assert.throws(
    () => createAcademicTools({}),
    /An authorized user is required/
  );
});

test("Banned user tool creation is rejected", () => {
  assert.throws(
    () => createAcademicTools({
      user: {
        id: "user-1",
        banned: true,
      },
    }),
    /An authorized user is required/
  );
});
