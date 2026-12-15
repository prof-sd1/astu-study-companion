"use client";

import { useState } from "react";
import Link from "next/link";
import { GraduationCap, Mail, Lock, User, Loader2, ArrowRight, ArrowLeft, Eye, EyeOff, BrainCircuit, FileText, BookOpen } from "lucide-react";
import { authClient } from "@/lib/auth-client";

export default function AuthScreen() {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    if (loading) return;

    setLoading(true);
    setError("");
    setMessage("");

    try {
      if (mode === "register") {
        const result = await authClient.signUp.email({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
        });

        if (result.error) {
          throw new Error(result.error.message || "Registration failed.");
        }

        setMessage("Account created successfully. You can now sign in.");
        setMode("login");
        setPassword("");
      } else {
        const result = await authClient.signIn.email({
          email: email.trim().toLowerCase(),
          password,
        });

        if (result.error) {
          throw new Error(result.error.message || "Sign-in failed.");
        }
      }
    } catch (err) {
      setError(err.message || "Authentication failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const isLogin = mode === "login";

  const features = [
    {
      icon: FileText,
      title: "Learn from your lectures",
      description: "Explore your uploaded academic materials.",
    },
    {
      icon: BrainCircuit,
      title: "Intelligent academic agent",
      description: "Get multi-step assistance and study plans.",
    },
    {
      icon: BookOpen,
      title: "Prepare with confidence",
      description: "Practice questions and revisit past explanations.",
    },
  ];

  const inputClass =
    "w-full rounded-xl border border-slate-700 bg-[#080e1c] py-3.5 pl-11 pr-4 text-sm text-slate-100 transition focus:border-cyan-400";

  function switchMode() {
    if (loading) return;
    setMode(isLogin ? "register" : "login");
    setError("");
    setMessage("");
    setPassword("");
    setShowPassword(false);
  }

  return (
    <main className="grid min-h-screen bg-[#080e1c] text-slate-100 lg:grid-cols-2">
      <section className="relative hidden flex-col justify-between overflow-hidden border-r border-slate-800 bg-[#101b30] p-8 lg:flex xl:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-32 top-20 h-96 w-96 rounded-full bg-cyan-500/10 blur-[120px]"
        />

        <Link href="/" className="relative flex items-center gap-3 self-start">
          <span className="rounded-xl bg-cyan-400/10 p-3 text-cyan-400">
            <GraduationCap size={28} />
          </span>
          <div>
            <p className="font-semibold">ASTU Companion</p>
            <p className="text-xs text-slate-400">AI-powered learning</p>
          </div>
        </Link>

        <div className="relative my-8 max-w-lg">
          <p className="mb-5 text-xs font-semibold uppercase tracking-widest text-cyan-400">
            Your academic workspace
          </p>

          <h1 className="text-3xl font-bold leading-tight tracking-tight xl:text-4xl">
            Your next step.
            <span className="mt-2 block text-cyan-400">
              Your own pace.
            </span>
          </h1>

          <p className="mt-6 leading-relaxed text-slate-400">
            A smarter way to understand your lectures, explore difficult
            concepts and prepare for your exams.
          </p>

          <div className="mt-6 space-y-3">
            {features.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="flex items-center gap-4 rounded-xl border border-slate-700/60 bg-slate-900/50 p-3"
              >
                <div className="shrink-0 rounded-lg bg-cyan-400/10 p-3 text-cyan-400">
                  <Icon size={22} />
                </div>
                <div>
                  <p className="text-sm font-semibold">{title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    {description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-xs text-slate-500">
          ASTU Study Companion · Built for students
        </p>
      </section>

      <section className="flex min-h-screen flex-col px-6 py-8 sm:px-12 lg:px-16">
        <Link
          href="/"
          className="inline-flex items-center gap-2 self-start text-sm text-slate-400 hover:text-cyan-300"
        >
          <ArrowLeft size={16} />
          Back to home
        </Link>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-6">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="rounded-xl bg-cyan-400/10 p-3 text-cyan-400">
              <GraduationCap size={26} />
            </span>
            <span className="font-semibold">ASTU Companion</span>
          </div>

          <h2 className="text-3xl font-bold tracking-tight">
            {isLogin ? "Welcome back" : "Create your account"}
          </h2>

          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            {isLogin
              ? "Sign in to continue your learning journey."
              : "Start your AI-powered academic learning journey."}
          </p>

          <form
            onSubmit={handleSubmit}
            className="mt-6 space-y-4"
            aria-busy={loading}
          >
            <fieldset disabled={loading} className="space-y-5">
              {!isLogin && (
                <div>
                  <label htmlFor="auth-name" className="mb-2 block text-sm font-medium">
                    Full name
                  </label>
                  <div className="relative">
                    <User aria-hidden="true" size={18} className="absolute left-4 top-4 text-slate-500" />
                    <input
                      id="auth-name"
                      required
                      autoComplete="name"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      placeholder="Your full name"
                      className={inputClass}
                    />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="mb-2 block text-sm font-medium">
                  Email address
                </label>
                <div className="relative">
                  <Mail aria-hidden="true" size={18} className="absolute left-4 top-4 text-slate-500" />
                  <input
                    id="auth-email"
                    required
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="auth-password" className="mb-2 block text-sm font-medium">
                  Password
                </label>
                <div className="relative">
                  <Lock aria-hidden="true" size={18} className="absolute left-4 top-4 text-slate-500" />
                  <input
                    id="auth-password"
                    required
                    type={showPassword ? "text" : "password"}
                    minLength={8}
                    autoComplete={isLogin ? "current-password" : "new-password"}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder={isLogin ? "Enter your password" : "At least 8 characters"}
                    className={`${inputClass} !pr-12`}
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-3 rounded-md p-1 text-slate-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>

                {!isLogin && (
                  <p className="mt-2 text-xs text-slate-500">
                    Use at least 8 characters.
                  </p>
                )}
              </div>
            </fieldset>

            {error && (
              <div role="alert" className="rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-300">
                {error}
              </div>
            )}

            {message && (
              <div role="status" className="rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-4 text-sm text-emerald-300">
                {message}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 py-3.5 text-sm font-semibold text-slate-950 hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  {isLogin ? "Signing in..." : "Creating account..."}
                </>
              ) : (
                <>
                  {isLogin ? "Sign in" : "Create account"}
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-800 pt-4 text-center text-sm text-slate-400">
            {isLogin ? "New to ASTU Companion?" : "Already have an account?"}
            <button
              type="button"
              disabled={loading}
              onClick={switchMode}
              className="ml-2 font-semibold text-cyan-400 hover:text-cyan-300 disabled:opacity-60"
            >
              {isLogin ? "Create account" : "Sign in"}
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-slate-500">
          AI-powered academic learning
        </p>
      </section>
    </main>
  );
}
