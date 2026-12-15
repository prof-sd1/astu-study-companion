export function evaluateRetrieval({
  retrievedDocuments,
  relevantDocuments,
  k = 5,
}) {
  if (!Number.isInteger(k) || k < 1) {
    throw new Error("K must be a positive integer.");
  }

  const expected = new Set(relevantDocuments);
  const retrieved = retrievedDocuments.slice(0, k);

  const matched = new Set();
  let firstRelevantRank = 0;

  retrieved.forEach((id, index) => {
    if (expected.has(id)) {
      matched.add(id);

      if (firstRelevantRank === 0) {
        firstRelevantRank = index + 1;
      }
    }
  });

  return {
    k,
    retrievedCount: retrieved.length,
    relevantCount: expected.size,
    matchedCount: matched.size,
    precision: matched.size / k,
    recall: expected.size
      ? matched.size / expected.size
      : null,
    reciprocalRank: expected.size
      ? (firstRelevantRank ? 1 / firstRelevantRank : 0)
      : null,
    hit: expected.size
      ? (matched.size > 0 ? 1 : 0)
      : null,
  };
}

export function summarizeRetrieval(results) {
  const mean = (key) => {
    const values = results
      .map((result) => result[key])
      .filter((value) => Number.isFinite(value));

    return values.length
      ? values.reduce((sum, value) => sum + value, 0)
        / values.length
      : null;
  };

  return {
    cases: results.length,
    precision: mean("precision"),
    recall: mean("recall"),
    mrr: mean("reciprocalRank"),
    hitRate: mean("hit"),
  };
}
