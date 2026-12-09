import { MetadataMode } from "@llamaindex/core/schema";

import { embedQuery } from "@/lib/rag/embeddings";
import { LectureRetriever } from "@/lib/rag/retriever";
import { searchLectureChunks } from "@/lib/database";

export async function retrieveLectureContext({
  user,
  query,
  documentId,
  limit = 5,
}) {
  if (!user?.id || user.banned) {
    throw new Error("An authorized user is required.");
  }

  const retriever = new LectureRetriever({
    user,
    embedQuery,
    searchLectureChunks,
    documentId,
    limit,
  });

  const results = await retriever.retrieve({
    query,
  });

  return results.map(({ node, score }, index) => ({
    source: index + 1,
    id: node.id_,
    content: node.getContent(MetadataMode.NONE),
    metadata: node.metadata,
    score,
    distance: 1 - score,
  }));
}
