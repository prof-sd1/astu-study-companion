export function evaluateToolSelection({
  expectedTools,
  successfulTools,
}) {
  const expected = new Set(expectedTools);
  const actual = new Set(successfulTools);

  const matched = [...expected].filter(
    (name) => actual.has(name)
  );

  const missing = [...expected].filter(
    (name) => !actual.has(name)
  );

  const unexpected = [...actual].filter(
    (name) => !expected.has(name)
  );

  return {
    expected: [...expected],
    actual: [...actual],
    matched,
    missing,
    unexpected,
    recall: expected.size
      ? matched.length / expected.size
      : null,
    precision: actual.size
      ? matched.length / actual.size
      : null,
    passed: missing.length === 0,
  };
}
