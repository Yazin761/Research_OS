"use client";

import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  accent?: "indigo" | "cyan" | "violet" | "emerald";
  subtitle?: string;
  small?: boolean;
  delay?: number;
}

const accents = {
  indigo: "from-indigo-500/20 to-indigo-600/5 text-indigo-600 dark:text-indigo-400",
  cyan: "from-cyan-500/20 to-cyan-600/5 text-cyan-600 dark:text-cyan-400",
  violet: "from-violet-500/20 to-violet-600/5 text-violet-600 dark:text-violet-400",
  emerald: "from-emerald-500/20 to-emerald-600/5 text-emerald-600 dark:text-emerald-400",
};

export function StatCard({
  label,
  value,
  icon: Icon,
  accent = "indigo",
  subtitle,
  small,
  delay = 0,
}: StatCardProps) {
  return (
    <div
      className="animate-fade-in-up glass-card group p-5"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div
          className={`rounded-xl bg-gradient-to-br p-2.5 transition-transform duration-300 group-hover:scale-110 ${accents[accent]}`}
        >
          <Icon className="h-5 w-5" strokeWidth={2} />
        </div>
        <div className="h-1 w-12 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
          <div className="h-full w-full shimmer-line rounded-full" />
        </div>
      </div>
      <p className="mt-4 text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p
        className={`mt-1 font-bold text-slate-900 dark:text-white ${small ? "truncate text-lg" : "text-3xl tabular-nums"}`}
      >
        {value}
      </p>
      {subtitle && (
        <p className="mt-1 truncate text-xs text-slate-400 dark:text-slate-500">{subtitle}</p>
      )}
    </div>
  );
}
