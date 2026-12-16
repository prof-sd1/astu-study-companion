import { readFile, writeFile } from "node:fs/promises";
import { randomBytes, randomUUID } from "node:crypto";
import { createEvaluationClient } from "./client.mjs";

const client = await createEvaluationClient();

const lectures = JSON.parse(
  await readFile(
    new URL("./datasets/lectures.json", import.meta.url),
    "utf8"
  )
);

const runId = randomUUID();

const email = `evaluation-${runId}@example.com`;

const password = randomBytes(24).toString("hex");

console.log("Creating isolated evaluation student...");

const signup = await client.postJSON(
  "/api/auth/sign-up/email",
  {
    name: "ASTU Evaluation Student",
    email,
    password,
  }
);

if (!signup.ok) {
  throw new Error(`Registration failed: HTTP ${signup.status}`);
}

const signin = await client.postJSON(
  "/api/auth/sign-in/email",
  {
    email,
    password,
  }
);

if (!signin.ok) {
  throw new Error(`Sign-in failed: HTTP ${signin.status}`);
}

const session = await client.request(
  "/api/auth/get-session"
);

const user = session.data?.user;

if (
  !session.ok ||
  !user?.id ||
  user.email !== email ||
  user.role !== "student"
) {
  throw new Error("Unexpected evaluation account.");
}

const rows = await client.sql`
  SELECT id, role, banned
  FROM "user"
  WHERE id = ${user.id}
    AND email = ${email}
`;

if (
  rows.length !== 1 ||
  rows[0].role !== "student" ||
  rows[0].banned
) {
  throw new Error(
    "Evaluation account not verified in test database."
  );
}

const account = {
  runId,
  userId: user.id,
  email,
  password,
  databaseHost: client.testHost,
  createdAt: new Date().toISOString(),
};

await writeFile(
  "evaluation/reports/account.json",
  JSON.stringify(account, null, 2),
  { mode: 0o600 }
);

console.log("Evaluation student verified.");
console.log(`Uploading ${lectures.length} benchmark PDFs...`);

const results = [];

for (const lecture of lectures) {
  const bytes = await readFile(
    new URL(
      `./fixtures/${lecture.id}.pdf`,
      import.meta.url
    )
  );

  const form = new FormData();

  form.append(
    "file",
    new Blob([bytes], {
      type: "application/pdf",
    }),
    lecture.fileName
  );

  form.append("documentId", lecture.id);

  const result = await client.request(
    "/api/documents/upload",
    {
      method: "POST",
      body: form,
    }
  );

  if (
    !result.ok ||
    !result.data.success ||
    result.data.document?.documentId !== lecture.id
  ) {
    throw new Error(
      `Upload failed for ${lecture.id}: HTTP ${result.status}`
    );
  }

  const document = result.data.document;

  results.push({
    documentId: document.documentId,
    fileName: document.fileName,
    pages: document.pages,
    chunks: document.chunks,
    embeddings: document.embeddings,
    embeddingDimensions: document.embeddingDimensions,
    latencyMs: result.latencyMs,
  });

  console.log(
    `PASS ${lecture.id}: ` +
    `${document.chunks} chunks, ` +
    `${document.embeddingDimensions} dimensions, ` +
    `${result.latencyMs}ms`
  );
}

const listing = await client.request(
  "/api/documents"
);

if (!listing.ok || !listing.data.success) {
  throw new Error("Document listing failed.");
}

const expectedIds = new Set(
  lectures.map((lecture) => lecture.id)
);

const actualIds = new Set(
  listing.data.documents.map(
    (document) => document.documentId
  )
);

if (
  actualIds.size !== expectedIds.size ||
  [...expectedIds].some((id) => !actualIds.has(id))
) {
  throw new Error(
    "Evaluation document isolation verification failed."
  );
}

const stored = await client.sql`
  SELECT
    document_id,
    COUNT(*)::integer AS chunks,
    COUNT(embedding)::integer AS embeddings,
    MIN(vector_dims(embedding)) AS min_dimensions,
    MAX(vector_dims(embedding)) AS max_dimensions
  FROM lecture_chunks
  WHERE owner_id = ${user.id}
  GROUP BY document_id
  ORDER BY document_id
`;

if (
  stored.length !== lectures.length ||
  stored.some(
    (row) =>
      !expectedIds.has(row.document_id) ||
      row.chunks < 1 ||
      row.chunks !== row.embeddings ||
      row.min_dimensions !== 768 ||
      row.max_dimensions !== 768
  )
) {
  throw new Error("Stored embedding verification failed.");
}

const report = {
  runId,
  createdAt: new Date().toISOString(),
  databaseHost: client.testHost,
  documents: results,
  databaseVerification: stored,
  passed: true,
};

await writeFile(
  "evaluation/reports/seed-report.json",
  JSON.stringify(report, null, 2)
);

console.table(results);

console.log("====================================");
console.log("BENCHMARK SEEDING COMPLETE");
console.log("Documents:", stored.length);
console.log(
  "Chunks:",
  stored.reduce((sum, row) => sum + row.chunks, 0)
);
console.log("Embedding dimensions: 768");
console.log("Document isolation: PASS");
console.log("====================================");
