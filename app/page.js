"use client";

import { useEffect, useState } from "react";
import StudyMarkdown from "@/components/StudyMarkdown";
import { authClient } from "@/lib/auth-client";
import AuthScreen from "@/components/AuthScreen";
import AgentWorkspace from "@/components/AgentWorkspace";
import {
  BookOpen,
  MessageSquare,
  LayoutDashboard,
  FileText,
  Plus,
  Upload,
  Sparkles,
  GraduationCap,
  Clock,
  Menu,
  X,
  Loader2,
  Bot,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  History,
  Search,
  Send,
  LogOut,
  Users,
  Shield,
  ArrowUpRight,
  Layers,
  UserCheck,
  UserX,
  Trash2,
} from "lucide-react";

const navigation = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "AI Study Chat", icon: MessageSquare },
  { name: "AI Agent Mode", icon: Bot },
  { name: "My Documents", icon: FileText },
  { name: "Study History", icon: Clock },
];

const QUICK_PROMPTS = [
  "Explain a difficult concept",
  "Summarize my lecture",
  "Help me prepare for an exam",
];

const TAB_DESCRIPTIONS = {
  Overview: "Study metrics, recent activity, and quick AI workspace",
  "AI Study Chat": "Ask questions grounded in your uploaded lecture materials",
  "AI Agent Mode": "Multi-step academic assistant with tools and conversation memory",
  "My Documents": "Upload, search, and organize your PDF knowledge base",
  "Study History": "Review saved questions, explanations, and cited sources",
  "User Management": "Manage student accounts, roles, and access status",
};

function getInitials(name, email) {
  const source = (name || email || "S").trim();
  return source.charAt(0).toUpperCase();
}

