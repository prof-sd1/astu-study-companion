"use client";

import { useEffect, useRef, useState } from "react";
import StudyMarkdown from "@/components/StudyMarkdown";
import GroupedSources from "@/components/GroupedSources";

import {
  Bot,
  Plus,
  Send,
  Loader2,
  MessageSquare,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  BookOpen,
  Clock,
  Brain,
  Search,
  PanelLeft,
  ChevronDown,
} from "lucide-react";

const TOOL_LABELS = {
  list_documents: "Discover lecture documents",
  search_lectures: "Retrieve lecture knowledge",
  get_study_history: "Review study history",
  create_study_plan: "Create study schedule",
};

const PROMPTS = [
  {
    icon: BookOpen,
    title: "Explain my lecture",
    question:
      "Find my available lecture materials and explain an important concept.",
  },
  {
    icon: Brain,
    title: "Prepare a quiz",
    question:
      "Retrieve my lecture materials and generate five practice questions.",
  },
  {
    icon: Clock,
    title: "Plan my study time",
    question:
      "Review my available lecture documents and create a 60-minute study plan.",
  },
];

async function requestJSON(url, options = {}) {
  const response = await fetch(url, {
    cache: "no-store",
    ...options,
  });

  const data = await response.json().catch(() => null);

  if (!response.ok || !data?.success) {
    throw new Error(
      data?.error || "Unable to complete the request."
    );
  }

  return data;
}

