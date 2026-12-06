
import { getData } from "pdf-parse/worker";
import { PDFParse } from "pdf-parse";
import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { replaceLectureChunks } from "@/lib/database";
import { getCurrentSession } from "@/lib/auth-guard";
import { chunkText } from "@/lib/chunkText";
import {
  MAX_EXTRACTED_TEXT_CHARS,
  MAX_DOCUMENT_CHUNKS,
  MAX_PDF_BYTES,
  getGeminiClient,
  logServerError,
  safeServerError,
  sanitizeFileName,
} from "@/lib/serverConfig";

PDFParse.setWorker(getData());

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(request) {
  let parser;

  try {
    const session = await getCurrentSession();

    if (!session) {
      return NextResponse.json(
        {
          success: false,
          error: "Please sign in to upload lecture materials.",
        },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || typeof file === "string") {
      return NextResponse.json(
        { success: false, error: "Please upload a PDF file." },
        { status: 400 }
      );
    }

    if (file.type && file.type !== "application/pdf") {
      return NextResponse.json(
        { success: false, error: "Only PDF files are supported." },
        { status: 400 }
      );
    }

    if (!file.size || file.size > MAX_PDF_BYTES) {
      return NextResponse.json(
        {
          success: false,
          error: `PDF must be ${Math.floor(MAX_PDF_BYTES / 1024 / 1024)} MB or smaller for this deployment.`,
        },
        { status: 413 }
      );
    }

    const buffer = new Uint8Array(await file.arrayBuffer());

    const signature = new TextDecoder().decode(buffer.slice(0, 5));

    if (signature !== "%PDF-") {
      return NextResponse.json(
        { success: false, error: "The uploaded file is not a valid PDF." },
        { status: 400 }
      );
    }

    // Use a stable ID based on the actual PDF content.
    const contentHash = createHash("sha256")
      .update(buffer)
      .digest("hex");

    parser = new PDFParse({ data: buffer });

    const result = await parser.getText();

    if (!result.text?.trim()) {
      return NextResponse.json(
        {
          success: false,
          error: "No readable text found. This PDF may contain scanned images.",
        },
        { status: 422 }
      );
    }

    if (result.text.length > MAX_EXTRACTED_TEXT_CHARS) {
      return NextResponse.json(
        {
          success: false,
          error: "This PDF contains too much extracted text for one upload. Split it into smaller files.",
        },
        { status: 413 }
      );
    }

    const chunks = chunkText(result.text, 1_000, 200);

    if (!chunks.length) {
      return NextResponse.json(
        { success: false, error: "No text chunks were created." },
        { status: 422 }
      );
    }

    if (chunks.length > MAX_DOCUMENT_CHUNKS) {
      return NextResponse.json(
        {
          success: false,
          error: `This PDF contains ${chunks.length} chunks, but one upload is limited to ${MAX_DOCUMENT_CHUNKS}. Split it into smaller files.`,
        },
        { status: 413 }
      );
    }

    const requestedDocumentId = formData.get("documentId");

    if (
      requestedDocumentId &&
      (typeof requestedDocumentId !== "string" ||
        !/^[A-Za-z0-9_-]{1,120}$/.test(requestedDocumentId))
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "documentId must contain only letters, numbers, underscores, or hyphens.",
        },
        { status: 400 }
      );
    }

    // Identical PDF content gets the same document ID.
    const documentId = requestedDocumentId || contentHash;

    const ai = getGeminiClient();
    const allEmbeddings = [];

    for (let i = 0; i < chunks.length; i += 10) {
      const batch = chunks.slice(i, i + 10);

      const response = await ai.models.embedContent({
        model: "gemini-embedding-001",
        contents: batch.map((chunk) => chunk.text),
        config: {
          taskType: "RETRIEVAL_DOCUMENT",
          outputDimensionality: 768,
        },
      });

      const embeddings = response.embeddings?.map(
        (item) => item.values
      );

      if (
        !embeddings ||
        embeddings.length !== batch.length ||
        embeddings.some(
          (embedding) => !embedding || embedding.length !== 768
        )
      ) {
        throw new Error("Gemini returned invalid embeddings.");
      }

      allEmbeddings.push(...embeddings);
    }

    const fileName = sanitizeFileName(file.name);

    const ownerPrefix = createHash("sha256")
      .update(session.user.id)
      .digest("hex")
      .slice(0, 16);

    await replaceLectureChunks(
      session.user.id,
      documentId,
      chunks.map((chunk, index) => ({
        id: `${ownerPrefix}-${documentId}-chunk-${index + 1}`,
        documentId,
        fileName,
        chunkIndex: index + 1,
        totalChunks: chunks.length,
        pages: result.total,
        content: chunk.text,
        embedding: allEmbeddings[index],
      }))
    );

    return NextResponse.json({
      success: true,
      message: "PDF processed and stored in Neon successfully.",
      document: {
        documentId,
        fileName,
        fileSize: file.size,
        pages: result.total,
        characters: result.text.length,
        chunks: chunks.length,
        embeddings: allEmbeddings.length,
        embeddingDimensions: 768,
      },
    });
  } catch (error) {
    logServerError("PDF upload failed", error);

    return NextResponse.json(
      {
        success: false,
        error: safeServerError(error, "PDF processing failed."),
      },
      { status: 500 }
    );
  } finally {
    if (parser) await parser.destroy();
  }
}
