import Link from "next/link";
import {
  GraduationCap,
  ArrowRight,
  MessageSquare,
  BrainCircuit,
  FileText,
  BookOpen,
  History,
  ShieldCheck,
} from "lucide-react";

const features = [
  {
    icon: MessageSquare,
    title: "AI Study Chat",
    description:
      "Ask questions and explore concepts using your uploaded lecture materials.",
  },
  {
    icon: BrainCircuit,
    title: "Academic Agent",
    description:
      "Get multi-step academic assistance, practice questions and personalized study plans.",
  },
  {
    icon: FileText,
    title: "Document Management",
    description:
      "Upload, organize, search and remove your lecture documents.",
  },
  {
    icon: BookOpen,
    title: "Exam Preparation",
    description:
      "Review difficult concepts and generate practice questions for your courses.",
  },
  {
    icon: History,
    title: "Study History",
    description:
      "Revisit previous explanations and continue your learning conversations.",
  },
  {
    icon: ShieldCheck,
    title: "Account-based Access",
    description:
      "Manage your study materials with authenticated, role-based access.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#080e1c] text-slate-100">
      <header className="border-b border-slate-800">
        <nav className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 lg:px-8">
          <Link href="/" className="flex items-center gap-3">
            <span className="rounded-xl bg-cyan-400/10 p-2.5 text-cyan-400">
              <GraduationCap size={26} />
            </span>

            <div>
              <p className="text-sm font-semibold sm:text-base">
                ASTU Companion
              </p>
              <p className="hidden text-xs text-slate-400 sm:block">
                AI-powered learning
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-5">
            <a
              href="#features"
              className="hidden text-sm text-slate-400 hover:text-white md:block"
            >
              Features
            </a>

            <Link
              href="/workspace"
              className="hidden text-sm text-slate-300 hover:text-white sm:block"
            >
              Sign in
            </Link>

            <Link
              href="/workspace"
              className="rounded-lg bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-300"
            >
              Get started
            </Link>
          </div>
        </nav>
      </header>

      <main>
        <section className="relative overflow-hidden px-6 py-24 text-center sm:py-32">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-0 h-96 w-full max-w-3xl -translate-x-1/2 rounded-full bg-cyan-500/10 blur-[120px]"
          />

          <div className="relative mx-auto max-w-4xl">
            <span className="inline-flex rounded-full border border-cyan-400/20 bg-cyan-400/5 px-4 py-2 text-xs font-medium tracking-wide text-cyan-300">
              YOUR AI ACADEMIC COMPANION
            </span>

            <h1 className="mt-8 text-4xl font-bold tracking-tight sm:text-6xl lg:text-7xl">
              Study smarter.
              <span className="mt-2 block text-cyan-400">
                Learn with confidence.
              </span>
            </h1>

            <p className="mx-auto mt-7 max-w-2xl text-base leading-relaxed text-slate-400 sm:text-lg">
              Transform your lecture materials into an interactive
              learning experience. Ask questions, understand difficult
              concepts, and prepare for your exams with AI-powered
              academic assistance.
            </p>

            <div className="mt-9 flex flex-wrap justify-center gap-4">
              <Link
                href="/workspace"
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-6 py-3.5 font-semibold text-slate-950 hover:bg-cyan-300"
              >
                Start learning
                <ArrowRight size={18} />
              </Link>

              <a
                href="#features"
                className="rounded-xl border border-slate-700 bg-slate-900 px-6 py-3.5 font-medium text-slate-200 hover:bg-slate-800"
              >
                Explore features
              </a>
            </div>

            <p className="mt-12 text-xs uppercase tracking-widest text-slate-500">
              Powered by
            </p>

            <div className="mt-4 flex flex-wrap justify-center gap-x-7 gap-y-3 text-sm font-medium text-slate-400">
              <span>Gemini</span>
              <span>LangChain</span>
              <span>LangGraph</span>
              <span>LlamaIndex</span>
              <span>Neon</span>
            </div>
          </div>
        </section>

        <section
          id="features"
          className="mx-auto max-w-7xl scroll-mt-8 px-6 pb-24 lg:px-8"
        >
          <div className="mb-12 text-center">
            <p className="text-sm font-medium text-cyan-400">
              YOUR STUDY WORKSPACE
            </p>

            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Everything you need to study
            </h2>

            <p className="mt-4 text-slate-400">
              Your lecture materials, academic assistant and study
              history in one place.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, description }) => (
              <article
                key={title}
                className="rounded-2xl border border-slate-800 bg-[#101b30] p-7 transition-colors hover:border-cyan-400/30"
              >
                <div className="inline-flex rounded-xl bg-cyan-400/10 p-3 text-cyan-400">
                  <Icon size={24} />
                </div>

                <h3 className="mt-5 text-lg font-semibold">
                  {title}
                </h3>

                <p className="mt-3 text-sm leading-relaxed text-slate-400">
                  {description}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section className="border-y border-slate-800 bg-[#101b30] px-6 py-16 text-center">
          <h2 className="text-3xl font-bold">
            Ready to start learning?
          </h2>

          <p className="mt-4 text-slate-400">
            Open your workspace and make your next study session count.
          </p>

          <Link
            href="/workspace"
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-6 py-3 font-semibold text-slate-950 hover:bg-cyan-300"
          >
            Open workspace
            <ArrowRight size={18} />
          </Link>
        </section>
      </main>

      <footer className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 py-8 text-center text-xs text-slate-500 sm:flex-row">
        <p>ASTU Study Companion · Built for students</p>
        <p>AI-generated answers may contain mistakes.</p>
      </footer>
    </div>
  );
}
