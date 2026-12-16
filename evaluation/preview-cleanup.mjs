import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sql } from "./preview-client.mjs";

assert.equal(
    process.env.CONFIRM_PREVIEW_CLEANUP,
    "delete-synthetic-only"
);

const directory = "evaluation/reports/preview-smoke";

const a = JSON.parse(
    readFileSync(`${directory}/account.json`)
);

const b = JSON.parse(
    readFileSync(`${directory}/secondary-account.json`)
);

for (const account of [a, b]) {
    assert.match(
        account.runId,
        /^[a-f0-9-]{36}$/
    );

    assert.equal(
        account.email,
        `preview-${account.runId}@example.com`
    );

    assert.ok(account.userId);
}

assert.notEqual(a.userId, b.userId);
assert.notEqual(a.email, b.email);

const existing = await sql`
    SELECT id
    FROM "user"
    WHERE id NOT IN (${a.userId}, ${b.userId})
      AND email NOT LIKE 'preview-%@example.com'
`;

assert.equal(existing.length, 1);

const preservedId = existing[0].id;

async function snapshot(userId) {
    const [result] = await sql`
        SELECT
            (SELECT COUNT(*)::int FROM "user"
             WHERE id = ${userId}) AS users,

            (SELECT COUNT(*)::int FROM account
             WHERE user_id = ${userId}) AS accounts,

            (SELECT COUNT(*)::int FROM session
             WHERE user_id = ${userId}) AS sessions,

            (SELECT COUNT(*)::int FROM lecture_chunks
             WHERE owner_id = ${userId}) AS chunks,

            (SELECT COUNT(*)::int FROM agent_conversations
             WHERE user_id = ${userId}) AS conversations,

            (SELECT COUNT(*)::int FROM agent_messages m
             JOIN agent_conversations c
                 ON c.id = m.conversation_id
             WHERE c.user_id = ${userId}) AS messages,

            (SELECT COUNT(*)::int FROM study_history
             WHERE user_id = ${userId}) AS history
    `;

    return result;
}

const before = await snapshot(preservedId);

assert.equal(before.users, 1);
assert.equal(before.chunks, 3);
assert.equal(before.conversations, 1);
assert.equal(before.messages, 4);
assert.equal(before.history, 1);

console.log("Existing account snapshot: PASS");

const primary = await snapshot(a.userId);
const secondary = await snapshot(b.userId);

assert.equal(primary.users, 1);
assert.equal(primary.chunks, 1);
assert.equal(primary.conversations, 1);
assert.equal(primary.messages, 4);
assert.equal(primary.history, 1);

assert.equal(secondary.users, 1);
assert.equal(secondary.chunks, 0);
assert.equal(secondary.conversations, 0);
assert.equal(secondary.messages, 0);
assert.equal(secondary.history, 0);

const syntheticConversations = await sql`
    SELECT id
    FROM agent_conversations
    WHERE user_id = ${a.userId}
`;

assert.equal(syntheticConversations.length, 1);

console.log("Synthetic resource preflight: PASS");

const [deleted] = await sql.transaction(tx => [
    tx`
        WITH removed AS (
            DELETE FROM "user"
            WHERE (
                (id = ${a.userId} AND email = ${a.email})
                OR
                (id = ${b.userId} AND email = ${b.email})
            )
            AND role = 'student'
            AND banned = false
            RETURNING id
        )
        SELECT
            COUNT(*)::int AS deleted,
            1 / CASE
                WHEN COUNT(*) = 2 THEN 1
                ELSE 0
            END AS transaction_guard
        FROM removed
    `
]);

assert.equal(deleted[0].deleted, 2);

console.log("Transactional synthetic deletion: PASS");

const zero = {
    users: 0,
    accounts: 0,
    sessions: 0,
    chunks: 0,
    conversations: 0,
    messages: 0,
    history: 0
};

assert.deepEqual(
    await snapshot(a.userId),
    zero
);

assert.deepEqual(
    await snapshot(b.userId),
    zero
);

const [messages] = await sql`
    SELECT COUNT(*)::int AS count
    FROM agent_messages
    WHERE conversation_id =
        ${syntheticConversations[0].id}
`;

assert.equal(messages.count, 0);

console.log("Synthetic cascade cleanup: PASS");

const after = await snapshot(preservedId);

assert.deepEqual(after, before);

console.table([
    { classification: "existing-before", ...before },
    { classification: "existing-after", ...after }
]);

console.log("Existing account preservation: PASS");

const [remaining] = await sql`
    SELECT
        COUNT(*)::int AS users,
        COUNT(*) FILTER (
            WHERE email LIKE 'preview-%@example.com'
        )::int AS synthetic_users
    FROM "user"
`;

assert.equal(remaining.users, 1);
assert.equal(remaining.synthetic_users, 0);

console.table([remaining]);

console.log("====================================");
console.log("PREVIEW DATABASE CLEANUP: PASS");
console.log("====================================");
