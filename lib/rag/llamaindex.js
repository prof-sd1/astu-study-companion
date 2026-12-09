import {
  Document,
  TextNode,
  MetadataMode,
} from "@llamaindex/core/schema";

import {
  SentenceSplitter,
} from "@llamaindex/core/node-parser";

export async function createLectureNodes(
  text,
  metadata = {},
  options = {}
) {
  if (typeof text !== "string" || !text.trim()) {
    throw new Error("Lecture text is required.");
  }

  const {
    chunkSize = 256,
    chunkOverlap = 40,
  } = options;

  if (
    !Number.isInteger(chunkSize) ||
    !Number.isInteger(chunkOverlap) ||
    chunkSize <= 0 ||
    chunkOverlap < 0 ||
    chunkOverlap >= chunkSize
  ) {
    throw new Error("Invalid chunk configuration.");
  }

  const document = new Document({
    text: text.trim(),
    metadata,
  });

  const splitter = new SentenceSplitter({
    chunkSize,
    chunkOverlap,
  });

  return splitter.getNodesFromDocuments([document]);
}

export async function chunkLectureText(
  text,
  metadata = {},
  options = {}
) {
  const nodes = await createLectureNodes(
    text,
    metadata,
    options
  );

  return nodes.map((node, index) => ({
    id: `chunk-${index + 1}`,
    text: node.getContent(MetadataMode.NONE),
    metadata: node.metadata,
  }));
}

export function lectureRowToNode(row) {
  return new TextNode({
    id_: String(row.id),
    text: row.content,
    metadata: {
      documentId: row.document_id,
      fileName: row.file_name,
      chunkIndex: row.chunk_index,
      totalChunks: row.total_chunks,
      pages: row.pages,
    },
  });
}
