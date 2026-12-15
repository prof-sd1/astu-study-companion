"use client";

import { useEffect, useState } from "react";
import StudyMarkdown from "@/components/StudyMarkdown";
import { authClient } from "@/lib/auth-client";
import AuthScreen from "@/components/AuthScreen";
import AgentWorkspace from "@/components/AgentWorkspace";
import DashboardOverview from "@/components/DashboardOverview";
import StudySources from "@/components/StudySources";
import StudyHistory from "@/components/StudyHistory";
import DocumentUpload from "@/components/DocumentUpload";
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
  const [documentSort, setDocumentSort] = useState("newest");
  const [deletingDocument, setDeletingDocument] = useState(null);

  const [managedUsers, setManagedUsers] = useState([]);
  const [userStatistics, setUserStatistics] = useState(null);
  const [userPagination, setUserPagination] = useState({
    page: 1,
    pageSize: 10,
    total: 0,
    totalPages: 1,
  });
  const [userRefreshVersion, setUserRefreshVersion] = useState(0);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState("");
  const [usersMessage, setUsersMessage] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState("all");
  const [userStatusFilter, setUserStatusFilter] = useState("all");
  const [userPage, setUserPage] = useState(1);

  const [userActionLoading, setUserActionLoading] = useState("");

  useEffect(() => {
    if (!session?.user?.id) return;

    let isCurrent = true;
    const controller = new AbortController();

    async function loadDocuments() {
      try {
        const response = await fetch("/api/documents", {
          signal: controller.signal,
        });

        if (!isCurrent || response.status === 401) return;
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.error || "Could not load documents.");
        }

        if (isCurrent) {
          setDocuments(data.documents || []);
        }
      } catch (err) {
        if (!isCurrent || err.name === "AbortError") return;
        console.error("Failed to load documents:", err);
      }
    }

    loadDocuments();

    async function loadHistory() {
      try {
        const response = await fetch("/api/history", {
          signal: controller.signal,
        });

        if (!isCurrent || response.status === 401) return;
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
        if (!isCurrent || err.name === "AbortError") return;
        console.error("Failed to load study history:", err);
      }
    }

    loadHistory();

    return () => {
      isCurrent = false;
      controller.abort();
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
    const controller = new AbortController();

    async function loadManagedUsers() {
      setUsersLoading(true);
      setUsersError("");

      try {
        const params = new URLSearchParams({
          search: userSearch.trim(),
          role: userRoleFilter,
          status: userStatusFilter,
          page: String(userPage),
        });

        const response = await fetch(
          `/api/admin/users?${params.toString()}`,
          {
            signal: controller.signal,
            cache: "no-store",
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Could not load user accounts."
          );
        }

        if (isCurrent) {
          setManagedUsers(data.users || []);
          setUserStatistics(data.statistics);
          setUserPagination(data.pagination);
        }
      } catch (error) {
        if (isCurrent && error.name !== "AbortError") {
          setManagedUsers([]);
          setUserStatistics(null);
          setUserPagination({
            page: 1,
            pageSize: 10,
            total: 0,
            totalPages: 1,
          });
          setUsersError(
            error.message || "Could not load user accounts."
          );
        }
      } finally {
        if (isCurrent) {
          setUsersLoading(false);
        }
      }
    }

    const timer = setTimeout(loadManagedUsers, 300);

    return () => {
      isCurrent = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    activeTab,
    session?.user?.id,
    session?.user?.role,
    userSearch,
    userRoleFilter,
    userStatusFilter,
    userPage,
    userRefreshVersion,
  ]);

  async function handleUserAction(action, user) {
    if (
      !user?.id ||
      user.id === session.user.id ||
      userActionLoading
    ) return;

    const actionLabel =
      action === "ban"
        ? "deactivate"
        : action === "unban"
          ? "reactivate"
          : user.role === "admin"
            ? "remove administrator privileges"
            : "grant administrator privileges";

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

      setUserRefreshVersion((version) => version + 1);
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
    const input = e.target;
    const file = input.files?.[0];

    input.value = "";

    if (file) await uploadLectureFile(file);
  }

  async function uploadLectureFile(file) {
    if (!file || uploading || deletingDocument) return;

    setUploadError("");
    setUploadMessage("");

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setUploadError("Please select a PDF document.");
      return;
    }

    if (file.size === 0) {
      setUploadError("The selected PDF is empty.");
      return;
    }

    if (file.size > 4 * 1024 * 1024) {
      setUploadError("PDF exceeds the maximum file size of 4 MB.");
      return;
    }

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
        ownerName: session.user.name,
        ownerEmail: session.user.email,
        uploadedAt: new Date().toISOString(),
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
        className="min-w-0 rounded-xl border border-slate-700 bg-[#080e1c] p-3 transition focus-within:border-cyan-400/50"
      >
        <label htmlFor="study-question-input" className="sr-only">
          Ask about your lecture materials
        </label>

        <textarea
          id="study-question-input"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (
              e.key === "Enter" &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing
            ) {
              e.preventDefault();
              handleAskAI(e);
            }
          }}
          placeholder="Ask anything about your lectures..."
          rows={1}
          maxLength={2000}
          disabled={loading}
          className="w-full resize-none bg-transparent px-1 py-1 text-sm leading-relaxed text-slate-100 outline-none placeholder:text-slate-500"
        />

        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 text-xs text-slate-500">
            <span className="hidden sm:inline">
              Shift + Enter for new line
            </span>
            <span className="sm:ml-3">
              {question.length}/2000
            </span>
          </div>

          <button
            type="submit"
            disabled={!question.trim() || loading}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {loading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Thinking
              </>
            ) : (
              <>
                Send
                <Send size={15} />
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
        <div className="min-w-0 space-y-5">
          {activeQuestion && (
            <div className="flex justify-end">
              <div className="max-w-[90%] break-words rounded-2xl rounded-tr-sm border border-cyan-400/15 bg-cyan-400/10 px-4 py-3 text-sm leading-relaxed text-slate-100">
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
      <div className="min-w-0 space-y-5">
        {activeQuestion && (
          <div className="flex justify-end">
            <div className="max-w-[90%] break-words rounded-2xl rounded-tr-sm border border-cyan-400/15 bg-cyan-400/10 px-5 py-3.5 shadow-sm">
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

        <section className="min-w-0 overflow-hidden rounded-xl border border-slate-800 bg-[#0b1324]">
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
                  Academic explanation
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-300">
              <CheckCircle2 size={13} />
              Answer ready
            </span>
          </div>

          <div className="min-w-0 break-words p-4 sm:p-6">
            <div className="study-markdown">
              <StudyMarkdown>{answer}</StudyMarkdown>
            </div>

            <StudySources sources={sources} />
          </div>
        </section>
      </div>
    );
  }

  function renderUploadMessages() {
    return (
      <>
        {uploadMessage && (
          <div role="status" className="mb-4 flex items-start gap-2.5 rounded-xl border border-emerald-400/25 bg-emerald-400/10 px-4 py-3">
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
          <div role="alert" className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-400/25 bg-red-400/10 px-4 py-3">
            <AlertCircle size={17} className="mt-0.5 shrink-0 text-red-400" />
            <p className="text-xs leading-5 text-red-200">{uploadError}</p>
          </div>
        )}
      </>
    );
  }

  function renderUploadArea() {
    return (
      <DocumentUpload
        uploading={uploading}
        deleting={Boolean(deletingDocument)}
        onUpload={uploadLectureFile}
        onFileSelect={handleUpload}
      />
    );
  }

  function renderDocumentList() {
    const query = documentSearch.trim().toLowerCase();

    const filteredDocuments = documents
      .filter((document) => {
        const fields = [
          document.fileName,
          ...(isAdmin
            ? [document.ownerName, document.ownerEmail]
            : []),
        ];

        return fields.some((field) =>
          String(field || "").toLowerCase().includes(query)
        );
      })
      .sort((a, b) => {
        const dateA = Date.parse(a.uploadedAt || "") || 0;
        const dateB = Date.parse(b.uploadedAt || "") || 0;

        switch (documentSort) {
          case "oldest":
            return dateA - dateB;
          case "name":
            return String(a.fileName || "").localeCompare(
              String(b.fileName || "")
            );
          case "pages":
            return Number(b.pages || 0) - Number(a.pages || 0);
          default:
            return dateB - dateA;
        }
      });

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
      <div className="grid min-w-0 gap-3 lg:grid-cols-2">
        {filteredDocuments.map((document) => {
          const uploadedDate = formatDocumentDate(document.uploadedAt);
          const chunkCount = document.chunks ?? document.storedChunks ?? "—";

          return (
            <div
              key={`${document.ownerId || session.user.id}:${document.documentId}`}
              className="group flex min-w-0 flex-col justify-between gap-4 rounded-xl border border-slate-800 bg-[#0A1222] p-4 transition-colors hover:border-cyan-400/30"
            >
              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-blue-500/20 bg-blue-500/10">
                  <FileText size={20} className="text-cyan-300" />
                </div>
                <div className="min-w-0 flex-1">
                  <p
                    className="break-all text-sm font-semibold leading-relaxed text-slate-100"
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

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-3">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                  <CheckCircle2 size={12} />
                  Indexed
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => changeTab("AI Study Chat")}
                    className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-cyan-200"
                  >
                    Open Study Chat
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
      <DashboardOverview
        firstName={firstName}
        documents={documents}
        history={history}
        isAdmin={isAdmin}
        userId={session.user.id}
        onNavigate={changeTab}
        onOpenHistory={openHistoryInChat}
      />
    );
  }

  function renderChatPage() {
    const isEmpty = !answer && !loading && !error;

    return (
      <div className="mx-auto w-full min-w-0 max-w-5xl space-y-4">

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              AI Study Chat
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Understand your lectures with AI assistance.
            </p>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => {
              setQuestion("");
              setActiveQuestion("");
              setAnswer("");
              setSources([]);
              setError("");
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 hover:border-cyan-400/40 hover:text-cyan-300 disabled:opacity-40"
          >
            <MessageSquare size={15} />
            New question
          </button>
        </div>

        <section className="workspace-chat-panel flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#101b30]">

          <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-4 py-3 sm:px-5">
            <div className="flex min-w-0 items-center gap-3">
              <span className="rounded-lg bg-cyan-400/10 p-2.5 text-cyan-400">
                <Bot size={19} />
              </span>
              <div>
                <h2 className="text-sm font-semibold">
                  Academic assistant
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Lecture-based question answering
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => changeTab("My Documents")}
              className="flex items-center gap-2 rounded-lg bg-slate-800/60 px-3 py-2 text-xs text-slate-300 hover:text-cyan-300"
            >
              <Layers size={14} className="text-cyan-400" />
              {documents.length} indexed documents
            </button>
          </header>

          <div
            key={activeQuestion || "empty-study-chat"}
            role="region"
            aria-label="Study answer"
            aria-busy={loading}
            tabIndex={0}
            className="workspace-chat-scroll flex-1 p-4 sm:p-6"
          >
            {isEmpty ? (
              <div className="flex min-h-full flex-col items-center justify-start py-4">
                <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/10 p-3 text-cyan-400">
                  <Sparkles size={24} />
                </div>

                <h2 className="mt-3 text-center text-lg font-bold">
                  What would you like to learn?
                </h2>

                <p className="mt-2 max-w-md text-center text-sm leading-relaxed text-slate-400">
                  Explore difficult concepts, review your lectures,
                  and prepare for your exams.
                </p>

                <div className="mt-4 grid w-full max-w-xl grid-cols-1 gap-2 sm:grid-cols-2">
                  {QUICK_PROMPTS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => setQuestion(suggestion)}
                      className="min-w-0 rounded-xl border border-slate-700 bg-[#0b1324] p-3 text-left text-sm text-slate-300 transition hover:border-cyan-400/40 hover:text-cyan-300"
                    >
                      <MessageSquare
                        size={16}
                        className="mb-1.5 text-cyan-400"
                      />
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              renderAnswer()
            )}
          </div>

          <footer className="shrink-0 border-t border-slate-800 bg-[#0b1324] p-2 sm:p-3">
            {renderQuestionForm()}

            <p className="mt-2 text-center text-[11px] text-slate-500">
              AI-generated answers may contain mistakes.
              Verify important information using your lectures.
            </p>
          </footer>
        </section>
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

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {[
            {
              label: "Documents",
              value: documents.length,
              icon: FileText,
              description: "Indexed lecture PDFs",
            },
            {
              label: "Indexed pages",
              value: totalPages,
              icon: BookOpen,
              description: "Available lecture pages",
            },
            {
              label: "Lecture chunks",
              value: documents.reduce(
                (sum, item) =>
                  sum + Number(item.chunks ?? item.storedChunks ?? 0),
                0
              ),
              icon: BookOpen,
              description: "Searchable text segments",
            },
          ].map(({ label, value, icon: Icon, description }, index) => (
            <div
              key={label}
              className={`min-w-0 rounded-xl border border-slate-800 bg-[#101B30] p-4 sm:p-5 ${
                index === 2 ? "col-span-2 sm:col-span-1" : ""
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-400 sm:text-sm">
                  {label}
                </span>
                <Icon size={17} className="shrink-0 text-cyan-400" />
              </div>

              <p className="mt-3 text-3xl font-bold tabular-nums text-slate-100">
                {value}
              </p>

              <p className="mt-2 text-xs text-slate-500">
                {description}
              </p>
            </div>
          ))}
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
                Your searchable academic knowledge base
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
                aria-label="Search documents"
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
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-400">
              {documents.length} indexed documents in library
            </span>

            <select
              aria-label="Sort documents"
              value={documentSort}
              onChange={(event) => setDocumentSort(event.target.value)}
              className="rounded-lg border border-slate-700 bg-[#0A1222] px-3 py-2 text-xs text-slate-300 outline-none focus:border-cyan-400/50"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="name">Name A–Z</option>
              <option value="pages">Most pages</option>
            </select>
          </div>

          {renderDocumentList()}
        </div>
      </div>
    );
  }

  function renderUsersPage() {
    const visibleUsers = managedUsers;
    const pageSize = userPagination.pageSize;
    const totalPages = userPagination.totalPages;
    const currentPage = userPagination.page;
    const totalMatches = userPagination.total;

    const activeCount = userStatistics?.active ?? "—";
    const adminCount = userStatistics?.administrators ?? "—";
    const bannedCount = userStatistics?.banned ?? "—";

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
            {userStatistics?.total ?? "—"} registered accounts
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
          {[
            { label: "Total accounts", value: userStatistics?.total ?? "—" },
            {
              label: "Students",
              value: userStatistics?.students ?? "—"
            },
            { label: "Active", value: activeCount },
            { label: "Administrators", value: adminCount },
            { label: "Deactivated", value: bannedCount },
          ].map((metric) => (
            <div
              key={metric.label}
              className="rounded-xl border border-slate-800 bg-[#101B30] px-4 py-3.5 last:col-span-2 sm:last:col-span-1"
            >
              <p className="text-xs text-slate-400">{metric.label}</p>
              <p className="mt-1.5 text-2xl font-bold text-slate-100">
                {metric.value}
              </p>
            </div>
          ))}
        </div>

        {usersMessage && (
          <div role="status" className="flex items-start gap-2.5 rounded-xl border border-emerald-400/25 bg-emerald-400/10 p-4 text-sm text-emerald-200">
            <CheckCircle2
              size={18}
              className="mt-0.5 shrink-0 text-emerald-400"
            />
            <span>{usersMessage}</span>
          </div>
        )}

        {usersError && (
          <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-red-400/25 bg-red-400/10 p-4 text-sm text-red-200">
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-400" />
            <span>{usersError}</span>
          </div>
        )}

        <div className="rounded-2xl border border-slate-800 bg-[#101B30] p-5 md:p-6">
          <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                User directory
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
                onChange={(event) => {
                  setUserSearch(event.target.value);
                  setUserPage(1);
                }}
                aria-label="Search user accounts"
                placeholder="Search name or email..."
                className="w-full rounded-xl border border-slate-700/70 bg-[#0A1222] py-2 pl-9 pr-8 text-sm text-slate-100 outline-none transition-colors focus:border-cyan-400/50"
              />
              {userSearch && (
                <button
                  type="button"
                  aria-label="Clear user search"
                  onClick={() => {
                    setUserSearch("");
                    setUserPage(1);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-500 hover:text-slate-200"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>

          <div className="mb-5 flex flex-wrap items-end gap-3 border-b border-slate-800 pb-4">
            <label className="min-w-0 w-full space-y-1.5 sm:w-auto">
              <span className="block text-xs font-medium text-slate-400">
                Role
              </span>

              <select
                value={userRoleFilter}
                onChange={(event) => {
                  setUserRoleFilter(event.target.value);
                  setUserPage(1);
                }}
                className="w-full rounded-lg border border-slate-700 bg-[#0A1222] px-3 py-2 text-sm text-slate-200 sm:w-40"
              >
                <option value="all">All roles</option>
                <option value="student">Students</option>
                <option value="admin">Administrators</option>
              </select>
            </label>

            <label className="min-w-0 w-full space-y-1.5 sm:w-auto">
              <span className="block text-xs font-medium text-slate-400">
                Account status
              </span>

              <select
                value={userStatusFilter}
                onChange={(event) => {
                  setUserStatusFilter(event.target.value);
                  setUserPage(1);
                }}
                className="w-full rounded-lg border border-slate-700 bg-[#0A1222] px-3 py-2 text-sm text-slate-200 sm:w-40"
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="banned">Deactivated</option>
              </select>
            </label>

            <button
              type="button"
              onClick={() => {
                setUserSearch("");
                setUserRoleFilter("all");
                setUserStatusFilter("all");
                setUserPage(1);
              }}
              className="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-400 transition-colors hover:border-cyan-400/40 hover:text-cyan-300"
            >
              Reset filters
            </button>

            <button
              type="button"
              disabled={usersLoading || Boolean(userActionLoading)}
              onClick={() =>
                setUserRefreshVersion((version) => version + 1)
              }
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-cyan-400/25 bg-cyan-400/10 px-3 py-2 text-sm font-medium text-cyan-200 transition-colors hover:bg-cyan-400/20 disabled:opacity-50"
            >
              {usersLoading && (
                <Loader2 size={14} className="animate-spin" />
              )}
              Refresh
            </button>

            <p className="w-full text-xs text-slate-500 sm:ml-auto sm:w-auto">
              {totalMatches} matching accounts
            </p>
          </div>

          {usersLoading ? (
            <div className="flex items-center justify-center gap-3 py-14 text-sm text-slate-400">
              <Loader2 size={20} className="animate-spin text-cyan-300" />
              Loading user accounts...
            </div>
          ) : visibleUsers.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-[#0A1222] py-14 text-center">
              <Users size={30} className="mx-auto text-slate-600" />
              <h3 className="mt-3.5 text-sm font-semibold text-slate-100">
                No users found
              </h3>
              <p className="mt-1.5 text-xs text-slate-500 sm:text-sm">
                Try another search or change your filters.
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
                    {visibleUsers.map((user) => {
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
                                  disabled={usersLoading || Boolean(userActionLoading)}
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
                                    disabled={usersLoading || Boolean(userActionLoading)}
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
                                    disabled={usersLoading || Boolean(userActionLoading)}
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
                {visibleUsers.map((user) => {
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
                            disabled={usersLoading || Boolean(userActionLoading)}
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
                              disabled={usersLoading || Boolean(userActionLoading)}
                              onClick={() => handleUserAction("unban", user)}
                              className="rounded-lg border border-emerald-400/25 bg-emerald-400/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-400/20 disabled:opacity-50"
                            >
                              Reactivate account
                            </button>
                          ) : (
                            <button
                              disabled={usersLoading || Boolean(userActionLoading)}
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
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
                <p className="text-xs text-slate-400">
                  Showing {(currentPage - 1) * pageSize + 1}
                  {"–"}
                  {Math.min(
                    currentPage * pageSize,
                    totalMatches
                  )}
                  {" of "}
                  {totalMatches}
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={usersLoading || Boolean(userActionLoading) || currentPage === 1}
                    onClick={() =>
                      setUserPage(currentPage - 1)
                    }
                    className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 hover:border-cyan-400/40 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Previous
                  </button>

                  <span
                    aria-live="polite"
                    className="px-2 text-xs text-slate-400"
                  >
                    {currentPage} / {totalPages}
                  </span>

                  <button
                    type="button"
                    disabled={usersLoading || Boolean(userActionLoading) || currentPage >= totalPages}
                    onClick={() =>
                      setUserPage(currentPage + 1)
                    }
                    className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 hover:border-cyan-400/40 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  function renderHistoryPage() {
    return (
      <StudyHistory
        history={history}
        onNavigate={changeTab}
        onOpenHistory={openHistoryInChat}
        onDelete={(id) => {
          setHistory((previous) =>
            id
              ? previous.filter((item) => item.id !== id)
              : []
          );
        }}
      />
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
        className={`fixed inset-y-0 left-0 z-50 flex w-[248px] max-w-[85vw] flex-col border-r border-slate-800/90 bg-[#0b1324] px-3 py-4 transition-transform duration-200 ease-out md:translate-x-0 ${
          mobileMenu ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-7 flex items-center justify-between px-1">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/25 bg-cyan-400/10">
              <GraduationCap size={22} className="text-cyan-400" />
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

      <main className="workspace-main min-h-screen min-w-0 md:ml-[248px]">
        <header className="workspace-header sticky top-0 z-30 flex h-[56px] sm:h-[64px] items-center justify-between gap-4 border-b border-slate-800/90 bg-[#080e1c]/95 px-4 backdrop-blur-md md:px-8">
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

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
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

        <div className="mx-auto w-full min-w-0 max-w-[1600px] px-4 py-6 md:px-6 lg:px-8">
          {activeTab === "Overview" && renderOverview()}
          {activeTab === "AI Study Chat" && renderChatPage()}
          {activeTab === "AI Agent Mode" && (
            <AgentWorkspace key={session.user.id} />
          )}
          {activeTab === "My Documents" && renderDocumentsPage()}
          {activeTab === "Study History" && renderHistoryPage()}
          {activeTab === "User Management" && isAdmin && renderUsersPage()}

          <footer className="mt-8 border-t border-slate-800/80 py-4 text-center">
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
