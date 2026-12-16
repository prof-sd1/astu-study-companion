import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import {
    createClient,
    sql
} from "./preview-client.mjs";

process.umask(0o077);

const account = JSON.parse(
    readFileSync(
        "evaluation/reports/preview-smoke/account.json"
    )
);

assert.equal(
    account.email,
    `preview-${account.runId}@example.com`
);

const client = createClient(account.cookieFile);

const session = client.request(
    "/api/auth/get-session"
);

assert.equal(session.status, 200);
assert.equal(session.data?.user?.id, account.userId);
assert.equal(session.data?.user?.email, account.email);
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

console.log("Synthetic session verification: PASS");

const lectures = JSON.parse(
    readFileSync("evaluation/datasets/lectures.json")
);

const lecture = lectures.find(item =>
    /data.link|dll/i.test(
        `${item.id} ${item.fileName}`
    )
);

assert.ok(lecture, "Data Link Layer fixture not found");

const fixture = `evaluation/fixtures/${lecture.id}.pdf`;

assert.ok(existsSync(fixture));

const documentId = `preview-${account.runId}`;

if (process.env.RESUME_PREVIEW_AI === "yes") {
    const existing = client.request("/api/documents");

    assert.equal(existing.status, 200);
    assert.equal(existing.data.documents.length, 1);
    assert.equal(
        existing.data.documents[0].documentId,
        documentId
    );

    const [state] = await sql`
        SELECT
            (SELECT COUNT(*)::int
             FROM agent_conversations
             WHERE user_id = ${account.userId}) AS conversations,
            (SELECT COUNT(*)::int
             FROM study_history
             WHERE user_id = ${account.userId}) AS history
    `;

    assert.equal(state.conversations, 0);
    assert.equal(state.history, 0);

    console.log("Resume preflight: PASS");
    console.log("Existing synthetic PDF reused: PASS");
} else {
const initial = client.request("/api/documents");

assert.equal(initial.status, 200);
assert.equal(initial.data.documents.length, 0);

console.log("Initial document isolation: PASS");

const upload = client.request(
    "/api/documents/upload",
    {
        method: "POST",
        form: [
            `file=@${fixture};type=application/pdf`,
            `documentId=${documentId}`
        ]
    }
);

assert.ok(
    upload.ok,
    `Upload failed: HTTP ${upload.status}`
);

assert.equal(upload.data.success, true);
assert.equal(
    upload.data.document.documentId,
    documentId
);

assert.equal(
    upload.data.document.embeddingDimensions,
    768
);

console.log("PDF upload: PASS");
console.log("Embedding dimensions: 768");


}

const [stored] = await sql`
    SELECT
        COUNT(*)::int AS chunks,
        COUNT(embedding)::int AS embeddings,
        MIN(vector_dims(embedding)) AS dimensions
    FROM lecture_chunks
    WHERE owner_id = ${account.userId}
      AND document_id = ${documentId}
`;

assert.ok(stored.chunks > 0);
assert.equal(stored.chunks, stored.embeddings);
assert.equal(stored.dimensions, 768);

console.log("Stored embeddings: PASS");

const listing = client.request("/api/documents");

assert.equal(listing.status, 200);
assert.equal(listing.data.documents.length, 1);

assert.equal(
    listing.data.documents[0].documentId,
    documentId
);

console.log("Document ownership isolation: PASS");

const rag = client.postJSON(
    "/api/rag/search",
    {
        query: "What is the Data Link Layer?",
        documentId,
        limit: 3
    }
);

assert.equal(rag.status, 200);
assert.equal(rag.data.success, true);
assert.ok(rag.data.results.length > 0);

assert.ok(
    rag.data.results.every(
        result => result.metadata?.documentId === documentId
    ),
    "Unexpected document retrieved"
);

const ownedChunks = await sql`
    SELECT id
    FROM lecture_chunks
    WHERE owner_id = ${account.userId}
      AND document_id = ${documentId}
`;

const ownedChunkIds = new Set(
    ownedChunks.map(chunk => chunk.id)
);

assert.ok(
    rag.data.results.every(
        result => ownedChunkIds.has(result.id)
    ),
    "Unexpected chunk ownership"
);

assert.equal(rag.data.framework, "LlamaIndex");

console.log("LlamaIndex RAG retrieval: PASS");
console.log("RAG chunk ownership: PASS");
console.log("RAG latency:", rag.latencyMs, "ms");

const chat = client.postJSON(
    "/api/chat",
    {
        question: "What is the Data Link Layer?"
    }
);

assert.equal(chat.status, 200);
assert.equal(chat.data.success, true);
assert.ok(chat.data.answer?.trim());
assert.ok(chat.data.sources?.length > 0);

assert.ok(
    chat.data.sources.every(
        source =>
            (source.documentId ?? source.metadata?.documentId)
                === documentId
    ),
    "Unexpected chat source"
);

console.log("Standard Study Chat: PASS");
console.log("Chat latency:", chat.latencyMs, "ms");

const agent = client.postJSON(
    "/api/agent",
    {
        question:
            "Search my uploaded lecture and explain the Data Link Layer using the lecture as your source."
    }
);

assert.equal(agent.status, 200);
assert.equal(agent.data.success, true);
assert.ok(agent.data.answer?.trim());
assert.ok(agent.data.conversationId);
assert.equal(agent.data.revision, 1);
assert.ok(agent.data.sources?.length > 0);

assert.ok(
    agent.data.sources.every(
        source =>
            (source.documentId ?? source.metadata?.documentId)
                === documentId
    ),
    "Unexpected agent source"
);

assert.deepEqual(
    [...agent.data.frameworks].sort(),
    ["LangChain", "LangGraph", "LlamaIndex"].sort()
);

console.log("AI Agent Mode: PASS");
console.log("Framework response contract: PASS");
console.log("Frameworks:", agent.data.frameworks);
console.log("Agent latency:", agent.latencyMs, "ms");

const followup = client.postJSON(
    "/api/agent",
    {
        conversationId: agent.data.conversationId,
        question:
            "Summarize your previous explanation in three short points."
    }
);

assert.equal(followup.status, 200);
assert.equal(followup.data.success, true);
assert.equal(
    followup.data.conversationId,
    agent.data.conversationId
);
assert.equal(followup.data.revision, 2);
assert.ok(followup.data.answer?.trim());

console.log("Agent follow-up: PASS");

const [conversation] = await sql`
    SELECT id, revision, access_scope
    FROM agent_conversations
    WHERE id = ${agent.data.conversationId}
      AND user_id = ${account.userId}
`;

assert.equal(conversation.revision, 2);
assert.equal(conversation.access_scope, "student");

const messages = await sql`
    SELECT role
    FROM agent_messages
    WHERE conversation_id = ${conversation.id}
    ORDER BY created_at, id
`;

assert.deepEqual(
    messages.map(message => message.role),
    ["user", "assistant", "user", "assistant"]
);

console.log("Conversation persistence: PASS");

const history = client.request("/api/history");

assert.equal(history.status, 200);

const [historyCount] = await sql`
    SELECT COUNT(*)::int AS count
    FROM study_history
    WHERE user_id = ${account.userId}
`;

assert.ok(historyCount.count >= 1);

console.log("Study history persistence: PASS");
console.log("====================================");
console.log("PREVIEW AI SMOKE TEST: PASS");
console.log("====================================");