export default function AgentWorkspace() {
  const [conversations, setConversations] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingChat, setLoadingChat] = useState(false);
  const [error, setError] = useState("");
  const [conversationSearch, setConversationSearch] = useState("");
  const [showConversations, setShowConversations] = useState(false);

  const endRef = useRef(null);
  const busyRef = useRef(false);
  const mountedRef = useRef(false);
  const controllerRef = useRef(null);

  useEffect(() => {
    mountedRef.current = true;
    const controller = new AbortController();

    requestJSON("/api/agent/conversations", {
      signal: controller.signal,
    })
      .then((data) => {
        if (mountedRef.current && !controller.signal.aborted) {
          setConversations(data.conversations || []);
        }
      })
      .catch((err) => {
        if (mountedRef.current && !controller.signal.aborted) {
          setError(err.message);
        }
      });

    return () => {
      mountedRef.current = false;
      controller.abort();
      controllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    const container = endRef.current?.parentElement;

    if (container) {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages, loading]);

  async function refreshConversations(signal) {
    const data = await requestJSON(
      "/api/agent/conversations",
      { signal }
    );

    if (mountedRef.current && !signal?.aborted) {
      setConversations(data.conversations || []);
    }
  }

  function newChat() {
    if (busyRef.current) return;

    setConversationId(null);
    setMessages([]);
    setQuestion("");
    setError("");
    setShowConversations(false);
  }

  async function openConversation(id) {
    if (busyRef.current) return;

    busyRef.current = true;
    setLoadingChat(true);
    setError("");

    const controller = new AbortController();
    controllerRef.current = controller;

    try {
      const data = await requestJSON(
        `/api/agent/conversations/${id}`,
        { signal: controller.signal }
      );

      if (!mountedRef.current || controller.signal.aborted) {
        return;
      }

      setConversationId(id);
      setShowConversations(false);
      setMessages(data.messages || []);
      setQuestion("");
    } catch (err) {
      if (mountedRef.current && !controller.signal.aborted) {
        setError(err.message);
      }
    } finally {
      busyRef.current = false;

      if (mountedRef.current) {
        setLoadingChat(false);
      }
    }
  }

  async function removeConversation(id) {
    if (busyRef.current) return;

    if (!window.confirm("Delete this conversation?")) {
      return;
    }

    busyRef.current = true;
    setLoadingChat(true);
    setError("");

    const controller = new AbortController();
    controllerRef.current = controller;

    try {
      await requestJSON(
        `/api/agent/conversations/${id}`,
        {
          method: "DELETE",
          signal: controller.signal,
        }
      );

      if (!mountedRef.current || controller.signal.aborted) {
        return;
      }

      setConversations((current) =>
        current.filter((item) => item.id !== id)
      );

      if (conversationId === id) {
        setConversationId(null);
        setMessages([]);
        setQuestion("");
      }
    } catch (err) {
      if (mountedRef.current && !controller.signal.aborted) {
        setError(err.message);
      }
    } finally {
      busyRef.current = false;

      if (mountedRef.current) {
        setLoadingChat(false);
      }
    }
  }

  async function sendQuestion(value = question) {
    const text = value.trim();

    if (!text || busyRef.current || text.length > 2000) {
      return;
    }

    busyRef.current = true;
    setLoading(true);
    setError("");
    setQuestion("");

    const controller = new AbortController();
    controllerRef.current = controller;

    const pendingId = crypto.randomUUID();

    setMessages((current) => [
      ...current,
      {
        id: pendingId,
        role: "user",
        content: text,
      },
    ]);

    try {
      const data = await requestJSON("/api/agent", {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          question: text,
          ...(conversationId ? { conversationId } : {}),
        }),
      });

      if (!mountedRef.current || controller.signal.aborted) {
        return;
      }

      setConversationId(data.conversationId);

      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: data.answer,
          sources: data.sources || [],
          activity: data.activity || [],
        },
      ]);

      try {
        await refreshConversations(controller.signal);
      } catch {
        if (mountedRef.current && !controller.signal.aborted) {
          setError(
            "Answer saved, but conversation list could not refresh."
          );
        }
      }
    } catch (err) {
      if (mountedRef.current && !controller.signal.aborted) {
        setError(err.message);
        setQuestion(text);

        setMessages((current) =>
          current.filter((item) => item.id !== pendingId)
        );
      }
    } finally {
      busyRef.current = false;

      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }

  const busy = loading || loadingChat;

  const filteredConversations = conversations.filter((item) =>
    (item.title || "").toLowerCase().includes(
      conversationSearch.trim().toLowerCase()
    )
  );

  return (
    <section className="min-w-0 space-y-3">

      <div className="rounded-xl border border-slate-800 bg-[#101B30] p-3 sm:p-4">
        <div className="flex items-start gap-4">
          <div className="rounded-xl bg-cyan-400/10 p-3 text-cyan-300">
            <Bot size={22} />
          </div>

          <div className="min-w-0">
            <h1 className="text-lg font-bold text-white md:text-xl">
              AI Agent Mode
            </h1>

            <p className="mt-1 text-sm leading-relaxed text-slate-400">
              An academic assistant that selects tools,
              retrieves knowledge, and remembers your conversations.
            </p>

            <div className="mt-2 flex flex-wrap gap-2">
              {["LangChain", "LangGraph", "LlamaIndex"].map(
                (framework) => (
                  <span
                    key={framework}
                    className="rounded-md border border-slate-700 bg-[#0A1222] px-2.5 py-1 text-xs text-cyan-300"
                  >
                    {framework}
                  </span>
                )
              )}
            </div>
          </div>
        </div>
      </div>

      <button
        type="button"
        aria-expanded={showConversations}
        aria-controls="agent-conversations"
        onClick={() => setShowConversations((value) => !value)}
        className="flex w-full items-center gap-2 rounded-xl border border-slate-800 bg-[#101B30] p-3 text-sm text-slate-300 xl:hidden"
      >
        <PanelLeft size={17} className="text-cyan-300" />
        Conversations ({conversations.length})
        <ChevronDown size={16} className="ml-auto" />
      </button>

      <div className="grid min-w-0 items-start gap-3 xl:grid-cols-[220px_minmax(0,1fr)]">

        <aside
          id="agent-conversations"
          className={`${showConversations ? "block" : "hidden"} min-w-0 rounded-2xl border border-slate-800 bg-[#101B30] p-3 xl:block`}
        >

          <button
            type="button"
            onClick={newChat}
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 py-3 text-sm font-semibold text-slate-950 hover:bg-cyan-300 disabled:opacity-50"
          >
            <Plus size={17} />
            New conversation
          </button>

          <div className="mt-3 flex items-center gap-2 rounded-lg border border-slate-700 bg-[#0A1222] px-3 py-2">
            <Search size={15} className="shrink-0 text-slate-500" />
            <input
              aria-label="Search conversations"
              value={conversationSearch}
              onChange={(event) => setConversationSearch(event.target.value)}
              placeholder="Search chats..."
              className="w-full min-w-0 bg-transparent text-xs text-slate-200 outline-none"
            />
          </div>

          <h2 className="mb-2 mt-5 px-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Conversations
          </h2>

          <div className="max-h-56 space-y-1 overflow-y-auto xl:max-h-[600px]">

            {conversations.length === 0 && (
              <p className="p-3 text-xs text-slate-500">
                Your saved conversations will appear here.
              </p>
            )}

            {filteredConversations.length === 0 && conversations.length > 0 && (
              <p className="p-3 text-xs text-slate-500">
                No matching conversations.
              </p>
            )}

            {filteredConversations.map((conversation) => (
              <div
                key={conversation.id}
                className={`flex min-w-0 items-center gap-1 rounded-xl border ${
                  conversationId === conversation.id
                    ? "border-cyan-400/20 bg-cyan-400/10"
                    : "border-transparent hover:bg-slate-800/50"
                }`}
              >
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => openConversation(conversation.id)}
                  title={conversation.title}
                  className="flex min-w-0 flex-1 items-center gap-2 p-3 text-left text-xs text-slate-300 disabled:opacity-50"
                >
                  <MessageSquare
                    size={15}
                    className="shrink-0 text-slate-500"
                  />
                  <span className="truncate">
                    {conversation.title}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={busy}
                  aria-label={`Delete ${conversation.title}`}
                  onClick={() => removeConversation(conversation.id)}
                  className="mr-2 rounded-lg p-2 text-slate-500 hover:bg-red-500/10 hover:text-red-300 disabled:opacity-50"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </aside>

        <div className="workspace-agent-panel flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#101B30]">

          <div className="flex items-center gap-3 border-b border-slate-800 p-4">
            <Sparkles size={19} className="text-cyan-300" />

            <div>
              <h2 className="text-sm font-semibold text-white">
                Academic Agent
              </h2>
              <p className="text-xs text-slate-500">
                Tool-enabled academic workspace
              </p>
            </div>
          </div>

          <div className="workspace-chat-scroll flex-1 space-y-6 p-4 md:p-6">

            {loadingChat && (
              <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-400">
                <Loader2 size={18} className="animate-spin" />
                Loading conversation...
              </div>
            )}

            {!loadingChat && messages.length === 0 && (
              <div className="mx-auto max-w-xl py-4 sm:py-6 text-center">

                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-300">
                  <Bot size={26} />
                </div>

                <h2 className="text-xl font-semibold text-white">
                  What would you like to study?
                </h2>

                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  Ask a question, prepare for an exam,
                  or let your agent organize a study session.
                </p>

                <div className="mt-4 grid gap-2 sm:grid-cols-3">
                  {PROMPTS.map((prompt) => {
                    const Icon = prompt.icon;

                    return (
                      <button
                        type="button"
                        key={prompt.title}
                        disabled={busy}
                        onClick={() => sendQuestion(prompt.question)}
                        className="rounded-xl border border-slate-700 bg-[#0A1222] p-3 text-left hover:border-cyan-400/40 disabled:opacity-50"
                      >
                        <Icon
                          size={20}
                          className="mb-3 text-cyan-300"
                        />

                        <span className="text-sm font-medium text-slate-200">
                          {prompt.title}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {messages.map((message) => (
              <article key={message.id}>

                {message.role === "user" ? (
                  <div className="ml-auto max-w-[90%] whitespace-pre-wrap break-words rounded-2xl rounded-tr-sm border border-cyan-400/15 bg-cyan-400/10 p-4 text-sm leading-relaxed text-slate-100">
                    {message.content}
                  </div>
                ) : (
                  <div className="space-y-4">

                    <div className="flex items-center gap-2">
                      <Bot size={19} className="text-cyan-300" />
                      <span className="text-sm font-semibold text-white">
                        Academic Agent
                      </span>
                    </div>

                    {message.activity?.length > 0 && (
                      <details className="rounded-xl border border-slate-800 bg-[#0A1222] p-3">
                        <summary className="cursor-pointer text-xs font-semibold text-slate-300">
                          Tool activity · {message.activity.length} executions
                        </summary>

                        <div className="mt-3 space-y-2">
                          {message.activity.map((item, index) => (
                            <div
                              key={`${item.tool}-${index}`}
                              className="flex items-center gap-2 text-xs text-slate-400"
                            >
                              {item.status === "error" ? (
                                <AlertCircle size={15} className="text-red-400" />
                              ) : (
                                <CheckCircle2 size={15} className="text-emerald-400" />
                              )}

                              <span>
                                {TOOL_LABELS[item.tool] || item.tool}
                              </span>

                              <span className="ml-auto">
                                {item.status}
                              </span>
                            </div>
                          ))}
                        </div>
                      </details>
                    )}

                    <div className="study-markdown min-w-0 overflow-x-auto">
                      <StudyMarkdown>
                        {message.content}
                      </StudyMarkdown>
                    </div>

                    <GroupedSources sources={message.sources} />
                  </div>
                )}
              </article>
            ))}

            {loading && (
              <div
                role="status"
                className="flex items-center gap-3 rounded-xl border border-cyan-400/10 bg-[#0A1222] p-4 text-sm text-cyan-200"
              >
                <Loader2 size={20} className="shrink-0 animate-spin" />
                Agent is processing your request...
              </div>
            )}

            <div ref={endRef} />
          </div>

          {error && (
            <div
              role="alert"
              className="mx-4 mb-3 flex items-start gap-2 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-300"
            >
              <AlertCircle size={17} className="shrink-0" />
              {error}
            </div>
          )}

          <form
            onSubmit={(event) => {
              event.preventDefault();
              sendQuestion();
            }}
            className="shrink-0 border-t border-slate-800 p-3"
          >
            <div className="flex items-end gap-2 rounded-xl border border-slate-700 bg-[#0A1222] p-2 focus-within:border-cyan-400/50">

              <textarea
                aria-label="Ask your academic agent"
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                placeholder="Ask your academic agent..."
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter" &&
                    !event.shiftKey &&
                    !event.nativeEvent.isComposing
                  ) {
                    event.preventDefault();
                    if (!busy) sendQuestion();
                  }
                }}
                maxLength={2000}
                rows={1}
                disabled={busy}
                className="min-w-0 flex-1 resize-none bg-transparent p-2 text-sm text-slate-100 outline-none"
              />

              <button
                type="submit"
                disabled={busy || !question.trim()}
                aria-label="Send message"
                className="rounded-lg bg-cyan-400 p-3 text-slate-950 hover:bg-cyan-300 disabled:opacity-40"
              >
                {loading ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <Send size={18} />
                )}
              </button>
            </div>

            <div className="mt-2 flex justify-between gap-2 text-[11px] text-slate-500">
              <span>AI responses may contain mistakes.</span>
              <span>{question.length}/2000</span>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
