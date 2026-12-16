"use client";

import { useState, useRef } from "react";
import {
  History,
  Search,
  Trash2,
  MessageSquare,
  ChevronDown,
  ArrowUpRight,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

import StudyMarkdown from "@/components/StudyMarkdown";
import StudySources from "@/components/StudySources";

export default function StudyHistory({
  history,
  onDelete,
  onOpenHistory,
  onNavigate,
}) {
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const busyRef = useRef(false);

  const query = search.trim().toLowerCase();

  const filtered = history.filter((item) =>
    String(item.question || "").toLowerCase().includes(query) ||
    String(item.answer || "").toLowerCase().includes(query)
  );

  async function remove(id = null) {
    if (busyRef.current) return;

    const confirmed = window.confirm(
      id
        ? "Permanently delete this saved question and answer?"
        : "Permanently delete ALL your saved Study Chat history? This cannot be undone."
    );

    if (!confirmed) return;

    busyRef.current = true;
    setBusy(id || "all");
    setError("");
    setMessage("");

    try {
      const endpoint = id
        ? `/api/history?id=${encodeURIComponent(id)}`
        : "/api/history?all=true";

      const response = await fetch(endpoint, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Deletion failed.");
      }

      onDelete(id);
      setMessage(data.message);
    } catch (err) {
      setError(err.message || "Unable to delete history.");
    } finally {
      busyRef.current = false;
      setBusy(null);
    }
  }

  return (
    <div className="mx-auto w-full min-w-0 max-w-5xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-cyan-400">
            <History size={15} />
            Your learning activity
          </div>

          <h1 className="text-2xl font-bold tracking-tight">
            Study History
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Review and manage your saved academic answers.
          </p>
        </div>

        <button
          type="button"
          onClick={() => remove()}
          disabled={!history.length || busy !== null}
          className="inline-flex items-center gap-2 rounded-lg border border-red-500/25 bg-red-500/10 px-4 py-2.5 text-sm font-medium text-red-400 hover:bg-red-500/20 disabled:opacity-40"
        >
          {busy === "all" ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Trash2 size={16} />
          )}
          Clear all history
        </button>
      </header>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300"
        >
          <AlertCircle size={18} className="shrink-0" />
          {error}
        </div>
      )}

      {message && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-300"
        >
          <CheckCircle2 size={18} className="shrink-0" />
          {message}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-slate-800 bg-[#101b30] px-4 py-3 focus-within:border-cyan-400/40">
          <Search size={18} className="shrink-0 text-slate-500" />

          <input
            type="search"
            aria-label="Search study history"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search questions and answers..."
            className="w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-slate-500"
          />
        </div>

        <span className="text-xs text-slate-400">
          {filtered.length} of {history.length} saved answers
        </span>
      </div>

      {!filtered.length ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-[#101b30] p-10 text-center">
          <History size={32} className="mx-auto text-slate-500" />

          <h2 className="mt-4 font-semibold">
            {history.length ? "No matching answers" : "No study history yet"}
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            {history.length
              ? "Try a different search term."
              : "Your saved questions and answers will appear here."}
          </p>

          {!history.length && (
            <button
              type="button"
              onClick={() => onNavigate("AI Study Chat")}
              className="mt-5 rounded-lg bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-300"
            >
              Start studying
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="min-w-0 rounded-xl border border-slate-800 bg-[#101b30] p-4 sm:p-5"
            >
              <div className="flex items-start gap-3">
                <span className="shrink-0 rounded-lg bg-cyan-400/10 p-2.5 text-cyan-400">
                  <MessageSquare size={18} />
                </span>

                <div className="min-w-0 flex-1">
                  <h2 className="break-words text-sm font-semibold leading-relaxed sm:text-base">
                    {item.question}
                  </h2>

                  <p className="mt-1 text-xs text-slate-500">
                    {item.time}
                  </p>

                  <p className="mt-2 text-xs text-slate-400">
                    {item.sources?.length || 0} retrieved sources
                  </p>
                </div>

                <button
                  type="button"
                  aria-label={`Delete saved answer: ${item.question}`}
                  title="Delete saved answer"
                  disabled={busy !== null}
                  onClick={() => remove(item.id)}
                  className="shrink-0 rounded-lg p-2.5 text-slate-500 hover:bg-red-500/10 hover:text-red-400 disabled:opacity-40"
                >
                  {busy === item.id ? (
                    <Loader2 size={17} className="animate-spin" />
                  ) : (
                    <Trash2 size={17} />
                  )}
                </button>
              </div>

              <details className="group mt-4 border-t border-slate-800 pt-3">
                <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium text-cyan-400">
                  Preview answer
                  <ChevronDown
                    size={16}
                    className="transition group-open:rotate-180"
                  />
                </summary>

                <div className="mt-4 min-w-0 break-words rounded-xl bg-[#0b1324] p-4">
                  <div className="study-markdown">
                    <StudyMarkdown>{item.answer}</StudyMarkdown>
                  </div>

                  <StudySources sources={item.sources} />
                </div>
              </details>

              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => onOpenHistory(item)}
                  disabled={busy !== null}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 hover:border-cyan-400/40 hover:text-cyan-300 disabled:opacity-40"
                >
                  Open in Study Chat
                  <ArrowUpRight size={14} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
