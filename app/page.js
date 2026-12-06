
"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import {
  BookOpen,
  MessageSquare,
  LayoutDashboard,
  FileText,
  Bell,
  Plus,
  Upload,
  Sparkles,
  ArrowUp,
  GraduationCap,
  Clock,
  Menu,
  X,
  Loader2,
  Bot,
  User,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

export default function Home() {
  const [activeTab, setActiveTab] = useState("Overview");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [sources, setSources] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [questionsAsked, setQuestionsAsked] = useState(0);
  const [mobileMenu, setMobileMenu] = useState(false);

  const [documents, setDocuments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadMessage, setUploadMessage] = useState("");

  const navigation = [
    { name: "Overview", icon: LayoutDashboard },
    { name: "AI Study Chat", icon: MessageSquare },
    { name: "My Documents", icon: FileText },
    { name: "Study History", icon: Clock },
  ];

  // Ask a question using the RAG API
  async function handleAskAI(e) {
    e.preventDefault();

    if (!question.trim() || loading) return;

    const currentQuestion = question.trim();

    setLoading(true);
    setError("");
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

      setAnswer(data.answer || "");
      setSources(data.sources || []);
      setQuestionsAsked((previous) => previous + 1);
      setActiveTab("AI Study Chat");
      setQuestion("");
    } catch (err) {
      setError(err.message || "Failed to connect to AI.");
    } finally {
      setLoading(false);
    }
  }

  // Upload a PDF document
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

      setDocuments((previous) => [
        ...previous,
        {
          documentId: data.document.documentId,
          fileName: data.document.fileName,
          pages: data.document.pages,
          chunks: data.document.chunks,
          fileSize: data.document.fileSize,
        },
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

  return (
    <div className="min-h-screen bg-[#090D18] text-white flex">

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#101625] border-r border-white/10 p-6 flex flex-col transform transition-transform md:translate-x-0 md:static ${
          mobileMenu ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between mb-12">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-2 rounded-xl">
              <GraduationCap size={25} />
            </div>

            <div>
              <h1 className="font-bold text-lg">ASTU Companion</h1>
              <p className="text-xs text-gray-400">
                AI Study Assistant
              </p>
            </div>
          </div>

          <button
            onClick={() => setMobileMenu(false)}
            className="md:hidden"
          >
            <X />
          </button>
        </div>

        <p className="text-xs text-gray-500 uppercase mb-4">
          Workspace
        </p>

        <nav className="space-y-2">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                onClick={() => {
                  setActiveTab(item.name);
                  setMobileMenu(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition ${
                  activeTab === item.name
                    ? "bg-blue-600 text-white"
                    : "text-gray-400 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon size={19} />
                {item.name}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto border border-white/10 rounded-xl p-4">
          <Sparkles className="text-blue-400 mb-2" />
          <h3 className="font-semibold text-sm">Study smarter</h3>
          <p className="text-xs text-gray-400 mt-2">
            Ask questions directly from your lecture materials.
          </p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0">

        {/* Header */}
        <header className="h-20 border-b border-white/10 flex items-center justify-between px-5 md:px-8">
          <div className="flex items-center gap-3">
            <button
              className="md:hidden"
              onClick={() => setMobileMenu(true)}
            >
              <Menu />
            </button>

            <h2 className="font-semibold">{activeTab}</h2>
          </div>

          <div className="flex items-center gap-4">
            <button className="text-gray-400 hover:text-white">
              <Bell size={20} />
            </button>

            <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center font-bold">
              S
            </div>
          </div>
        </header>

        {/* Dashboard */}
        <div className="p-5 md:p-8 max-w-7xl mx-auto">

          {/* Welcome */}
          <div className="mb-8">
            <p className="text-blue-400 text-sm font-medium">
              ASTU STUDY COMPANION
            </p>

            <h1 className="text-3xl md:text-4xl font-bold mt-3">
              Welcome back, Student 👋
            </h1>

            <p className="text-gray-400 mt-3">
              Your personal AI-powered university study assistant.
            </p>
          </div>

          {/* Statistics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
            {[
              {
                label: "Documents",
                value: documents.length,
                icon: FileText,
              },
              {
                label: "Questions Asked",
                value: questionsAsked,
                icon: MessageSquare,
              },
              {
                label: "Study Sessions",
                value: questionsAsked > 0 ? 1 : 0,
                icon: Clock,
              },
            ].map((stat) => {
              const Icon = stat.icon;

              return (
                <div
                  key={stat.label}
                  className="bg-[#101625] border border-white/10 rounded-2xl p-5"
                >
                  <div className="flex justify-between">
                    <p className="text-gray-400 text-sm">
                      {stat.label}
                    </p>
                    <Icon className="text-blue-400" size={20} />
                  </div>

                  <h2 className="text-3xl font-bold mt-4">
                    {stat.value}
                  </h2>
                </div>
              );
            })}
          </div>

          {/* AI Chat */}
          <div className="bg-[#101625] border border-white/10 rounded-2xl p-6 md:p-8 mb-8">

            <div className="flex items-center gap-3 mb-6">
              <div className="bg-blue-600/20 p-3 rounded-xl">
                <Sparkles className="text-blue-400" size={24} />
              </div>

              <div>
                <h2 className="font-bold text-xl">
                  Ask your AI Study Assistant
                </h2>

                <p className="text-sm text-gray-400">
                  Powered by Gemini and your lecture materials.
                </p>
              </div>
            </div>

            {/* Question Form */}
            <form
              onSubmit={handleAskAI}
              className="bg-[#090D18] border border-white/10 rounded-xl p-4"
            >
              <textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleAskAI(e);
                  }
                }}
                placeholder="Ask anything about your studies..."
                className="w-full bg-transparent outline-none resize-none min-h-24 text-sm"
                disabled={loading}
              />

              <div className="flex justify-between items-center mt-3 gap-3">
                <p className="text-xs text-gray-500">
                  Press Enter to ask · Shift + Enter for a new line
                </p>

                <button
                  type="submit"
                  disabled={!question.trim() || loading}
                  className="bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed px-4 py-2 rounded-lg flex items-center gap-2 text-sm transition"
                >
                  {loading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Thinking...
                    </>
                  ) : (
                    <>
                      Ask AI <ArrowUp size={16} />
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Loading */}
            {loading && (
              <div className="mt-6 flex items-center gap-3 text-blue-400">
                <Loader2 size={20} className="animate-spin" />
                <p className="text-sm">
                  Searching your lecture materials and preparing an answer...
                </p>
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="mt-6 p-4 rounded-xl border border-red-500/30 bg-red-500/10">
                <div className="flex items-center gap-2">
                  <AlertCircle size={18} className="text-red-400" />
                  <p className="text-red-400 text-sm font-medium">
                    Request failed
                  </p>
                </div>

                <p className="text-red-300 text-sm mt-2">
                  {error}
                </p>
              </div>
            )}

            {/* AI Answer */}
            {answer && (
              <div className="mt-6 border border-white/10 rounded-xl p-5 bg-[#090D18]">

                <div className="flex items-center gap-3 mb-5">
                  <div className="bg-blue-600/20 p-2 rounded-lg">
                    <Bot className="text-blue-400" size={20} />
                  </div>

                  <div>
                    <h3 className="font-semibold text-sm">
                      ASTU Companion
                    </h3>
                    <p className="text-xs text-gray-500">
                      Answer based on retrieved lecture materials
                    </p>
                  </div>
                </div>

                {/* Markdown Answer */}
                <div className="prose prose-invert prose-sm max-w-none text-gray-300 leading-7
                  prose-headings:text-white
                  prose-strong:text-white
                  prose-a:text-blue-400
                  prose-li:marker:text-blue-400
                  prose-code:text-blue-300
                  prose-pre:bg-[#151D2D]
                  prose-blockquote:border-blue-500
                ">
                  <ReactMarkdown>
                    {answer}
                  </ReactMarkdown>
                </div>

                {/* Sources */}
                {sources.length > 0 && (
                  <div className="mt-7 pt-5 border-t border-white/10">

                    <div className="flex items-center gap-2 mb-4">
                      <BookOpen size={18} className="text-blue-400" />

                      <h3 className="font-semibold text-sm">
                        Retrieved Sources ({sources.length})
                      </h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {sources.map((source, index) => (
                        <div
                          key={`${source.documentId}-${source.chunkIndex}-${index}`}
                          className="bg-[#101625] border border-white/10 rounded-lg p-3"
                        >
                          <div className="flex items-center gap-2 mb-2">
                            <FileText
                              size={16}
                              className="text-blue-400"
                            />

                            <span className="text-xs font-medium text-white">
                              {source.source}
                            </span>
                          </div>

                          <p className="text-sm text-gray-300 truncate">
                            {source.fileName}
                          </p>

                          <p className="text-xs text-gray-500 mt-2">
                            Chunk {source.chunkIndex ?? "Unknown"}
                          </p>
                        </div>
                      ))}
                    </div>

                    <p className="text-xs text-gray-500 mt-3">
                      Sources represent retrieved text chunks, not verified PDF page numbers.
                    </p>
                  </div>
                )}

              </div>
            )}
          </div>

          {/* Documents and Getting Started */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

            {/* My Documents */}
            <div className="bg-[#101625] border border-white/10 rounded-2xl p-6">

              <div className="flex justify-between items-center mb-5">
                <h2 className="font-bold text-lg">My Documents</h2>
                <FileText className="text-blue-400" />
              </div>

              {/* Upload Status */}
              {uploadMessage && (
                <div className="mb-4 p-3 rounded-lg bg-green-500/10 border border-green-500/20 flex gap-2">
                  <CheckCircle2
                    size={18}
                    className="text-green-400 shrink-0"
                  />
                  <p className="text-green-400 text-xs">
                    {uploadMessage}
                  </p>
                </div>
              )}

              {uploadError && (
                <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                  <p className="text-red-400 text-xs">
                    {uploadError}
                  </p>
                </div>
              )}

              {/* Upload Area */}
              <div className="border border-dashed border-white/20 rounded-xl p-6 text-center">

                <Upload
                  className="mx-auto text-gray-400 mb-3"
                  size={30}
                />

                <p className="text-sm text-gray-300">
                  Upload your lecture PDF files.
                </p>

                <p className="text-xs text-gray-500 mt-2">
                  PDF only · Maximum 4 MB on the default Vercel configuration
                </p>

                <label className="mt-5 bg-blue-600 hover:bg-blue-500 px-4 py-2 rounded-lg text-sm inline-flex items-center gap-2 cursor-pointer transition">
                  {uploading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Plus size={16} />
                      Upload Document
                    </>
                  )}

                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    className="hidden"
                    onChange={handleUpload}
                    disabled={uploading}
                  />
                </label>
              </div>

              {/* Document List */}
              {documents.length > 0 && (
                <div className="mt-5 space-y-3">

                  <h3 className="text-sm font-semibold text-gray-300">
                    Uploaded Documents
                  </h3>

                  {documents.map((document) => (
                    <div
                      key={document.documentId}
                      className="flex items-center gap-3 bg-[#090D18] border border-white/10 rounded-lg p-3"
                    >
                      <FileText
                        size={20}
                        className="text-blue-400 shrink-0"
                      />

                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-white truncate">
                          {document.fileName}
                        </p>

                        <p className="text-xs text-gray-500 mt-1">
                          {document.pages} pages · {document.chunks} chunks
                        </p>
                      </div>

                      <CheckCircle2
                        size={17}
                        className="text-green-400 shrink-0"
                      />
                    </div>
                  ))}
                </div>
              )}

            </div>

            {/* Getting Started */}
            <div className="bg-[#101625] border border-white/10 rounded-2xl p-6">

              <div className="flex justify-between items-center mb-5">
                <h2 className="font-bold text-lg">Getting Started</h2>
                <BookOpen className="text-blue-400" />
              </div>

              {[
                "Upload your university lecture notes",
                "Ask questions about your documents",
                "Review AI-generated explanations",
                "Explore source references",
              ].map((item, index) => (
                <div
                  key={item}
                  className="flex items-center gap-3 py-3 border-b border-white/5 last:border-0"
                >
                  <div className="w-7 h-7 rounded-full bg-blue-600/20 text-blue-400 flex items-center justify-center text-xs">
                    {index + 1}
                  </div>

                  <p className="text-sm text-gray-300">
                    {item}
                  </p>
                </div>
              ))}
            </div>

          </div>
        </div>
      </main>
    </div>
  );
}
