import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
    createClient,
    sql
} from "./preview-client.mjs";

const directory = "evaluation/reports/preview-smoke";

const a = JSON.parse(
    readFileSync(`${directory}/account.json`)
);

const b = JSON.parse(
    readFileSync(`${directory}/secondary-account.json`)
);

assert.equal(a.email, `preview-${a.runId}@example.com`);
assert.equal(b.email, `preview-${b.runId}@example.com`);
assert.notEqual(a.userId, b.userId);

const clientA = createClient(a.cookieFile);
const clientB = createClient(b.cookieFile);

for (const [account, client] of [
    [a, clientA],
    [b, clientB]
]) {
    const session = client.request("/api/auth/get-session");

    assert.equal(session.status, 200);
    assert.equal(session.data?.user?.id, account.userId);
    assert.equal(session.data?.user?.role, "student");

    const users = await sql`
        SELECT id, role, banned
        FROM "user"
        WHERE id = ${account.userId}
          AND email = ${account.email}
    `;

    assert.equal(users.length, 1);
    assert.equal(users[0].role, "student");
    assert.equal(users[0].banned, false);
}

console.log("Synthetic identity verification: PASS");

const documentId = `preview-${a.runId}`;

const documents = await sql`
    SELECT id, document_id
    FROM lecture_chunks
    WHERE owner_id = ${a.userId}
      AND document_id = ${documentId}
`;

assert.equal(documents.length, 1);

const conversations = await sql`
    SELECT id, revision, access_scope
    FROM agent_conversations
    WHERE user_id = ${a.userId}
`;

assert.equal(conversations.length, 1);

const conversation = conversations[0];

assert.equal(conversation.revision, 2);
assert.equal(conversation.access_scope, "student");

const history = await sql`
    SELECT id
    FROM study_history
    WHERE user_id = ${a.userId}
`;

assert.equal(history.length, 1);

const historyId = history[0].id;

console.log("Synthetic resource ownership: PASS");

const conversationPath =
    `/api/agent/conversations/${conversation.id}`;

const documentPath =
    `/api/documents/${documentId}`;

const historyPath =
    `/api/history?id=${encodeURIComponent(historyId)}`;

function expectDenied(response, label) {
    assert.ok(
        [403, 404].includes(response.status),
        `${label}: unexpected HTTP ${response.status}`
    );

    console.log(
        `${label}: PASS (HTTP ${response.status})`
    );
}

// Positive control: the legitimate owner has access.

const ownConversation = clientA.request(conversationPath);

assert.equal(ownConversation.status, 200);

console.log("Owner conversation access: PASS");

// Student B attempts to retrieve Student A's document.

const rag = clientB.postJSON(
    "/api/rag/search",
    {
        query: "What is the Data Link Layer?",
        documentId,
        limit: 3
    }
);

assert.equal(rag.status, 200);
assert.equal(rag.data.success, true);
assert.equal(rag.data.results.length, 0);

console.log("Cross-user RAG retrieval: PASS");

// Student B attempts direct conversation access.

expectDenied(
    clientB.request(conversationPath),
    "Cross-user conversation read"
);

// Student B attempts to continue Student A's conversation.

expectDenied(
    clientB.postJSON(
        "/api/agent",
        {
            conversationId: conversation.id,
            question: "Continue the previous explanation."
        }
    ),
    "Cross-user conversation continuation"
);

// Student B attempts unauthorized deletion.

expectDenied(
    clientB.request(conversationPath, {
        method: "DELETE"
    }),
    "Cross-user conversation deletion"
);

expectDenied(
    clientB.request(documentPath, {
        method: "DELETE"
    }),
    "Cross-user document deletion"
);

expectDenied(
    clientB.request(historyPath, {
        method: "DELETE"
    }),
    "Cross-user history deletion"
);

// Administrator-only diagnostic endpoints.

const databaseTest = clientB.request(
    "/api/database/test"
);

assert.equal(databaseTest.status, 403);

console.log("Database diagnostic restriction: PASS");

const embeddingTest = clientB.postJSON(
    "/api/embeddings/test",
    {}
);

assert.equal(embeddingTest.status, 403);

console.log("Embedding diagnostic restriction: PASS");

// Confirm that all targeted resources remain intact.

const [state] = await sql`
    SELECT
        (
            SELECT COUNT(*)::int
            FROM lecture_chunks
            WHERE owner_id = ${a.userId}
              AND document_id = ${documentId}
              AND id = ${documents[0].id}
        ) AS chunks,
        (
            SELECT COUNT(*)::int
            FROM agent_conversations
            WHERE id = ${conversation.id}
              AND user_id = ${a.userId}
        ) AS conversations,
        (
            SELECT revision
            FROM agent_conversations
            WHERE id = ${conversation.id}
              AND user_id = ${a.userId}
        ) AS revision,
        (
            SELECT COUNT(*)::int
            FROM agent_messages
            WHERE conversation_id = ${conversation.id}
        ) AS messages,
        (
            SELECT COUNT(*)::int
            FROM study_history
            WHERE id = ${historyId}
              AND user_id = ${a.userId}
        ) AS history
`;

assert.equal(state.chunks, 1);
assert.equal(state.conversations, 1);
assert.equal(state.revision, 2);
assert.equal(state.messages, 4);
assert.equal(state.history, 1);

console.table([state]);

console.log("Targeted resource preservation: PASS");

const [secondaryState] = await sql`
    SELECT
        (
            SELECT COUNT(*)::int
            FROM lecture_chunks
            WHERE owner_id = ${b.userId}
        ) AS chunks,
        (
            SELECT COUNT(*)::int
            FROM agent_conversations
            WHERE user_id = ${b.userId}
        ) AS conversations,
        (
            SELECT COUNT(*)::int
            FROM study_history
            WHERE user_id = ${b.userId}
        ) AS history
`;

assert.equal(secondaryState.chunks, 0);
assert.equal(secondaryState.conversations, 0);
assert.equal(secondaryState.history, 0);

console.log("Unauthorized write prevention: PASS");

console.log("====================================");
console.log("DIRECT AUTHORIZATION TESTS: PASS");
console.log("====================================");
