export function groupSources(sources = []) {
  if (!Array.isArray(sources)) return [];

  const groups = new Map();

  for (const source of sources) {
    if (!source || typeof source !== "object") continue;

    const fileName = source.fileName || "Unknown document";
    const key = JSON.stringify([
      source.documentId || null,
      fileName,
    ]);

    if (!groups.has(key)) {
      groups.set(key, {
        key,
        documentId: source.documentId,
        fileName,
        chunks: new Map(),
      });
    }

    const group = groups.get(key);
    const chunkKey = source.chunkIndex ?? "unknown";
    const existing = group.chunks.get(chunkKey);

    if (
      !existing ||
      (
        Number.isFinite(source.score) &&
        (
          !Number.isFinite(existing.score) ||
          source.score > existing.score
        )
      )
    ) {
      group.chunks.set(chunkKey, {
        chunkIndex: source.chunkIndex,
        score: source.score,
      });
    }
  }

  return Array.from(groups.values()).map((group) => ({
    ...group,
    chunks: Array.from(group.chunks.values()).sort(
      (a, b) =>
        (Number.isFinite(b.score) ? b.score : -Infinity) -
        (Number.isFinite(a.score) ? a.score : -Infinity)
    ),
  }));
}
