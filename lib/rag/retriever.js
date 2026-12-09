import { BaseRetriever } from "@llamaindex/core/retriever";

import { lectureRowToNode } from "./llamaindex.js";

export class LectureRetriever extends BaseRetriever {
  constructor({
    user,
    embedQuery,
    searchLectureChunks,
    limit = 5,
    documentId,
  }) {
    super();

    if (!user?.id) {
      throw new Error("Authenticated user is required.");
    }

    if (
      typeof embedQuery !== "function" ||
      typeof searchLectureChunks !== "function"
    ) {
      throw new Error("Retrieval dependencies are required.");
    }

    if (!Number.isInteger(limit) || limit < 1 || limit > 20) {
      throw new Error("Invalid retrieval limit.");
    }

    if (
      documentId !== undefined &&
      (
        typeof documentId !== "string" ||
        !/^[A-Za-z0-9_-]{1,120}$/.test(documentId)
      )
    ) {
      throw new Error("Invalid document ID.");
    }

    this.ownerId = user.id;
    this.isAdmin = user.role === "admin";
    this.embedQuery = embedQuery;
    this.searchLectureChunks = searchLectureChunks;
    this.limit = limit;
    this.documentId = documentId;
  }

  async _retrieve(queryBundle) {
    const query =
      typeof queryBundle === "string"
        ? queryBundle
        : queryBundle?.query;

    if (typeof query !== "string" || !query.trim()) {
      throw new Error("A valid search query is required.");
    }

    if (query.trim().length > 2000) {
      throw new Error("Search query is too long.");
    }

    const embedding = await this.embedQuery(query.trim());

    const rows = await this.searchLectureChunks({
      embedding,
      limit: this.limit,
      documentId: this.documentId,
      ownerId: this.ownerId,
      isAdmin: this.isAdmin,
    });

    return rows.map((row) => {
      const distance = Number(row.distance);

      if (!Number.isFinite(distance)) {
        throw new Error("Invalid retrieval distance.");
      }

      return {
        node: lectureRowToNode(row),
        score: 1 - distance,
      };
    });
  }
}
