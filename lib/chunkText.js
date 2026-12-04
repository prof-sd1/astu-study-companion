export function chunkText(text, chunkSize = 1000, overlap = 200) {
  if (overlap >= chunkSize) {
    throw new Error("Overlap must be smaller than chunk size.");
  }

  const normalizedText = text
    .replace(/\r\n/g, "\n")
    .trim();

  const chunks = [];
  let start = 0;

  while (start < normalizedText.length) {
    let end = Math.min(start + chunkSize, normalizedText.length);

    // Prefer breaking at a paragraph or word boundary
    if (end < normalizedText.length) {
      const paragraphBreak = normalizedText.lastIndexOf("\n\n", end);
      const wordBreak = normalizedText.lastIndexOf(" ", end);

      if (paragraphBreak > start + chunkSize * 0.6) {
        end = paragraphBreak;
      } else if (wordBreak > start + chunkSize * 0.6) {
        end = wordBreak;
      }
    }

    const chunk = normalizedText.slice(start, end).trim();

    if (chunk) {
      chunks.push({
        id: `chunk-${chunks.length + 1}`,
        text: chunk,
      });
    }

    if (end >= normalizedText.length) break;

    start = Math.max(end - overlap, start + 1);
  }

  return chunks;
}
