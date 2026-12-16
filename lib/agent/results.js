export function extractAgentResults(messages) {
  const sources = new Map();
  const activity = [];

  for (const message of messages) {
    if (message.getType() !== "tool") {
      continue;
    }

    activity.push({
      tool: message.name || "unknown",
      status: message.status === "error"
        ? "error"
        : "completed",
    });

    if (
      message.name !== "search_lectures" ||
      message.status === "error"
    ) {
      continue;
    }

    try {
      const payload = JSON.parse(message.content);

      for (const result of payload.results ?? []) {
        const metadata = result.metadata ?? {};

        if (!metadata.documentId || !metadata.fileName) {
          continue;
        }

        const key = result.id ||
          `${metadata.documentId}:${metadata.chunkIndex}`;

        sources.set(key, {
          documentId: metadata.documentId,
          fileName: metadata.fileName,
          chunkIndex: metadata.chunkIndex,
          score: result.score,
        });
      }
    } catch {
      // Ignore malformed source metadata.
    }
  }

  return {
    sources: Array.from(sources.values()),
    activity,
  };
}
