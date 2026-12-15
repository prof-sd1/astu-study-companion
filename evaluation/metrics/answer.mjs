export function evaluateCitationReferences({
  answer,
  sources,
  relevantDocuments,
}) {
  const references = [
    ...new Set(
      [...answer.matchAll(/\[Source\s+(\d+)\]/gi)]
        .map((match) => Number(match[1]))
    ),
  ];

  const sourceMap = new Map(
    sources.map((source) => [
      String(source.source).toLowerCase(),
      source,
    ])
  );

  const relevant = new Set(relevantDocuments);

  const valid = [];
  const invalid = [];
  const relevantReferences = [];

  for (const reference of references) {
    const source = sourceMap.get(
      `source ${reference}`
    );

    if (!source) {
      invalid.push(reference);
      continue;
    }

    valid.push(reference);

    if (relevant.has(source.documentId)) {
      relevantReferences.push(reference);
    }
  }

  return {
    references,
    valid,
    invalid,
    relevantReferences,
    referenceValidity: references.length
      ? valid.length / references.length
      : null,
    sourceRelevance: references.length
      ? relevantReferences.length / references.length
      : null,
    hasCitations: references.length > 0,
  };
}
