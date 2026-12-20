"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { CheckCircle2, Sparkles } from "lucide-react";
import { login, register } from "@/lib/api";
import { setToken } from "@/lib/auth";
import { AnimatedBackground } from "@/components/ui/AnimatedBackground";

const perks = [
  "Private document library per account",
  "Background AI agents with live feed",
  "Shareable read-only knowledge graph links",
];

export default function RegisterPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await register(email, password);
      const { access_token } = await login(email, password);
      setToken(access_token);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app-mesh-bg relative flex min-h-screen">
      <AnimatedBackground />

      <div className="relative z-10 hidden w-1/2 flex-col justify-center px-12 lg:flex">
        <div className="animate-slide-in-right max-w-md" style={{ animationDelay: "100ms" }}>
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
            Start building your second brain
          </h1>
          <p className="mt-4 text-lg text-slate-600 dark:text-slate-400">
            One account. All your research. Connected, searchable, and always cited.
          </p>
          <ul className="mt-8 space-y-3">
            {perks.map((text, i) => (
              <li
                key={text}
                className="animate-fade-in-up flex items-center gap-3 text-slate-700 dark:text-slate-300"
                style={{ animationDelay: `${200 + i * 80}ms` }}
              >
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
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
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white lg:hidden">
            <Sparkles className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">Research OS</p>
            <h2 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">Create account</h2>
          </div>
          <label className="block space-y-1.5 text-sm font-medium">
            <span>Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field"
            />
          </label>
          <label className="block space-y-1.5 text-sm font-medium">
            <span>Password (min 8 characters)</span>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field"
            />
          </label>
          {error && (
            <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-600">{error}</p>
          )}
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "Creating account…" : "Get started"}
          </button>
          <p className="text-center text-sm text-slate-500">
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-indigo-600 hover:text-indigo-500">
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
