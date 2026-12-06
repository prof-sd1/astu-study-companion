import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-guard";
import { getGeminiClient, logServerError, safeServerError } from "@/lib/serverConfig";

export const runtime = "nodejs";

export async function POST() {
  try {
    const authorization = await requireAdmin();

    if (!authorization.authorized) {
      return NextResponse.json(
        { success: false, error: "Administrator access required." },
        { status: authorization.status }
      );
    }

    const response = await getGeminiClient().models.embedContent({ model: "gemini-embedding-001", contents: "The Data Link Layer is the second layer of the OSI model.", config: { taskType: "RETRIEVAL_DOCUMENT", outputDimensionality: 768 } });
    const embedding = response.embeddings?.[0]?.values;
    if (!embedding || embedding.length !== 768) throw new Error("Gemini returned an invalid embedding.");
    return NextResponse.json({ success: true, message: "Gemini embedding generated successfully.", model: "gemini-embedding-001", dimensions: embedding.length, preview: embedding.slice(0, 5) });
  } catch (error) {
    logServerError("Embedding connectivity test failed", error);
    return NextResponse.json({ success: false, error: safeServerError(error, "Embedding generation failed.") }, { status: 503 });
  }
}
