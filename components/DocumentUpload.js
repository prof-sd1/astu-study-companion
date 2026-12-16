"use client";

import { useRef, useState } from "react";
import {
  CloudUpload,
  FileText,
  Loader2,
  Plus,
  ShieldCheck,
} from "lucide-react";

export default function DocumentUpload({
  uploading,
  deleting,
  onUpload,
  onFileSelect,
}) {
  const inputRef = useRef(null);
  const dragDepth = useRef(0);
  const [dragging, setDragging] = useState(false);
  const disabled = uploading || deleting;

  function handleDragEnter(event) {
    event.preventDefault();

    if (disabled) return;

    dragDepth.current += 1;
    setDragging(true);
  }

  function handleDragLeave(event) {
    event.preventDefault();

    dragDepth.current = Math.max(0, dragDepth.current - 1);

    if (dragDepth.current === 0) {
      setDragging(false);
    }
  }

  function handleDrop(event) {
    event.preventDefault();

    dragDepth.current = 0;
    setDragging(false);

    if (disabled) return;

    const file = event.dataTransfer.files?.[0];

    if (file) onUpload(file);
  }

  return (
    <div
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={(event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = disabled ? "none" : "copy";
      }}
      onDrop={handleDrop}
      aria-busy={uploading}
      className={`rounded-2xl border-2 border-dashed p-6 text-center transition-colors sm:p-9 ${
        dragging
          ? "border-cyan-400 bg-cyan-400/10"
          : "border-slate-700 bg-[#0b1324] hover:border-cyan-400/40"
      }`}
    >
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-300">
        {uploading ? (
          <Loader2 size={27} className="animate-spin" />
        ) : (
          <CloudUpload size={29} />
        )}
      </div>

      <h3 className="mt-4 text-base font-semibold text-slate-100">
        {uploading
          ? "Processing your lecture..."
          : dragging
            ? "Drop your PDF here"
            : "Drag and drop your lecture PDF"}
      </h3>

      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-400">
        {uploading
          ? "Extracting text, generating embeddings and indexing your document."
          : "Upload your lecture materials to make them searchable by your academic assistant."}
      </p>

      {uploading ? (
        <div role="status" className="mx-auto mt-6 max-w-xs">
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
            <div className="h-full w-full animate-pulse rounded-full bg-cyan-400/60" />
          </div>

          <p className="mt-3 text-xs text-cyan-300">
            Indexing in progress. Please wait.
          </p>
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:opacity-40"
        >
          <Plus size={17} />
          Browse files
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        aria-label="Select lecture PDF"
        disabled={disabled}
        onChange={onFileSelect}
      />

      <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <FileText size={14} />
          PDF only
        </span>

        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck size={14} />
          Maximum 4 MB
        </span>

        <span>One file at a time</span>
      </div>
    </div>
  );
}
