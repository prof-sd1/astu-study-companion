import assert from "node:assert/strict";
import {
    readFileSync,
    writeFileSync,
    existsSync
} from "node:fs";
import {
    randomUUID,
    randomBytes
} from "node:crypto";
import {
    createClient,
    sql
} from "./preview-client.mjs";

process.umask(0o077);

const directory = "evaluation/reports/preview-smoke";

const primary = JSON.parse(
    readFileSync(`${directory}/account.json`)
);

assert.equal(
    primary.email,
    `preview-${primary.runId}@example.com`
);

const secondaryPath = `${directory}/secondary-account.json`;

assert.ok(
    !existsSync(secondaryPath),
    "Secondary account already exists. Inspect before retrying."
);

const primaryClient = createClient(primary.cookieFile);

const primarySession = primaryClient.request(
    "/api/auth/get-session"
);

assert.equal(primarySession.status, 200);
assert.equal(primarySession.data?.user?.id, primary.userId);
assert.equal(primarySession.data?.user?.role, "student");

const [primaryUser] = await sql`
    SELECT id, role, banned
    FROM "user"
    WHERE id = ${primary.userId}
      AND email = ${primary.email}
`;

assert.equal(primaryUser.role, "student");
assert.equal(primaryUser.banned, false);

const [counts] = await sql`
    SELECT
        COUNT(*)::int AS users,
        COUNT(*) FILTER (
            WHERE email LIKE 'preview-%@example.com'
        )::int AS synthetic_users
    FROM "user"
`;

assert.equal(counts.users, 2);
assert.equal(counts.synthetic_users, 1);

const runId = randomUUID();

const secondary = {
    runId,
    email: `preview-${runId}@example.com`,
    password: randomBytes(24).toString("hex"),
    cookieFile: `${directory}/${runId}.cookies`
};

writeFileSync(
    secondaryPath,
    JSON.stringify(secondary, null, 2),
    { mode: 0o600, flag: "wx" }
);

writeFileSync(
    secondary.cookieFile,
    "",
    { mode: 0o600, flag: "wx" }
);

const client = createClient(secondary.cookieFile);

const signup = client.postJSON(
    "/api/auth/sign-up/email",
    {
        name: "Preview Security Student",
        email: secondary.email,
        password: secondary.password
    }
);

assert.ok(
    signup.ok,
    `Registration failed: HTTP ${signup.status}`
);

const users = await sql`
    SELECT id, role, banned
    FROM "user"
    WHERE email = ${secondary.email}
`;

assert.equal(users.length, 1);
assert.equal(users[0].role, "student");
assert.equal(users[0].banned, false);

secondary.userId = users[0].id;

assert.notEqual(
    secondary.userId,
    primary.userId
);

writeFileSync(
    secondaryPath,
    JSON.stringify(secondary, null, 2),
    { mode: 0o600 }
);

console.log("Secondary registration: PASS");

const signin = client.postJSON(
    "/api/auth/sign-in/email",
    {
        email: secondary.email,
        password: secondary.password
    }
);

assert.ok(signin.ok);

const session = client.request(
    "/api/auth/get-session"
);

assert.equal(session.status, 200);
assert.equal(session.data?.user?.id, secondary.userId);
assert.equal(session.data?.user?.role, "student");

console.log("Secondary authentication: PASS");

const documents = client.request("/api/documents");

assert.equal(documents.status, 200);
assert.equal(documents.data.success, true);
assert.equal(documents.data.documents.length, 0);

console.log("Cross-user document listing isolation: PASS");

const conversations = client.request(
    "/api/agent/conversations"
);

assert.equal(conversations.status, 200);
assert.equal(conversations.data.success, true);
assert.equal(conversations.data.conversations.length, 0);

console.log("Cross-user conversation listing isolation: PASS");

const history = client.request("/api/history");

assert.equal(history.status, 200);
assert.equal(history.data.success, true);
assert.equal(history.data.history.length, 0);

console.log("Cross-user history isolation: PASS");

const admin = client.request("/api/admin/users");

assert.equal(admin.status, 403);

console.log("Administrator restriction: PASS");

console.log("====================================");
console.log("SECONDARY ACCOUNT SECURITY: PASS");
console.log("====================================");
