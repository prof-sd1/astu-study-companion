import test from "node:test";
import assert from "node:assert/strict";

import {
  isRetryableProviderError,
  withProviderRetry,
} from "../evaluation/metrics/retry.mjs";

test("Temporary provider statuses are retryable", () => {
  for (const status of [429, 500, 502, 503, 504]) {
    assert.equal(
      isRetryableProviderError({ status }),
      true
    );
  }
});

test("Gemini JSON errors are recognized", () => {
  const error = new Error(
    JSON.stringify({
      error: {
        code: 503,
        status: "UNAVAILABLE",
      },
    })
  );

  assert.equal(
    isRetryableProviderError(error),
    true
  );
});

test("Permanent errors are not retryable", () => {
  for (const status of [400, 401, 403, 404]) {
    assert.equal(
      isRetryableProviderError({ status }),
      false
    );
  }

  assert.equal(
    isRetryableProviderError(
      new Error("Invalid semantic judgment")
    ),
    false
  );
});

test("Successful operation executes only once", async () => {
  let calls = 0;

  const result = await withProviderRetry(
    async () => {
      calls++;
      return "success";
    }
  );

  assert.equal(result, "success");
  assert.equal(calls, 1);
});

test("Temporary failure recovers with backoff", async () => {
  let calls = 0;
  const delays = [];

  const result = await withProviderRetry(
    async () => {
      calls++;

      if (calls < 3) {
        throw Object.assign(
          new Error("Unavailable"),
          { status: 503 }
        );
      }

      return "recovered";
    },
    {
      wait: async ms => delays.push(ms),
      random: () => 0,
    }
  );

  assert.equal(result, "recovered");
  assert.equal(calls, 3);
  assert.deepEqual(delays, [5000, 10000]);
});

test("Retry exhaustion propagates the original error", async () => {
  let calls = 0;

  const failure = Object.assign(
    new Error("Unavailable"),
    { status: 503 }
  );

  await assert.rejects(
    withProviderRetry(
      async () => {
        calls++;
        throw failure;
      },
      {
        maxAttempts: 4,
        wait: async () => {},
        random: () => 0,
      }
    ),
    error => error === failure
  );

  assert.equal(calls, 4);
});

test("Permanent failure stops immediately", async () => {
  let calls = 0;

  await assert.rejects(
    withProviderRetry(
      async () => {
        calls++;
        throw Object.assign(
          new Error("Forbidden"),
          { status: 403 }
        );
      },
      {
        wait: async () => {
          assert.fail("Permanent errors must not retry");
        },
      }
    ),
    /Forbidden/
  );

  assert.equal(calls, 1);
});

test("Invalid retry limits are rejected", async () => {
  await assert.rejects(
    withProviderRetry(
      async () => "unused",
      { maxAttempts: 0 }
    ),
    /Invalid retry attempt limit/
  );
});
