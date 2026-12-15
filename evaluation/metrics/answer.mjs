export function extractCitationReferences(answer) {
  const references = new Set();

  const groups = String(answer ?? "").matchAll(
    /\[([^\]\r\n]+)\]/g
  );

  for (const group of groups) {
    const matches = group[1].matchAll(
      /\bSource\s+(\d+)\b/gi
    );

    for (const match of matches) {
      references.add(Number(match[1]));
    }
  }

  return [...references];
}

export function evaluateCitationReferences({
  answer,
  sources = [],
  relevantDocuments = [],
}) {
  const references = extractCitationReferences(answer);

  const sourceMap = new Map();

  for (const source of sources) {
    const label = String(source.source ?? "")
      .trim()
      .toLowerCase();

    sourceMap.set(label, source);
  }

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
