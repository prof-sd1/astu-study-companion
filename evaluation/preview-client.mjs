import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import dotenv from "dotenv";
import { neon } from "@neondatabase/serverless";

const expectedHost =
    "ep-red-bar-bear8u4u.c-9.us-east-2.aws.neon.tech";

const expectedUrl =
    "https://astu-study-companion-git-fe-2b2026-samueldagne26-2645s-projects.vercel.app";

const env = dotenv.parse(
    readFileSync(".env.preview.local")
);

const target = new URL(env.DATABASE_URL);

assert.equal(
    target.hostname.replace("-pooler.", "."),
    expectedHost
);

assert.equal(target.pathname, "/neondb");
assert.equal(env.BETTER_AUTH_URL, expectedUrl);

assert.equal(
    process.env.CONFIRM_PREVIEW_TEST,
    "isolated-preview"
);

export const sql = neon(env.DATABASE_URL);

const [identity] = await sql`
    SELECT current_database() AS database
`;

assert.equal(identity.database, "neondb");

export const baseUrl = expectedUrl;

export function createClient(cookieFile) {
    assert.match(
        cookieFile,
        /^evaluation\/reports\/preview-smoke\/[a-zA-Z0-9-]+\.cookies$/
    );

    function request(path, options = {}) {
        assert.ok(path.startsWith("/api/"));
        assert.ok(!path.includes(".."));

        const args = [
            "--yes",
            "vercel@69.2.0",
            "curl",
            `${baseUrl}${path}`,
            "--",
            "--silent",
            "--show-error",
            "--max-time", "180",
            "--cookie", cookieFile,
            "--cookie-jar", cookieFile,
            "--header", `Origin: ${baseUrl}`,
            "--write-out", "\nHTTP_STATUS=%{http_code}\n"
        ];

        if (options.method) {
            args.push("--request", options.method);
        }

        if (options.body !== undefined) {
            args.push(
                "--header", "Content-Type: application/json",
                "--data-binary", "@-"
            );
        }

        if (options.form) {
            for (const field of options.form) {
                args.push("--form", field);
            }
        }

        const start = performance.now();

        const result = spawnSync("npx", args, {
            encoding: "utf8",
            input: options.body === undefined
                ? undefined
                : JSON.stringify(options.body),
            timeout: 210000,
            maxBuffer: 10 * 1024 * 1024
        });

        if (result.error || result.status !== 0) {
            throw new Error(
                `Preview request failed: ${path}`
            );
        }

        const output = result.stdout.trim();

        const match = output.match(
            /\nHTTP_STATUS=(\d+)$/
        );

        assert.ok(match, "Missing HTTP status");

        const status = Number(match[1]);

        const raw = output.slice(
            0,
            match.index
        ).trim();

        let data;

        try {
            data = JSON.parse(raw);
        } catch {
            throw new Error(
                `Unexpected response: ${path}, HTTP ${status}`
            );
        }

        return {
            status,
            ok: status >= 200 && status < 300,
            data,
            latencyMs: Math.round(
                performance.now() - start
            )
        };
    }

    function postJSON(path, body) {
        return request(path, {
            method: "POST",
            body
        });
    }

    return { request, postJSON };
}
