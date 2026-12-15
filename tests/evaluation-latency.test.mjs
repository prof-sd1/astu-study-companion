import test from "node:test";
import assert from "node:assert/strict";

import {
  summarizeLatency,
} from "../evaluation/metrics/latency.mjs";

test("Latency calculates mean and range", () => {
  const result = summarizeLatency([100, 200, 300]);

  assert.equal(result.count, 3);
  assert.equal(result.mean, 200);
  assert.equal(result.min, 100);
  assert.equal(result.max, 300);
});

test("Latency calculates nearest-rank percentiles", () => {
  const result = summarizeLatency(
    [500, 100, 400, 200, 300]
  );

  assert.equal(result.p50, 300);
  assert.equal(result.p95, 500);
});

test("Latency handles empty measurements", () => {
  const result = summarizeLatency([]);

  assert.equal(result.count, 0);
  assert.equal(result.mean, null);
  assert.equal(result.p95, null);
});

test("Latency excludes invalid measurements", () => {
  const result = summarizeLatency([
    100,
    NaN,
    Infinity,
    -20,
    200,
  ]);

  assert.equal(result.count, 2);
  assert.equal(result.mean, 150);
});
