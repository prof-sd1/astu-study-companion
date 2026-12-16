import { tool } from "@langchain/core/tools";
import { z } from "zod";

export function createAcademicTools({
  user,
  listDocuments,
  retrieveContext,
  getHistory,
  authorize = async () => {},
}) {
  if (!user?.id || user.banned) {
    throw new Error("An authorized user is required.");
  }

  const isAdmin = user.role === "admin";

  const listDocumentsTool = tool(
    async () => {
      await authorize();
      const documents = await listDocuments({
        ownerId: user.id,
        isAdmin,
      });

      await authorize();

      return JSON.stringify({
        count: documents.length,
        documents: documents.slice(0, 50).map((doc) => ({
          documentId: doc.documentId,
          fileName: doc.fileName,
          pages: doc.pages,
          chunks: doc.chunks,
        })),
      });
    },
    {
      name: "list_documents",
      description:
        "List lecture documents accessible to the current user.",
      schema: z.object({}),
    }
  );

  const searchLecturesTool = tool(
    async ({ query, documentId, limit }) => {
      await authorize();
      const results = await retrieveContext({
        user,
        query,
        documentId,
        limit: limit ?? 5,
      });

      await authorize();

      return JSON.stringify({
        count: results.length,
        results,
      });
    },
    {
      name: "search_lectures",
      description:
        "Search authorized lecture materials for relevant academic information. Use retrieved content as evidence for answers, summaries and quizzes.",
      schema: z.object({
        query: z.string().min(1).max(2000),
        documentId: z.string().optional(),
        limit: z.number().int().min(1).max(10).optional(),
      }),
    }
  );

  const studyHistoryTool = tool(
    async ({ limit }) => {
      await authorize();
      const history = await getHistory(
        user.id,
        limit ?? 5
      );

      await authorize();

      return JSON.stringify({
        count: history.length,
        history: history.map((item) => ({
          question: item.question,
          createdAt: item.createdAt,
        })),
      });
    },
    {
      name: "get_study_history",
      description:
        "Retrieve recent study questions belonging to the current user.",
      schema: z.object({
        limit: z.number().int().min(1).max(10).optional(),
      }),
    }
  );

  const studyPlanTool = tool(
    async ({ topics, totalMinutes }) => {
      await authorize();
      const minutesPerTopic = Math.floor(
        totalMinutes / topics.length
      );

      const remainder = totalMinutes % topics.length;

      return JSON.stringify({
        totalMinutes,
        sessions: topics.map((topic, index) => ({
          order: index + 1,
          topic,
          minutes:
            minutesPerTopic + (index < remainder ? 1 : 0),
        })),
      });
    },
    {
      name: "create_study_plan",
      description:
        "Divide available study time among academic topics.",
      schema: z.object({
        topics: z.array(
          z.string().min(1).max(200)
        ).min(1).max(10),
        totalMinutes: z.number().int().min(10).max(720),
      }),
    }
  );

  return [
    listDocumentsTool,
    searchLecturesTool,
    studyHistoryTool,
    studyPlanTool,
  ];
}
