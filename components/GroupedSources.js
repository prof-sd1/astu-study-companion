"use client";

import { FileText, ChevronDown } from "lucide-react";
import { groupSources } from "@/lib/ui/groupSources";

export default function GroupedSources({ sources }) {
  const groups = groupSources(sources);

  if (!groups.length) return null;

  const totalChunks = groups.reduce(
    (total, group) => total + group.chunks.length,
    0
  );

  return (
    <section className="min-w-0 space-y-3 rounded-xl border border-slate-800 bg-[#0A1222] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-semibold text-slate-300">
          Retrieved sources
        </h3>

        <span className="text-[11px] text-slate-500">
          {groups.length} {groups.length === 1 ? "document" : "documents"}
          {" · "}
          {totalChunks} {totalChunks === 1 ? "chunk" : "chunks"}
        </span>
      </div>

      {groups.map((group) => (
        <details
          key={group.key}
          className="group rounded-lg border border-slate-700/50 bg-[#14223A]"
        >
          <summary className="flex cursor-pointer list-none items-center gap-3 p-3 [&::-webkit-details-marker]:hidden">
            <FileText
              size={18}
              className="shrink-0 text-cyan-300"
            />

            <div className="min-w-0 flex-1">
              <p className="break-words text-xs font-medium text-slate-200">
                {group.fileName}
              </p>

              <p className="mt-1 text-[11px] text-slate-500">
                {group.chunks.length} retrieved{" "}
                {group.chunks.length === 1 ? "chunk" : "chunks"}
              </p>
            </div>

            <ChevronDown
              size={16}
              className="shrink-0 text-slate-400 transition-transform group-open:rotate-180"
            />
          </summary>

          <div className="space-y-2 border-t border-slate-700/50 p-3">
            {group.chunks.map((chunk, index) => (
              <div
                key={`${chunk.chunkIndex}-${index}`}
                className="flex items-center justify-between gap-2 rounded-md bg-[#0A1222] px-3 py-2"
              >
                <span className="text-xs text-slate-300">
                  Chunk {chunk.chunkIndex ?? "Unknown"}
                </span>

                {Number.isFinite(chunk.score) && (
                  <span
                    title="Cosine similarity, not answer confidence"
                    className="text-xs tabular-nums text-cyan-300"
                  >
                    {chunk.score.toFixed(3)}
                  </span>
                )}
              </div>
            ))}
          </div>
        </details>
      ))}
    </section>
  );
}
