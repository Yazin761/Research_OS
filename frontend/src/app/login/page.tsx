"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { Brain, MessageSquare, Network, Sparkles } from "lucide-react";
import { login } from "@/lib/api";
import { setToken, isAuthenticated } from "@/lib/auth";
import { AnimatedBackground } from "@/components/ui/AnimatedBackground";

const highlights = [
  { icon: Brain, text: "Semantic search across all your research" },
  { icon: MessageSquare, text: "GPT answers with numbered citations" },
  { icon: Network, text: "Interactive knowledge graph visualization" },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated()) router.replace("/dashboard");
  }, [router]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { access_token } = await login(email, password);
      setToken(access_token);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app-mesh-bg relative flex min-h-screen">
      <AnimatedBackground />

      <div className="relative z-10 hidden w-1/2 flex-col justify-center px-12 lg:flex">
        <div className="animate-slide-in-right max-w-md" style={{ animationDelay: "100ms" }}>
          <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-xl shadow-indigo-500/30">
            <Sparkles className="h-7 w-7" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
            Think with your entire library
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-slate-600 dark:text-slate-400">
            AI Personal Research OS ingests PDFs and articles, connects ideas automatically, and
            lets you chat with cited answers — not guesses.
          </p>
          <ul className="mt-8 space-y-4">
            {highlights.map(({ icon: Icon, text }, i) => (
              <li
                key={text}
                className="animate-fade-in-up flex items-center gap-3 text-slate-700 dark:text-slate-300"
                style={{ animationDelay: `${200 + i * 100}ms` }}
              >
                <span className="rounded-lg bg-indigo-500/15 p-2 text-indigo-600 dark:text-indigo-400">
                  <Icon className="h-5 w-5" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="relative z-10 flex flex-1 items-center justify-center px-4 py-12">
        <form
          onSubmit={handleSubmit}
          className="animate-scale-in glass-card w-full max-w-md space-y-6 p-8 sm:p-10"
          style={{ animationDelay: "50ms" }}
        >
          <div className="lg:hidden">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white">
              <Sparkles className="h-6 w-6" />
            </div>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
              Research OS
            </p>
            <h2 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">Sign in</h2>
            <p className="mt-1 text-sm text-slate-500">Access your private knowledge workspace</p>
          </div>

          <label className="block space-y-1.5 text-sm font-medium">
            <span>Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field"
              placeholder="you@university.edu"
            />
          </label>
          <label className="block space-y-1.5 text-sm font-medium">
            <span>Password</span>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field"
              placeholder="••••••••"
            />
          </label>

          {error && (
            <p className="animate-fade-in rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-600 dark:text-red-400">
              {error}
            </p>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "Signing in…" : "Sign in"}
          </button>

          <p className="text-center text-sm text-slate-500">
            No account?{" "}
            <Link
              href="/register"
              className="font-semibold text-indigo-600 transition-colors hover:text-indigo-500 dark:text-indigo-400"
            >
              Create one free
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
