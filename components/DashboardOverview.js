"use client";

import {
  FileText,
  MessageSquare,
  BookOpen,
  Layers,
  Bot,
  Upload,
  ArrowUpRight,
  ChevronRight,
  Clock,
  Sparkles,
} from "lucide-react";

export default function DashboardOverview({
  firstName,
  documents,
  history,
  isAdmin,
  userId,
  onNavigate,
  onOpenHistory,
}) {
  const totalPages = documents.reduce(
    (sum, doc) => sum + (Number(doc.pages) || 0),
    0
  );

  const totalChunks = documents.reduce(
    (sum, doc) =>
      sum + (Number(doc.chunks ?? doc.storedChunks) || 0),
    0
  );

  const stats = [
    {
      label: "Documents",
      value: documents.length,
      icon: FileText,
      detail: "Available lecture PDFs",
    },
    {
      label: "Saved answers",
      value: history.length,
      icon: MessageSquare,
      detail: "Study chat history",
    },
    {
      label: "Indexed pages",
      value: totalPages,
      icon: BookOpen,
      detail: "Pages across documents",
    },
    {
      label: "Lecture chunks",
      value: totalChunks,
      icon: Layers,
      detail: "Searchable text segments",
    },
  ];

  const actions = [
    {
      title: "AI Study Chat",
      description: "Ask questions grounded in your lecture materials.",
      icon: MessageSquare,
      tab: "AI Study Chat",
      color: "text-cyan-400 bg-cyan-400/10",
    },
    {
      title: "Academic Agent",
      description: "Explore concepts, generate quizzes and plan your study.",
      icon: Bot,
      tab: "AI Agent Mode",
      color: "text-violet-400 bg-violet-400/10",
    },
    {
      title: "Upload lecture PDF",
      description: "Expand your searchable academic knowledge base.",
      icon: Upload,
      tab: "My Documents",
      color: "text-emerald-400 bg-emerald-400/10",
    },
  ];

  return (
    <div className="min-w-0 w-full space-y-6 sm:space-y-8">
      <section className="flex flex-wrap items-center justify-between gap-5">
        <div>
          <div className="mb-3 flex items-center gap-2 text-xs font-medium text-cyan-400">
            <Sparkles size={15} />
            {isAdmin ? "Administration workspace" : "Personal study workspace"}
          </div>

          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Welcome back, {firstName}.
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            What would you like to learn today?
          </p>
        </div>

        <button
          onClick={() => onNavigate("AI Agent Mode")}
          className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-4 py-3 text-sm font-semibold text-slate-950 hover:bg-cyan-300"
        >
          <Bot size={18} />
          Open AI Agent
          <ArrowUpRight size={15} />
        </button>
      </section>

      <section
        aria-label="Study statistics"
        className="grid min-w-0 grid-cols-2 gap-3 xl:grid-cols-4"
      >
        {stats.map(({ label, value, icon: Icon, detail }) => (
          <article
            key={label}
            className="min-w-0 rounded-xl border border-slate-800 bg-[#101b30] p-4 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-400 sm:text-sm">
                {label}
              </p>
              <Icon size={18} className="shrink-0 text-cyan-400" />
            </div>

            <p className="mt-4 text-3xl font-bold tabular-nums tracking-tight">
              {value.toLocaleString()}
            </p>

            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              {detail}
            </p>
          </article>
        ))}
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold">
          Choose your study mode
        </h2>

        <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-3">
          {actions.map(({ title, description, icon: Icon, tab, color }) => (
            <button
              key={tab}
              onClick={() => onNavigate(tab)}
              className="group min-w-0 rounded-xl border border-slate-800 bg-[#101b30] p-5 text-left transition hover:border-cyan-400/40"
            >
              <div className="flex items-center justify-between">
                <span className={`rounded-xl p-3 ${color}`}>
                  <Icon size={22} />
                </span>

                <ArrowUpRight
                  size={17}
                  className="text-slate-600 group-hover:text-cyan-400"
                />
              </div>

              <h3 className="mt-5 font-semibold">{title}</h3>

              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                {description}
              </p>
            </button>
          ))}
        </div>
      </section>

      <section className="grid min-w-0 grid-cols-1 items-start gap-5 xl:grid-cols-2">
        <article className="min-w-0 rounded-xl border border-slate-800 bg-[#101b30] p-5">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">Recent activity</h2>
              <p className="mt-1 text-xs text-slate-500">
                Your latest saved study answers
              </p>
            </div>

            <button
              onClick={() => onNavigate("Study History")}
              className="shrink-0 text-xs font-medium text-cyan-400 hover:text-cyan-300"
            >
              View all
            </button>
          </div>

          {history.length ? (
            <div className="divide-y divide-slate-800">
              {history.slice(0, 5).map((item) => (
                <button
                  key={item.id}
                  onClick={() => onOpenHistory(item)}
                  className="group flex w-full items-center gap-3 py-4 text-left"
                >
                  <span className="rounded-lg bg-slate-800 p-2.5 text-cyan-400">
                    <Clock size={17} />
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium group-hover:text-cyan-300">
                      {item.question}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {item.time}
                    </p>
                  </div>

                  <ChevronRight size={16} className="shrink-0 text-slate-600" />
                </button>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-700 py-10 text-center">
              <Clock size={26} className="mx-auto text-slate-500" />
              <p className="mt-3 text-sm text-slate-400">
                No study activity yet.
              </p>
              <button
                onClick={() => onNavigate("AI Study Chat")}
                className="mt-3 text-sm text-cyan-400"
              >
                Ask your first question
              </button>
            </div>
          )}
        </article>

        <article className="min-w-0 rounded-xl border border-slate-800 bg-[#101b30] p-5">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">
                {isAdmin ? "Recent documents" : "My recent documents"}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Your available academic knowledge base
              </p>
            </div>

            <button
              onClick={() => onNavigate("My Documents")}
              className="shrink-0 text-xs font-medium text-cyan-400 hover:text-cyan-300"
            >
              View all
            </button>
          </div>

          {documents.length ? (
            <div className="divide-y divide-slate-800">
              {documents.slice(0, 5).map((doc) => (
                <div
                  key={`${doc.ownerId || userId}:${doc.documentId}`}
                  className="flex items-center gap-3 py-4"
                >
                  <span className="rounded-lg bg-slate-800 p-2.5 text-cyan-400">
                    <FileText size={18} />
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium" title={doc.fileName}>
                      {doc.fileName}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {doc.pages ?? "—"} pages ·{" "}
                      {doc.chunks ?? doc.storedChunks ?? "—"} chunks
                    </p>
                  </div>

                  <span className="hidden shrink-0 text-xs text-emerald-400 sm:inline">
                    Indexed
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-700 py-10 text-center">
              <FileText size={26} className="mx-auto text-slate-500" />
              <p className="mt-3 text-sm text-slate-400">
                No lecture documents yet.
              </p>
              <button
                onClick={() => onNavigate("My Documents")}
                className="mt-3 text-sm text-cyan-400"
              >
                Upload your first PDF
              </button>
            </div>
          )}
        </article>
      </section>
    </div>
  );
}
