import assert from "node:assert/strict";
import {
    readFileSync,
    copyFileSync,
    chmodSync,
    unlinkSync,
    existsSync
} from "node:fs";

import {
    createClient,
    sql
} from "./preview-client.mjs";

process.umask(0o077);

const directory = "evaluation/reports/preview-smoke";

const accounts = [
    JSON.parse(
        readFileSync(`${directory}/account.json`)
    ),
    JSON.parse(
        readFileSync(`${directory}/secondary-account.json`)
    )
];

assert.notEqual(
    accounts[0].userId,
    accounts[1].userId
);

for (const [index, account] of accounts.entries()) {
    const label = index === 0
        ? "Student A"
        : "Student B";

    assert.equal(
        account.email,
        `preview-${account.runId}@example.com`
    );

    assert.equal(
        account.cookieFile,
        `${directory}/${account.runId}.cookies`
    );

    const users = await sql`
        SELECT id, role, banned
        FROM "user"
        WHERE id = ${account.userId}
          AND email = ${account.email}
    `;

    assert.equal(users.length, 1);
    assert.equal(users[0].role, "student");
    assert.equal(users[0].banned, false);

    const client = createClient(account.cookieFile);

    const before = client.request(
        "/api/auth/get-session"
    );

    assert.equal(before.status, 200);
    assert.equal(
        before.data?.user?.id,
        account.userId
    );

    const sessionId = before.data?.session?.id;

    assert.ok(sessionId);

    const [active] = await sql`
        SELECT COUNT(*)::int AS count
        FROM session
        WHERE id = ${sessionId}
          AND user_id = ${account.userId}
          AND expires_at > NOW()
    `;

    assert.equal(active.count, 1);

    console.log(`${label} active session: PASS`);

    const replayFile =
        `${directory}/${account.runId}-replay.cookies`;

    assert.ok(!existsSync(replayFile));

    copyFileSync(account.cookieFile, replayFile);
    chmodSync(replayFile, 0o600);

    try {
        const logout = client.postJSON(
            "/api/auth/sign-out",
            {}
        );

        assert.ok(
            logout.ok,
            `Logout failed: HTTP ${logout.status}`
        );

        console.log(`${label} logout: PASS`);

        const after = client.request(
            "/api/auth/get-session"
        );

        assert.equal(after.status, 200);
        assert.ok(!after.data?.user);
        assert.ok(!after.data?.session);

        console.log(
            `${label} cleared session: PASS`
        );

        const [revoked] = await sql`
            SELECT COUNT(*)::int AS count
            FROM session
            WHERE id = ${sessionId}
              AND user_id = ${account.userId}
              AND expires_at > NOW()
        `;

        assert.equal(revoked.count, 0);

        console.log(
            `${label} server-side revocation: PASS`
        );

        const replayClient = createClient(replayFile);

        const replay = replayClient.request(
            "/api/auth/get-session"
        );

        assert.equal(replay.status, 200);
        assert.ok(!replay.data?.user);
        assert.ok(!replay.data?.session);

        console.log(
            `${label} stale cookie rejection: PASS`
        );

        for (const path of [
            "/api/documents",
            "/api/history",
            "/api/agent/conversations",
            "/api/admin/users"
        ]) {
            const response = replayClient.request(path);

            assert.equal(
                response.status,
                401,
                `${path}: unexpected status`
            );

            console.log(
                `${label} ${path}: PASS (401)`
            );
        }

        const chat = replayClient.postJSON(
            "/api/chat",
            { question: "Synthetic logout test" }
        );

        assert.equal(chat.status, 401);

        const agent = replayClient.postJSON(
            "/api/agent",
            { question: "Synthetic logout test" }
        );

        assert.equal(agent.status, 401);

        console.log(
            `${label} AI endpoint restriction: PASS`
        );
    } finally {
        unlinkSync(replayFile);
    }
}

console.log("====================================");
console.log("SESSION REVOCATION TESTS: PASS");
console.log("====================================");
