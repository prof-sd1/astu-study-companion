export function summarizeLatency(values) {
  const sorted = values
    .filter((value) =>
      Number.isFinite(value) && value >= 0
    )
    .sort((a, b) => a - b);

  if (!sorted.length) {
    return {
      count: 0,
      min: null,
      max: null,
      mean: null,
      p50: null,
      p95: null,
    };
  }

  const percentile = (p) =>
    sorted[Math.ceil(p * sorted.length) - 1];

  return {
    count: sorted.length,
    min: sorted[0],
    max: sorted.at(-1),
    mean: sorted.reduce((a, b) => a + b, 0)
      / sorted.length,
    p50: percentile(0.50),
    p95: percentile(0.95),
  };
}