function formatDocumentDate(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function HomeContent({ session }) {
  const [activeTab, setActiveTab] = useState("Overview");
  const [question, setQuestion] = useState("");
  const [activeQuestion, setActiveQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [sources, setSources] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [questionsAsked, setQuestionsAsked] = useState(0);
  const [history, setHistory] = useState([]);
  const [mobileMenu, setMobileMenu] = useState(false);

  const [documents, setDocuments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadMessage, setUploadMessage] = useState("");
  const [documentSearch, setDocumentSearch] = useState("");
  const [deletingDocument, setDeletingDocument] = useState(null);

  const [managedUsers, setManagedUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState("");
  const [usersMessage, setUsersMessage] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [userActionLoading, setUserActionLoading] = useState("");

  useEffect(() => {
    if (!session?.user?.id) return;

    let isCurrent = true;

    async function loadDocuments() {
      try {
        const response = await fetch("/api/documents");
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.error || "Could not load documents.");
        }

        if (isCurrent) {
          setDocuments(data.documents || []);
        }
      } catch (err) {
        console.error("Failed to load documents:", err);
      }
    }

    loadDocuments();

    async function loadHistory() {
      try {
        const response = await fetch("/api/history");
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.error || "Could not load study history.");
        }

        if (!isCurrent) return;

        setHistory(
          (data.history || []).map((item) => ({
            ...item,
            time: new Date(item.time).toLocaleString("en-US", {
              month: "long",
              day: "numeric",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            }),
            sources: item.sources || [],
          }))
        );
      } catch (err) {
        console.error("Failed to load study history:", err);
      }
    }

    loadHistory();

    return () => {
      isCurrent = false;
    };
  }, [session?.user?.id]);

  useEffect(() => {
    if (
      activeTab !== "User Management" ||
      session?.user?.role !== "admin"
    ) {
      return;
    }

    let isCurrent = true;

    async function loadManagedUsers() {
      setUsersLoading(true);
      setUsersError("");

      try {
        const response = await fetch("/api/admin/users");
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Could not load user accounts.");
        }

        if (isCurrent) {
          setManagedUsers(data.users || []);
        }
      } catch (error) {
        if (isCurrent) {
          setUsersError(error.message || "Could not load user accounts.");
        }
      } finally {
        if (isCurrent) {
          setUsersLoading(false);
        }
      }
    }

    loadManagedUsers();

    return () => {
      isCurrent = false;
    };
  }, [activeTab, session?.user?.role]);

  async function handleUserAction(action, user) {
    if (!user?.id || user.id === session.user.id) return;

    const actionLabel =
      action === "ban"
        ? "deactivate"
        : action === "unban"
          ? "reactivate"
          : "change this user's role";

    if (
      !window.confirm(
        `Are you sure you want to ${actionLabel} for ${user.name} (${user.email})?`
      )
    ) {
      return;
    }

    let payload = {
      action,
      userId: user.id,
    };

    if (action === "set-role") {
      const nextRole = user.role === "admin" ? "student" : "admin";
      payload.role = nextRole;
    }

    if (action === "ban") {
      payload.reason = "Account deactivated by administrator";
    }

    setUserActionLoading(user.id);
    setUsersError("");
    setUsersMessage("");

    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not update this account.");
      }

      const refreshResponse = await fetch("/api/admin/users");
      const refreshData = await refreshResponse.json();

      if (!refreshResponse.ok || !refreshData.success) {
        throw new Error("Action succeeded, but the user list could not refresh.");
      }

      setManagedUsers(refreshData.users || []);
      setUsersMessage(data.message || "Account updated successfully.");
    } catch (error) {
      setUsersError(error.message || "Could not update this account.");
    } finally {
      setUserActionLoading("");
    }
  }

  async function handleAskAI(e) {
    e.preventDefault();

    if (!question.trim() || loading) return;

    const currentQuestion = question.trim();

    setLoading(true);
    setError("");
    setActiveQuestion(currentQuestion);
    setAnswer("");
    setSources([]);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          question: currentQuestion,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Something went wrong.");
      }

      const responseAnswer = data.answer || "";
      const responseSources = data.sources || [];

      setAnswer(responseAnswer);
      setSources(responseSources);
      setQuestionsAsked((previous) => previous + 1);
      const historyResponse = await fetch("/api/history");
      const historyData = await historyResponse.json();

      if (historyResponse.ok && historyData.success) {
        setHistory(
          (historyData.history || []).map((item) => ({
            ...item,
            time: new Date(item.time).toLocaleString("en-US", {
              month: "long",
              day: "numeric",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            }),
            sources: item.sources || [],
          }))
        );
      }
      setActiveTab("AI Study Chat");
      setQuestion("");
    } catch (err) {
      setError(err.message || "Failed to connect to AI.");
    } finally {
      setLoading(false);
    }
  }

  async function handleUpload(e) {
    const file = e.target.files?.[0];

    if (!file) return;

    setUploading(true);
    setUploadError("");
    setUploadMessage("");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/documents/upload", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "PDF upload failed.");
      }

      const uploadedDocument = {
        documentId: data.document.documentId,
        fileName: data.document.fileName,
        pages: data.document.pages,
        chunks: data.document.chunks,
        storedChunks: data.document.chunks,
        fileSize: data.document.fileSize,
        ownerId: session.user.id,
      };

      setDocuments((previous) => [
        ...previous.filter(
          (item) => !(
            item.documentId === uploadedDocument.documentId &&
            (!item.ownerId || item.ownerId === session.user.id)
          )
        ),
        uploadedDocument,
      ]);

      setUploadMessage(
        `${data.document.fileName} uploaded and processed successfully.`
      );
    } catch (err) {
      setUploadError(err.message || "Could not upload the document.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleDeleteDocument(document) {
    if (deletingDocument || uploading) return;

    const confirmed = window.confirm(
      `Remove "${document.fileName}" from your knowledge base? This cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingDocument(document.documentId);
    setUploadError("");
    setUploadMessage("");

    try {
      const response = await fetch(
        `/api/documents/${encodeURIComponent(document.documentId)}`,
        { method: "DELETE" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Document deletion failed.");
      }

      setDocuments(previous =>
        previous.filter(item =>
          !(
            item.documentId === document.documentId &&
            (!item.ownerId || item.ownerId === session.user.id)
          )
        )
      );

      setUploadMessage("Document deleted successfully.");
    } catch (error) {
      setUploadError(error.message);
    } finally {
      setDeletingDocument(null);
    }
  }

  function changeTab(tab) {
    setActiveTab(tab);
    setMobileMenu(false);
    setUploadError("");
  }

  function openHistoryInChat(item) {
    setActiveQuestion(item.question || "");
    setAnswer(item.answer || "");
    setSources(item.sources || []);
    setError("");
    setActiveTab("AI Study Chat");
  }

  const isAdmin = session.user.role === "admin";
  const userInitial = getInitials(session.user.name, session.user.email);
  const firstName = (session.user.name || "Student").trim().split(/\s+/)[0];
  const totalPages = documents.reduce(
    (sum, doc) => sum + (Number(doc.pages) || 0),
    0
  );

  function renderQuestionForm() {
    return (
      <form
        onSubmit={handleAskAI}
        className="rounded-xl border border-slate-700/60 bg-[#0A1222] p-4 transition-colors focus-within:border-cyan-400/50"
      >
        <label htmlFor="study-question-input" className="sr-only">
          Ask a question about your lecture materials
        </label>
        <textarea
          id="study-question-input"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleAskAI(e);
            }
          }}
          placeholder="Ask a question about your uploaded lecture materials..."
          className="min-h-28 w-full resize-none bg-transparent text-sm leading-relaxed text-slate-100 outline-none placeholder:text-slate-500"
          disabled={loading}
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-3">
          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span>Enter to send</span>
            <span className="h-1 w-1 rounded-full bg-slate-700" />
            <span>Shift + Enter for new line</span>
          </div>

          <button
            type="submit"
            disabled={!question.trim() || loading}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#2563EB] to-[#22D3EE] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {loading ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                Thinking...
              </>
            ) : (
              <>
                <span>Ask AI</span>
                <Send size={14} />
              </>
            )}
          </button>
        </div>
      </form>
    );
  }

  function renderAnswer() {
    if (loading) {
      return (
        <div className="space-y-4">
          {activeQuestion && (
            <div className="flex justify-end">
              <div className="max-w-2xl rounded-2xl rounded-tr-sm border border-blue-500/25 bg-[#14223A] px-4 py-3 text-sm leading-relaxed text-slate-100">
                <p className="mb-1 text-[11px] font-medium uppercase tracking-wider text-cyan-300">
                  Your question
                </p>
                <p>{activeQuestion}</p>
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-cyan-400/20 bg-[#101B30] p-6">
            <div className="flex items-center gap-3 text-cyan-300">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-400/10">
                <Loader2 size={18} className="animate-spin" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-100">
                  Searching your lecture materials...
                </p>
                <p className="text-xs text-slate-400">
                  Retrieving relevant chunks and generating a grounded explanation
                </p>
              </div>
            </div>
            <div className="mt-5 space-y-2.5">
              <div className="h-3 w-11/12 animate-pulse rounded bg-slate-800/80" />
              <div className="h-3 w-4/5 animate-pulse rounded bg-slate-800/80" />
              <div className="h-3 w-3/5 animate-pulse rounded bg-slate-800/80" />
            </div>
          </div>
        </div>
      );
    }

    if (error) {
      return (
        <div className="rounded-2xl border border-red-500/25 bg-red-500/10 p-5">
          <div className="flex items-start gap-3">
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-400" />
            <div>
              <p className="text-sm font-semibold text-red-200">
                Request failed
              </p>
              <p className="mt-1 text-sm text-red-300/90">{error}</p>
            </div>
          </div>
        </div>
      );
    }

    if (!answer) return null;

    return (
      <div className="space-y-4">
        {activeQuestion && (
          <div className="flex justify-end">
            <div className="max-w-2xl rounded-2xl rounded-tr-sm border border-blue-500/25 bg-[#14223A] px-5 py-3.5 shadow-sm">
              <div className="mb-1.5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-[10px] text-white">
                  {userInitial}
                </span>
                <span>Your question</span>
              </div>
              <p className="text-sm leading-relaxed text-slate-100">
                {activeQuestion}
              </p>
            </div>
          </div>
        )}

        <section className="overflow-hidden rounded-2xl border border-slate-700/60 bg-[#101B30] shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/90 bg-[#14223A]/60 px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-400/20 bg-cyan-400/10">
                <Bot size={18} className="text-cyan-300" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-100">
                  ASTU Study Companion
                </h3>
                <p className="text-xs text-slate-400">
                  Answer grounded in retrieved lecture materials
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-300">
              <CheckCircle2 size={13} />
              Answer ready
            </span>
          </div>

          <div className="p-5 md:p-7">
            <div className="study-markdown">
              <StudyMarkdown>{answer}</StudyMarkdown>
            </div>

            {sources.length > 0 && (
              <div className="mt-8 border-t border-slate-800/90 pt-6">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <BookOpen size={16} className="text-cyan-300" />
                    <h3 className="text-sm font-semibold text-slate-100">
                      Retrieved Sources ({sources.length})
                    </h3>
                  </div>
                  <span className="text-xs text-slate-500">
                    Matched lecture excerpts
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {sources.map((source, index) => (
                    <div
                      key={`${source.documentId}-${source.chunkIndex}-${index}`}
                      className="rounded-xl border border-slate-800 bg-[#0A1222] p-4 transition-colors hover:border-slate-700"
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-cyan-400/10 px-2 py-0.5 text-xs font-semibold text-cyan-300">
                          <FileText size={12} />
                          {source.source || `Source ${index + 1}`}
                        </span>
                        <span className="font-mono text-[11px] text-slate-500">
                          Chunk {source.chunkIndex ?? "Unknown"}
                        </span>
                      </div>
                      <p
                        className="truncate text-sm font-medium text-slate-200"
                        title={source.fileName}
                      >
                        {source.fileName}
                      </p>
                    </div>
                  ))}
                </div>

                <p className="mt-4 text-xs leading-relaxed text-slate-500">
                  Sources represent retrieved text chunks, not verified PDF page
                  numbers.
                </p>
              </div>
            )}
          </div>
        </section>
      </div>
    );
  }

  function renderUploadMessages() {
    return (
      <>
        {uploadMessage && (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-emerald-400/25 bg-emerald-400/10 px-4 py-3">
            <CheckCircle2
              size={17}
              className="mt-0.5 shrink-0 text-emerald-400"
            />
            <p className="text-xs leading-5 text-emerald-200">
              {uploadMessage}
            </p>
          </div>
        )}

        {uploadError && (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-400/25 bg-red-400/10 px-4 py-3">
            <AlertCircle size={17} className="mt-0.5 shrink-0 text-red-400" />
            <p className="text-xs leading-5 text-red-200">{uploadError}</p>
          </div>
        )}
      </>
    );
  }

  function renderUploadArea() {
    return (
      <div className="rounded-xl border border-dashed border-cyan-400/30 bg-[#0A1222] p-6 text-center transition-colors hover:border-cyan-400/55 md:p-8">
        <div className="mx-auto mb-3.5 flex h-12 w-12 items-center justify-center rounded-xl border border-cyan-400/20 bg-cyan-400/10">
          <Upload size={22} className="text-cyan-300" />
        </div>
        <h3 className="text-sm font-semibold text-slate-100 md:text-base">
          Upload lecture materials
        </h3>
        <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-400 md:text-sm">
          Add your university lecture PDFs so your AI study companion can index
          and reference them in answers.
        </p>

        <div className="mt-5 flex flex-col items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-gradient-to-r from-[#2563EB] to-[#22D3EE] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:brightness-110">
            {uploading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Uploading & indexing...
              </>
            ) : (
              <>
                <Plus size={16} />
                Upload PDF
              </>
            )}
            <input
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={handleUpload}
              disabled={uploading || Boolean(deletingDocument)}
            />
          </label>
          <p className="text-xs text-slate-500">
            PDF only · Maximum 4 MB on the default Vercel configuration
          </p>
        </div>
      </div>
    );
  }

  function renderDocumentList() {
    const filteredDocuments = documents.filter((document) =>
      document.fileName?.toLowerCase().includes(documentSearch.toLowerCase())
    );

    if (filteredDocuments.length === 0) {
      return (
        <div className="rounded-xl border border-slate-800 bg-[#0A1222] px-5 py-12 text-center">
          <FileText size={30} className="mx-auto text-slate-600" />
          <h3 className="mt-3.5 text-sm font-semibold text-slate-100">
            {documents.length === 0
              ? "No documents uploaded yet"
              : "No matching documents"}
          </h3>
          <p className="mt-1.5 text-xs text-slate-500 sm:text-sm">
            {documents.length === 0
              ? "Upload a lecture PDF above to start building your study library."
              : "Try searching with another document name."}
          </p>
        </div>
      );
    }

    return (
      <div className="grid gap-3 md:grid-cols-2">
        {filteredDocuments.map((document) => {
          const uploadedDate = formatDocumentDate(document.uploadedAt);
          const chunkCount = document.chunks ?? document.storedChunks ?? "—";

          return (
            <div
              key={`${document.ownerId || session.user.id}:${document.documentId}`}
              className="group flex flex-col justify-between gap-4 rounded-xl border border-slate-800 bg-[#0A1222] p-4 transition-colors hover:border-cyan-400/30"
            >
              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-blue-500/20 bg-blue-500/10">
                  <FileText size={20} className="text-cyan-300" />
                </div>
                <div className="min-w-0 flex-1">
                  <p
                    className="truncate text-sm font-semibold text-slate-100"
                    title={document.fileName}
                  >
                    {document.fileName}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                    <span>{document.pages ?? "—"} pages</span>
                    <span className="text-slate-600">·</span>
                    <span className="font-mono text-[11px]">
                      {chunkCount} chunks
                    </span>
                    {uploadedDate && (
                      <>
                        <span className="text-slate-600">·</span>
                        <span>{uploadedDate}</span>
                      </>
                    )}
                  </div>
                  {isAdmin && (document.ownerName || document.ownerEmail) && (
                    <p className="mt-1.5 truncate text-xs text-slate-500">
                      Owner: {document.ownerName || document.ownerEmail}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-800/80 pt-3">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                  <CheckCircle2 size={12} />
                  Ready
                </span>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => changeTab("AI Study Chat")}
                    className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-cyan-200"
                  >
                    Study in chat
                    <ChevronRight size={13} />
                  </button>

                  {(!isAdmin || document.ownerId === session.user.id) && (
                    <button
                      type="button"
                      aria-label={`Delete ${document.fileName}`}
                      title="Delete document"
                      onClick={() => handleDeleteDocument(document)}
                      disabled={Boolean(deletingDocument) || uploading}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-400/20 px-2.5 py-2 text-xs text-red-300 hover:bg-red-500/10 disabled:opacity-50"
                    >
                      {deletingDocument === document.documentId ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Trash2 size={14} />
                      )}
                      Delete
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  function renderOverview() {
    return (
      <div className="space-y-6">
        <section className="relative overflow-hidden rounded-2xl border border-slate-700/60 bg-gradient-to-br from-[#14223A] via-[#101B30] to-[#0D182C] p-6 md:p-8">
          <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-400/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                <Sparkles size={13} />
                ASTU AI Study Space
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-100 md:text-3xl">
                Welcome back, {firstName}.{" "}
                <span className="text-cyan-300">Understand deeper.</span>
              </h1>
              <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-slate-300">
                Your personal AI study companion, grounded in your ASTU lecture
                materials. Upload notes, ask targeted questions, and review
                cited explanations.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  onClick={() => changeTab("AI Study Chat")}
                  className="inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-[#080E1C] hover:bg-cyan-300"
                >
                  Start studying
                  <ChevronRight size={16} />
                </button>
                <button
                  onClick={() => changeTab("My Documents")}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-600/70 bg-[#0A1222]/70 px-4 py-2.5 text-sm font-medium text-slate-200 hover:border-cyan-400/40 hover:text-white"
                >
                  <Upload size={15} />
                  Upload lecture PDF
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:w-64 lg:shrink-0">
              <div className="rounded-xl border border-slate-700/60 bg-[#0A1222]/80 p-3.5">
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Knowledge base
                </p>
                <p className="mt-1.5 text-xl font-bold text-slate-100">
                  {documents.length}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {totalPages > 0 ? `${totalPages} pages` : "PDF files"}
                </p>
              </div>
              <div className="rounded-xl border border-slate-700/60 bg-[#0A1222]/80 p-3.5">
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Saved Q&amp;As
                </p>
                <p className="mt-1.5 text-xl font-bold text-slate-100">
                  {history.length}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">Study history</p>
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-3">
          {[
            {
              label: "Uploaded documents",
              value: documents.length,
              meta:
                totalPages > 0
                  ? `${totalPages} total pages indexed`
                  : "Ready for PDF lecture notes",
              icon: FileText,
              color: "text-cyan-300",
              background: "bg-cyan-400/10 border-cyan-400/20",
            },
            {
              label: "Questions asked",
              value: questionsAsked,
              meta: "Asked in this active session",
              icon: MessageSquare,
              color: "text-blue-300",
              background: "bg-blue-500/10 border-blue-400/20",
            },
            {
              label: "Study sessions",
              value: history.length > 0 ? 1 : 0,
              meta: `${history.length} saved conversation${history.length === 1 ? "" : "s"}`,
              icon: Clock,
              color: "text-emerald-300",
              background: "bg-emerald-400/10 border-emerald-400/20",
            },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="rounded-2xl border border-slate-800 bg-[#101B30] p-5 transition-colors hover:border-slate-700"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                      {stat.label}
                    </p>
                    <p className="mt-3 text-3xl font-bold tracking-tight text-slate-100">
                      {stat.value}
                    </p>
                  </div>
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl border ${stat.background}`}
                  >
                    <Icon size={18} className={stat.color} />
                  </div>
                </div>
                <p className="mt-3 text-xs text-slate-500">{stat.meta}</p>
              </div>
            );
          })}
        </section>

        <section className="rounded-2xl border border-slate-800 bg-[#101B30] p-5 md:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/20 bg-cyan-400/10">
                <Sparkles size={18} className="text-cyan-300" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-100">
                  Ask your AI Study Assistant
                </h2>
                <p className="text-xs text-slate-400">
                  Powered by Gemini and grounded in your lecture materials
                </p>
              </div>
            </div>
            <button
              onClick={() => changeTab("AI Study Chat")}
              className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-cyan-200"
            >
              Open full workspace
              <ArrowUpRight size={14} />
            </button>
          </div>

          {renderQuestionForm()}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs font-medium text-slate-500">
              Try a prompt:
            </span>
            {QUICK_PROMPTS.map((suggestion) => (
              <button
                key={suggestion}
                onClick={() => {
                  setQuestion(suggestion);
                  setActiveTab("AI Study Chat");
                }}
                className="rounded-full border border-slate-700/80 bg-[#0A1222] px-3 py-1.5 text-xs text-slate-300 transition-colors hover:border-cyan-400/40 hover:text-cyan-200"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-800 bg-[#101B30] p-5 md:p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-100">
                  Recent activity
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Latest questions and saved AI answers
                </p>
              </div>
              <button
                onClick={() => changeTab("Study History")}
                className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-cyan-200"
              >
                View all
                <ChevronRight size={14} />
              </button>
            </div>

            {history.length > 0 ? (
              <div className="space-y-2.5">
                {history.slice(0, 3).map((item) => (
                  <button
                    key={item.id}
                    onClick={() => openHistoryInChat(item)}
                    className="group flex w-full items-start gap-3 rounded-xl border border-slate-800 bg-[#0A1222] p-3.5 text-left transition-colors hover:border-cyan-400/35"
                  >
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-500/10">
                      <History size={15} className="text-cyan-300" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-100 group-hover:text-cyan-200">
                        {item.question}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>{item.time}</span>
                        <span>·</span>
                        <span>
                          {item.sources.length} source
                          {item.sources.length === 1 ? "" : "s"}
                        </span>
                      </div>
                    </div>
                    <ChevronRight
                      size={16}
                      className="mt-1 shrink-0 text-slate-600 group-hover:text-cyan-300"
                    />
                  </button>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-800 bg-[#0A1222] p-6 text-center">
                <Clock size={24} className="mx-auto text-slate-600" />
                <p className="mt-3 text-sm font-medium text-slate-300">
                  No recent study activity
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Ask your first question to start building your study timeline.
                </p>
                <button
                  onClick={() => changeTab("AI Study Chat")}
                  className="mt-3 text-xs font-semibold text-cyan-300 hover:text-cyan-200"
                >
                  Open AI Study Chat
                </button>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#101B30] p-5 md:p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-100">
                  My Documents
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Your uploaded lecture materials
                </p>
              </div>
              <button
                onClick={() => changeTab("My Documents")}
                className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-cyan-200"
              >
                View all
                <ChevronRight size={14} />
              </button>
            </div>

            {documents.length > 0 ? (
              <div className="space-y-2.5">
                {documents.slice(0, 3).map((document) => (
                  <div
                    key={document.documentId}
                    className="flex items-center gap-3 rounded-xl border border-slate-800 bg-[#0A1222] p-3.5"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/10">
                      <FileText size={17} className="text-cyan-300" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p
                        className="truncate text-sm font-medium text-slate-100"
                        title={document.fileName}
                      >
                        {document.fileName}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {document.pages ?? "—"} pages ·{" "}
                        {document.chunks ?? document.storedChunks ?? "—"}{" "}
                        chunks
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                      <CheckCircle2 size={11} />
                      Ready
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-800 bg-[#0A1222] p-6 text-center">
                <FileText size={24} className="mx-auto text-slate-600" />
                <p className="mt-3 text-sm font-medium text-slate-300">
                  Your documents will appear here
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Upload lecture PDFs so AI answers stay grounded in your
                  course.
                </p>
                <button
                  onClick={() => changeTab("My Documents")}
                  className="mt-3 text-xs font-semibold text-cyan-300 hover:text-cyan-200"
                >
                  Upload your first PDF
                </button>
              </div>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-[#101B30] p-5 md:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                Getting started
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Four simple steps to study smarter with your course materials
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              "Upload your university lecture notes",
              "Ask questions about your documents",
              "Review AI-generated explanations",
              "Explore retrieved source references",
            ].map((item, index) => (
              <div
                key={item}
                className="flex items-start gap-3 rounded-xl border border-slate-800 bg-[#0A1222] p-4"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-cyan-400/25 bg-cyan-400/10 font-mono text-xs font-bold text-cyan-300">
                  {index + 1}
                </span>
                <p className="text-sm leading-snug text-slate-300">{item}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  function renderChatPage() {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-300">
              <Sparkles size={14} />
              AI learning workspace
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-100 md:text-3xl">
              AI Study Chat
            </h1>
            <p className="mt-1.5 text-sm text-slate-400">
              Ask questions and get explanations based on your uploaded ASTU
              lecture materials.
            </p>
          </div>

          <button
            onClick={() => changeTab("My Documents")}
            className="inline-flex items-center gap-2 rounded-full border border-slate-700/70 bg-[#101B30] px-3.5 py-1.5 text-xs font-medium text-slate-300 hover:border-cyan-400/40 hover:text-cyan-200"
          >
            <Layers size={14} className="text-cyan-300" />
            <span>
              {documents.length} document{documents.length === 1 ? "" : "s"}{" "}
              indexed
            </span>
          </button>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#101B30] p-5 md:p-6">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/20 bg-cyan-400/10">
              <Bot size={20} className="text-cyan-300" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-100 md:text-base">
                What would you like to learn?
              </h2>
              <p className="text-xs text-slate-400">
                Your AI assistant searches your lecture knowledge base before
                answering.
              </p>
            </div>
          </div>

          {renderQuestionForm()}

          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-500">Quick prompts:</span>
            {QUICK_PROMPTS.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => setQuestion(suggestion)}
                className="rounded-full border border-slate-700/70 bg-[#0A1222] px-3 py-1 text-xs text-slate-300 hover:border-cyan-400/40 hover:text-cyan-200"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>

        {renderAnswer()}

        {!answer && !loading && !error && (
          <div className="rounded-2xl border border-dashed border-slate-800 bg-[#101B30]/60 px-6 py-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-blue-400/20 bg-blue-500/10">
              <MessageSquare size={22} className="text-cyan-300" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-slate-100">
              Your study conversation starts here
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-slate-400">
              Ask a question about your uploaded materials to receive an
              explanation with retrieved sources.
            </p>
          </div>
        )}
      </div>
    );
  }

  function renderDocumentsPage() {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-300">
              <BookOpen size={14} />
              Your knowledge base
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-100 md:text-3xl">
              My Documents
            </h1>
            <p className="mt-1.5 text-sm text-slate-400">
              {isAdmin
                ? "Manage and explore lecture materials uploaded by all students."
                : "Upload and manage your private lecture materials."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-cyan-400/25 bg-cyan-400/10 px-3.5 py-1.5 text-xs font-medium text-cyan-200">
              {documents.length} document{documents.length === 1 ? "" : "s"}
            </span>
            {totalPages > 0 && (
              <span className="rounded-full border border-slate-700/70 bg-[#101B30] px-3.5 py-1.5 text-xs text-slate-300">
                {totalPages} pages
              </span>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#101B30] p-5 md:p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-100">
              Add lecture materials
            </h2>
            <span className="text-xs text-slate-500">PDF ingestion</span>
          </div>
          {renderUploadMessages()}
          {renderUploadArea()}
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#101B30] p-5 md:p-6">
          <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                Document library
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Documents stored in your Neon database
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
              />
              <input
                type="search"
                value={documentSearch}
                onChange={(e) => setDocumentSearch(e.target.value)}
                placeholder="Search documents..."
                className="w-full rounded-xl border border-slate-700/70 bg-[#0A1222] py-2 pl-9 pr-8 text-sm text-slate-100 outline-none transition-colors focus:border-cyan-400/50"
              />
              {documentSearch && (
                <button
                  type="button"
                  aria-label="Clear document search"
                  onClick={() => setDocumentSearch("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-500 hover:text-slate-200"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>
          {renderDocumentList()}
        </div>
      </div>
    );
  }

  function renderUsersPage() {
    const filteredUsers = managedUsers.filter((user) => {
      const query = userSearch.trim().toLowerCase();

      if (!query) return true;

      return (
        (user.name || "").toLowerCase().includes(query) ||
        (user.email || "").toLowerCase().includes(query)
      );
    });

    const activeCount = managedUsers.filter((user) => !user.banned).length;
    const adminCount = managedUsers.filter(
      (user) => user.role === "admin"
    ).length;
    const bannedCount = managedUsers.filter((user) => user.banned).length;

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-300">
              <Shield size={14} />
              Administration
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-100 md:text-3xl">
              User Management
            </h1>
            <p className="mt-1.5 text-sm text-slate-400">
              Manage student accounts, administrator roles, and account access.
            </p>
          </div>

          <span className="rounded-full border border-cyan-400/25 bg-cyan-400/10 px-3.5 py-1.5 text-xs font-medium text-cyan-200">
            {managedUsers.length} registered account
            {managedUsers.length === 1 ? "" : "s"}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "Total accounts", value: managedUsers.length },
            { label: "Active", value: activeCount },
            { label: "Administrators", value: adminCount },
            { label: "Deactivated", value: bannedCount },
          ].map((metric) => (
            <div
              key={metric.label}
              className="rounded-xl border border-slate-800 bg-[#101B30] px-4 py-3.5"
            >
              <p className="text-xs text-slate-400">{metric.label}</p>
              <p className="mt-1.5 text-2xl font-bold text-slate-100">
                {metric.value}
              </p>
            </div>
          ))}
        </div>

        {usersMessage && (
          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-400/25 bg-emerald-400/10 p-4 text-sm text-emerald-200">
            <CheckCircle2
              size={18}
              className="mt-0.5 shrink-0 text-emerald-400"
            />
            <span>{usersMessage}</span>
          </div>
        )}

        {usersError && (
          <div className="flex items-start gap-2.5 rounded-xl border border-red-400/25 bg-red-400/10 p-4 text-sm text-red-200">
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-400" />
            <span>{usersError}</span>
          </div>
        )}

        <div className="rounded-2xl border border-slate-800 bg-[#101B30] p-5 md:p-6">
          <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                Registered users
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Search accounts and manage their permissions.
              </p>
            </div>

            <div className="relative w-full sm:w-72">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
              />
              <input
                type="search"
                value={userSearch}
                onChange={(event) => setUserSearch(event.target.value)}
                placeholder="Search name or email..."
                className="w-full rounded-xl border border-slate-700/70 bg-[#0A1222] py-2 pl-9 pr-8 text-sm text-slate-100 outline-none transition-colors focus:border-cyan-400/50"
              />
              {userSearch && (
                <button
                  type="button"
                  aria-label="Clear user search"
                  onClick={() => setUserSearch("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-500 hover:text-slate-200"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>

          {usersLoading ? (
            <div className="flex items-center justify-center gap-3 py-14 text-sm text-slate-400">
              <Loader2 size={20} className="animate-spin text-cyan-300" />
              Loading user accounts...
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-[#0A1222] py-14 text-center">
              <Users size={30} className="mx-auto text-slate-600" />
              <h3 className="mt-3.5 text-sm font-semibold text-slate-100">
                No users found
              </h3>
              <p className="mt-1.5 text-xs text-slate-500 sm:text-sm">
                Try another name or email address.
              </p>
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto rounded-xl border border-slate-800 bg-[#0A1222] lg:block">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      <th className="px-4 py-3.5">Account</th>
                      <th className="px-4 py-3.5">Role</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="px-4 py-3.5">Registered</th>
                      <th className="px-4 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80 text-sm">
                    {filteredUsers.map((user) => {
                      const isSelf = user.id === session.user.id;
                      const isBusy = userActionLoading === user.id;
                      const registeredDate = user.createdAt
                        ? new Date(user.createdAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })
                        : "Unknown";

                      return (
                        <tr
                          key={user.id}
                          className="transition-colors hover:bg-[#101B30]/70"
                        >
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#22D3EE] text-xs font-bold text-white">
                                {getInitials(user.name, user.email)}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="truncate font-semibold text-slate-100">
                                    {user.name || "Unnamed user"}
                                  </span>
                                  {isSelf && (
                                    <span className="rounded-full border border-cyan-400/25 bg-cyan-400/10 px-2 py-0.5 text-[10px] font-semibold text-cyan-200">
                                      YOU
                                    </span>
                                  )}
                                </div>
                                <p className="truncate text-xs text-slate-400">
                                  {user.email}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium capitalize ${
                                user.role === "admin"
                                  ? "border-indigo-400/25 bg-indigo-400/10 text-indigo-300"
                                  : "border-blue-400/25 bg-blue-400/10 text-blue-300"
                              }`}
                            >
                              {user.role}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                                user.banned
                                  ? "border-red-400/25 bg-red-400/10 text-red-300"
                                  : "border-emerald-400/25 bg-emerald-400/10 text-emerald-300"
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  user.banned ? "bg-red-400" : "bg-emerald-400"
                                }`}
                              />
                              {user.banned ? "Deactivated" : "Active"}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-slate-400">
                            {registeredDate}
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            {isSelf ? (
                              <span className="text-xs text-slate-500">
                                Protected self account
                              </span>
                            ) : (
                              <div className="inline-flex items-center justify-end gap-2">
                                <button
                                  disabled={isBusy}
                                  onClick={() =>
                                    handleUserAction("set-role", user)
                                  }
                                  className="rounded-lg border border-cyan-400/25 bg-cyan-400/10 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-400/20 disabled:opacity-50"
                                >
                                  {isBusy
                                    ? "Updating..."
                                    : user.role === "admin"
                                      ? "Change to student"
                                      : "Promote to admin"}
                                </button>
                                {user.banned ? (
                                  <button
                                    disabled={isBusy}
                                    onClick={() =>
                                      handleUserAction("unban", user)
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/25 bg-emerald-400/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-400/20 disabled:opacity-50"
                                  >
                                    <UserCheck size={13} />
                                    Reactivate
                                  </button>
                                ) : (
                                  <button
                                    disabled={isBusy}
                                    onClick={() =>
                                      handleUserAction("ban", user)
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg border border-red-400/25 bg-red-400/10 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-400/20 disabled:opacity-50"
                                  >
                                    <UserX size={13} />
                                    Deactivate
                                  </button>
                                )}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="space-y-3 lg:hidden">
                {filteredUsers.map((user) => {
                  const isSelf = user.id === session.user.id;
                  const isBusy = userActionLoading === user.id;

                  return (
                    <article
                      key={user.id}
                      className="rounded-xl border border-slate-800 bg-[#0A1222] p-4"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex min-w-0 items-start gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#22D3EE] text-sm font-bold text-white">
                            {getInitials(user.name, user.email)}
                          </div>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-semibold text-slate-100">
                                {user.name || "Unnamed user"}
                              </h3>

                              {isSelf && (
                                <span className="rounded-full border border-cyan-400/25 bg-cyan-400/10 px-2 py-0.5 text-[10px] font-semibold text-cyan-200">
                                  YOU
                                </span>
                              )}
                            </div>

                            <p className="mt-0.5 break-all text-xs text-slate-400">
                              {user.email}
                            </p>

                            <p className="mt-1.5 text-xs text-slate-500">
                              Registered:{" "}
                              {user.createdAt
                                ? new Date(user.createdAt).toLocaleDateString(
                                    "en-US",
                                    {
                                      month: "long",
                                      day: "numeric",
                                      year: "numeric",
                                    }
                                  )
                                : "Unknown"}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full border px-2.5 py-1 text-xs font-semibold capitalize ${
                              user.role === "admin"
                                ? "border-indigo-400/25 bg-indigo-400/10 text-indigo-300"
                                : "border-blue-400/25 bg-blue-400/10 text-blue-300"
                            }`}
                          >
                            {user.role}
                          </span>

                          <span
                            className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${
                              user.banned
                                ? "border-red-400/25 bg-red-400/10 text-red-300"
                                : "border-emerald-400/25 bg-emerald-400/10 text-emerald-300"
                            }`}
                          >
                            {user.banned ? "Deactivated" : "Active"}
                          </span>
                        </div>
                      </div>

                      {!isSelf ? (
                        <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-800 pt-3.5">
                          <button
                            disabled={isBusy}
                            onClick={() => handleUserAction("set-role", user)}
                            className="rounded-lg border border-cyan-400/25 bg-cyan-400/10 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-400/20 disabled:opacity-50"
                          >
                            {isBusy
                              ? "Updating..."
                              : user.role === "admin"
                                ? "Change to student"
                                : "Promote to admin"}
                          </button>

                          {user.banned ? (
                            <button
                              disabled={isBusy}
                              onClick={() => handleUserAction("unban", user)}
                              className="rounded-lg border border-emerald-400/25 bg-emerald-400/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-400/20 disabled:opacity-50"
                            >
                              Reactivate account
                            </button>
                          ) : (
                            <button
                              disabled={isBusy}
                              onClick={() => handleUserAction("ban", user)}
                              className="rounded-lg border border-red-400/25 bg-red-400/10 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-400/20 disabled:opacity-50"
                            >
                              Deactivate account
                            </button>
                          )}
                        </div>
                      ) : (
                        <p className="mt-4 border-t border-slate-800 pt-3.5 text-xs text-slate-500">
                          Your own administrator account is protected from role
                          changes and deactivation here.
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  function renderHistoryPage() {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-300">
              <History size={14} />
              Your learning activity
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-100 md:text-3xl">
              Study History
            </h1>
            <p className="mt-1.5 text-sm text-slate-400">
              Review your saved questions and AI answers across study sessions.
            </p>
          </div>

          <span className="rounded-full border border-cyan-400/25 bg-cyan-400/10 px-3.5 py-1.5 text-xs font-medium text-cyan-200">
            {history.length} saved item{history.length === 1 ? "" : "s"}
          </span>
        </div>

        {history.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 bg-[#101B30]/60 px-6 py-16 text-center">
            <Clock size={30} className="mx-auto text-slate-600" />
            <h2 className="mt-4 text-base font-semibold text-slate-100">
              No study activity yet
            </h2>
            <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-slate-400">
              Your questions and AI responses will appear here as you study.
            </p>
            <button
              onClick={() => changeTab("AI Study Chat")}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
            >
              Ask your first question
              <ChevronRight size={15} />
            </button>
          </div>
        ) : (
          <div className="relative space-y-5 sm:border-l sm:border-slate-800 sm:pl-7">
            {history.map((item, index) => (
              <article
                key={item.id}
                className="relative rounded-2xl border border-slate-800 bg-[#101B30] p-5 transition-colors hover:border-slate-700 md:p-6"
              >
                <span className="absolute -left-[33px] top-6 hidden h-3 w-3 rounded-full border-2 border-cyan-400 bg-[#080E1C] sm:block" />

                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3.5">
                  <div className="flex items-center gap-2.5">
                    <span className="rounded-md bg-cyan-400/10 px-2.5 py-1 font-mono text-xs font-semibold text-cyan-300">
                      Question #{history.length - index}
                    </span>
                    <span className="rounded-md border border-slate-700/70 bg-[#0A1222] px-2.5 py-1 text-xs text-slate-400">
                      {item.sources.length} source
                      {item.sources.length === 1 ? "" : "s"}
                    </span>
                  </div>
                  <span className="text-xs text-slate-400">{item.time}</span>
                </div>

                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-blue-500/20 bg-blue-500/10">
                    <MessageSquare size={15} className="text-blue-300" />
                  </div>
                  <p className="pt-0.5 text-sm font-semibold leading-relaxed text-slate-100 md:text-base">
                    {item.question}
                  </p>
                </div>

                <div className="mt-4 rounded-xl border border-slate-800/90 bg-[#0A1222] p-4 md:p-5">
                  <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-300">
                    <Bot size={14} />
                    AI Response
                  </div>
                  <div className="study-markdown">
                    <StudyMarkdown>{item.answer}</StudyMarkdown>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {item.sources.slice(0, 3).map((src, srcIdx) => (
                      <span
                        key={`${item.id}-src-${srcIdx}`}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-[#0A1222] px-2.5 py-1 text-xs text-slate-400"
                      >
                        <FileText size={11} className="text-cyan-300" />
                        <span className="max-w-[160px] truncate">
                          {src.fileName || src.source || `Source ${srcIdx + 1}`}
                        </span>
                      </span>
                    ))}
                    {item.sources.length > 3 && (
                      <span className="text-xs text-slate-500">
                        +{item.sources.length - 3} more
                      </span>
                    )}
                  </div>

                  <button
                    onClick={() => openHistoryInChat(item)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/25 bg-cyan-400/10 px-3.5 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-400/20"
                  >
                    View answer in chat
                    <ChevronRight size={14} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen text-slate-100">
      {mobileMenu && (
        <button
          aria-label="Close navigation menu"
          onClick={() => setMobileMenu(false)}
          className="fixed inset-0 z-40 bg-black/65 backdrop-blur-sm md:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col border-r border-slate-800/90 bg-[#0B1324] px-4 py-5 transition-transform duration-200 ease-out md:translate-x-0 ${
          mobileMenu ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-7 flex items-center justify-between px-1">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/25 bg-gradient-to-br from-[#2563EB] to-[#22D3EE] shadow-sm">
              <GraduationCap size={22} className="text-white" />
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight text-slate-100">
                ASTU Companion
              </p>
              <p className="text-[11px] text-slate-400">Study Workspace</p>
            </div>
          </div>

          <button
            aria-label="Close menu"
            onClick={() => setMobileMenu(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white md:hidden"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto pr-1">
          <div>
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Workspace
            </p>
            <nav className="space-y-1">
              {navigation.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.name;
                const badgeCount =
                  item.name === "My Documents"
                    ? documents.length
                    : item.name === "Study History"
                      ? history.length
                      : null;

                return (
                  <button
                    key={item.name}
                    onClick={() => changeTab(item.name)}
                    className={`group relative flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium ${
                      active
                        ? "border border-cyan-400/25 bg-[#14223A] text-white"
                        : "border border-transparent text-slate-400 hover:bg-slate-800/50 hover:text-slate-100"
                    }`}
                  >
                    {active && (
                      <span className="absolute left-0 top-2 bottom-2 w-0.5 rounded-full bg-cyan-400" />
                    )}
                    <Icon
                      size={18}
                      className={
                        active
                          ? "text-cyan-300"
                          : "text-slate-500 group-hover:text-slate-300"
                      }
                    />
                    <span className="flex-1 truncate">{item.name}</span>
                    {badgeCount !== null && badgeCount > 0 && (
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${
                          active
                            ? "bg-cyan-400/15 text-cyan-300"
                            : "bg-slate-800 text-slate-400"
                        }`}
                      >
                        {badgeCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {isAdmin && (
            <div>
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Administration
              </p>
              <nav className="space-y-1">
                {[{ name: "User Management", icon: Users }].map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.name;

                  return (
                    <button
                      key={item.name}
                      onClick={() => changeTab(item.name)}
                      className={`group relative flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium ${
                        active
                          ? "border border-cyan-400/25 bg-[#14223A] text-white"
                          : "border border-transparent text-slate-400 hover:bg-slate-800/50 hover:text-slate-100"
                      }`}
                    >
                      {active && (
                        <span className="absolute left-0 top-2 bottom-2 w-0.5 rounded-full bg-cyan-400" />
                      )}
                      <Icon
                        size={18}
                        className={
                          active
                            ? "text-cyan-300"
                            : "text-slate-500 group-hover:text-slate-300"
                        }
                      />
                      <span className="flex-1 truncate">{item.name}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          )}
        </div>

        <div className="mt-4 border-t border-slate-800/90 pt-4">
          <div className="rounded-xl border border-slate-800 bg-[#101B30] p-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#22D3EE] text-sm font-bold text-white">
                {userInitial}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-100">
                  {session.user.name || "Student"}
                </p>
                <p className="truncate text-xs text-slate-400">
                  {session.user.email}
                </p>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-800/80 pt-2.5">
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                  isAdmin
                    ? "border-indigo-400/25 bg-indigo-400/10 text-indigo-300"
                    : "border-cyan-400/25 bg-cyan-400/10 text-cyan-300"
                }`}
              >
                {isAdmin ? <Shield size={11} /> : <GraduationCap size={11} />}
                {isAdmin ? "Admin" : "Student"}
              </span>

              <button
                onClick={async () => {
                  const result = await authClient.signOut();
                  if (result.error) {
                    console.error("Sign out failed:", result.error);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-red-500/10 hover:text-red-300"
              >
                <LogOut size={13} />
                Sign out
              </button>
            </div>
          </div>
        </div>
      </aside>

      <main className="min-h-screen min-w-0 md:ml-[272px]">
        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between gap-4 border-b border-slate-800/90 bg-[#080E1C]/85 px-4 backdrop-blur-md md:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              aria-label="Open navigation menu"
              onClick={() => setMobileMenu(true)}
              className="rounded-lg border border-slate-700/80 bg-[#101B30] p-2 text-slate-300 hover:border-slate-600 hover:text-white md:hidden"
            >
              <Menu size={18} />
            </button>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold text-slate-100 md:text-base">
                {activeTab}
              </h2>
              <p className="hidden truncate text-xs text-slate-400 sm:block">
                {TAB_DESCRIPTIONS[activeTab] ||
                  `ASTU Study Companion / ${activeTab}`}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            {activeTab !== "AI Study Chat" && (
              <button
                onClick={() => changeTab("AI Study Chat")}
                className="hidden items-center gap-1.5 rounded-lg border border-cyan-400/25 bg-cyan-400/10 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-400/20 sm:inline-flex"
              >
                <MessageSquare size={13} />
                Ask AI
              </button>
            )}

            <div className="flex items-center gap-2.5 rounded-full border border-slate-800 bg-[#101B30] py-1 pl-1.5 pr-3">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#14223A] text-xs font-bold text-cyan-300">
                {userInitial}
              </div>
              <div className="hidden text-left sm:block">
                <p className="max-w-[140px] truncate text-xs font-medium text-slate-200">
                  {session.user.name || "Student"}
                </p>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                  isAdmin
                    ? "bg-indigo-400/15 text-indigo-300"
                    : "bg-cyan-400/15 text-cyan-300"
                }`}
              >
                {isAdmin ? "Admin" : "Student"}
              </span>
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-[1440px] px-4 py-6 md:px-8 md:py-8">
          {activeTab === "Overview" && renderOverview()}
          {activeTab === "AI Study Chat" && renderChatPage()}
          {activeTab === "AI Agent Mode" && (
            <AgentWorkspace key={session.user.id} />
          )}
          {activeTab === "My Documents" && renderDocumentsPage()}
          {activeTab === "Study History" && renderHistoryPage()}
          {activeTab === "User Management" && isAdmin && renderUsersPage()}

          <footer className="mt-12 border-t border-slate-800/80 pt-6 text-center">
            <p className="text-xs text-slate-500">
              ASTU Study Companion · Grounded academic assistant powered by
              Gemini and Neon
            </p>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default function Home() {
  const { data: session, isPending } = authClient.useSession();

  if (isPending) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#080E1C] text-cyan-300">
        <Loader2 size={28} className="animate-spin" />
        <p className="text-xs font-medium text-slate-400">
          Loading study workspace...
        </p>
      </main>
    );
  }

  if (!session?.user) {
    return <AuthScreen />;
  }

  return <HomeContent key={session.user.id} session={session} />;
}
