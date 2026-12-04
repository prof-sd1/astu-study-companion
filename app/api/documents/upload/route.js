
import { getData } from "pdf-parse/worker";
import { PDFParse } from "pdf-parse";
import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { randomUUID } from "node:crypto";
import { chunkText } from "@/lib/chunkText";
import chroma from "@/lib/chroma";

PDFParse.setWorker(getData());

export const runtime = "nodejs";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

export async function POST(request) {
  let parser;

  try {
    // 1. Receive uploaded PDF
    const formData = await request.formData();
    const file = formData.get("file");

    // 2. Validate uploaded file
    if (!file || typeof file === "string") {
      return NextResponse.json(
        { success: false, error: "Please upload a PDF file." },
        { status: 400 }
      );
    }

    if (file.type !== "application/pdf") {
      return NextResponse.json(
        { success: false, error: "Only PDF files are supported." },
        { status: 400 }
      );
    }

    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { success: false, error: "PDF must be smaller than 10 MB." },
        { status: 400 }
      );
    }

    // 3. Convert PDF to binary data
    const buffer = new Uint8Array(await file.arrayBuffer());

    // 4. Check PDF signature
    const signature = new TextDecoder().decode(
      buffer.slice(0, 5)
    );

    if (signature !== "%PDF-") {
      return NextResponse.json(
        {
          success: false,
          error: "The uploaded file is not a valid PDF.",
        },
        { status: 400 }
      );
    }

    // 5. Extract PDF text
    parser = new PDFParse({ data: buffer });

    const result = await parser.getText();

    if (!result.text || !result.text.trim()) {
      return NextResponse.json(
        {
          success: false,
          error:
            "No readable text found. This PDF may contain scanned images.",
        },
        { status: 422 }
      );
    }

    // 6. Split extracted text into chunks
    const chunks = chunkText(result.text, 1000, 200);

    if (chunks.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "No text chunks were created.",
        },
        { status: 422 }
      );
    }

  
    // 7. Get ChromaDB collection
const collection = await chroma.getOrCreateCollection({
  name: "astu_lecture_chunks",
  metadata: {
    "hnsw:space": "cosine",
  },
  embeddingFunction: null,
});

    // 8. Create a unique ID for this upload
    const documentId = randomUUID();

    // 9. Generate embeddings in batches of 10
    const batchSize = 10;
    const allEmbeddings = [];

    for (let i = 0; i < chunks.length; i += batchSize) {
      const batch = chunks.slice(i, i + batchSize);

      const response = await ai.models.embedContent({
        model: "gemini-embedding-001",
        contents: batch.map((chunk) => chunk.text),
        config: {
          taskType: "RETRIEVAL_DOCUMENT",
          outputDimensionality: 768,
        },
      });

      const batchEmbeddings = response.embeddings?.map(
        (item) => item.values
      );

      if (
        !batchEmbeddings ||
        batchEmbeddings.length !== batch.length ||
        batchEmbeddings.some(
          (embedding) => !embedding || embedding.length !== 768
        )
      ) {
        throw new Error("Gemini returned invalid embeddings.");
      }

      allEmbeddings.push(...batchEmbeddings);
    }

    // 10. Store chunks and embeddings in ChromaDB
    const ids = chunks.map(
      (_, index) => `${documentId}-chunk-${index + 1}`
    );

    const metadatas = chunks.map((chunk, index) => ({
      documentId,
      fileName: file.name,
      chunkIndex: index + 1,
      totalChunks: chunks.length,
      pages: result.total,
    }));

    await collection.add({
      ids,
      embeddings: allEmbeddings,
      metadatas,
      documents: chunks.map((chunk) => chunk.text),
    });

    // 11. Return upload results
    return NextResponse.json({
      success: true,
      message: "PDF processed and stored in ChromaDB successfully.",

      document: {
        documentId,
        fileName: file.name,
        fileSize: file.size,
        pages: result.total,
        characters: result.text.length,
        chunks: chunks.length,
        embeddings: allEmbeddings.length,
        embeddingDimensions: 768,
      },
    });
  } catch (error) {
    console.error("PDF Upload Error:", error);

    return NextResponse.json(
      {
        success: false,
        error: error.message || "PDF processing failed.",
      },
      { status: 500 }
    );
  } finally {
    if (parser) {
      await parser.destroy();
    }
  }
}
