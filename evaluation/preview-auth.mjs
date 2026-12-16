import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import {
    createClient,
    sql
} from "./preview-client.mjs";

process.umask(0o077);

const directory = "evaluation/reports/preview-smoke";

const [before] = await sql`
    SELECT
        COUNT(*)::int AS users,
        COUNT(*) FILTER (
            WHERE email LIKE 'preview-%@example.com'
        )::int AS synthetic_users
    FROM "user"
`;

assert.equal(
    before.synthetic_users,
    0,
    "Existing synthetic accounts require inspection."
);

console.log("Existing accounts preserved:", before.users);
console.log("Synthetic account preflight: PASS");

const runId = randomUUID();

const email = `preview-${runId}@example.com`;
const password = randomBytes(24).toString("hex");

const cookieFile = `${directory}/${runId}.cookies`;

writeFileSync(cookieFile, "", {
    mode: 0o600,
    flag: "wx"
});

const client = createClient(cookieFile);

const signup = client.postJSON(
    "/api/auth/sign-up/email",
    {
        name: "Preview Smoke Student",
        email,
        password
    }
);

assert.ok(
    signup.ok,
    `Registration failed: HTTP ${signup.status}`
);

console.log("Registration: PASS");

const users = await sql`
    SELECT id, role, banned
    FROM "user"
    WHERE email = ${email}
`;

assert.equal(users.length, 1);
assert.equal(users[0].role, "student");
assert.equal(users[0].banned, false);

const userId = users[0].id;

writeFileSync(
    `${directory}/account.json`,
    JSON.stringify({
        runId,
        userId,
        email,
        password,
        cookieFile
    }, null, 2),
    { mode: 0o600, flag: "wx" }
);

console.log("Preview database account verification: PASS");

const signin = client.postJSON(
    "/api/auth/sign-in/email",
    { email, password }
);

assert.ok(
    signin.ok,
    `Login failed: HTTP ${signin.status}`
);

console.log("Login: PASS");

const session = client.request(
    "/api/auth/get-session"
);

assert.equal(session.status, 200);
assert.equal(session.data?.user?.id, userId);
assert.equal(session.data?.user?.email, email);
assert.equal(session.data?.user?.role, "student");

console.log("Session identity: PASS");

const documents = client.request(
    "/api/documents"
);

assert.equal(documents.status, 200);
assert.equal(documents.data.success, true);
assert.equal(documents.data.documents.length, 0);

console.log("Student document access: PASS");

const admin = client.request(
    "/api/admin/users"
);

assert.equal(admin.status, 403);

console.log("Student administrator restriction: PASS");
console.log("PREVIEW AUTHENTICATION: PASS");
