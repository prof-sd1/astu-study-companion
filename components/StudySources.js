"use client";

import { BookOpen, FileText, ChevronDown } from "lucide-react";

export default function StudySources({ sources = [] }) {
  if (!Array.isArray(sources) || !sources.length) {
    return null;
  }

  const groups = new Map();

  sources.forEach((source, index) => {
    if (!source || typeof source !== "object") return;

    const key = source.documentId
      ? `${source.ownerId || ""}:${source.documentId}`
      : `unknown-${index}`;

    if (!groups.has(key)) {
      groups.set(key, {
        id: key,
        fileName: source.fileName || "Lecture document",
        chunks: new Set(),
      });
    }

    if (source.chunkIndex != null) {
      groups.get(key).chunks.add(source.chunkIndex);
    }
  });

  const documents = [...groups.values()];

  if (!documents.length) return null;

  return (
    <section className="mt-6 min-w-0 border-t border-slate-800 pt-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <BookOpen size={17} className="text-cyan-400" />
          Retrieved sources
        </h3>

        <span className="text-xs text-slate-500">
          {documents.length} document groups
        </span>
      </div>

      <div className="space-y-2">
        {documents.map((doc) => (
          <details
            key={doc.id}
            className="group min-w-0 rounded-xl border border-slate-800 bg-[#080e1c]"
          >
            <summary className="flex cursor-pointer list-none items-center gap-3 p-3">
              <span className="shrink-0 rounded-lg bg-cyan-400/10 p-2.5 text-cyan-400">
                <FileText size={17} />
              </span>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium" title={doc.fileName}>
                  {doc.fileName}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {doc.chunks.size} identified chunks
                </p>
              </div>

              <ChevronDown
                size={16}
                className="shrink-0 text-slate-500 transition group-open:rotate-180"
              />
            </summary>

            <div className="flex flex-wrap gap-2 border-t border-slate-800 p-3">
              {[...doc.chunks]
                .sort((a, b) => Number(a) - Number(b))
                .map((chunk) => (
                  <span
                    key={chunk}
                    className="rounded-md bg-slate-800 px-2.5 py-1.5 text-xs text-slate-300"
                  >
                    Chunk {chunk}
                  </span>
                ))}

              {!doc.chunks.size && (
                <p className="text-xs text-slate-500">
                  Chunk identifiers unavailable.
                </p>
              )}
            </div>
          </details>
        ))}
      </div>

      <p className="mt-3 text-xs leading-relaxed text-slate-500">
        Sources identify retrieved lecture chunks, not verified
        PDF page numbers or independently verified citations.
      </p>
    </section>
  );
}
