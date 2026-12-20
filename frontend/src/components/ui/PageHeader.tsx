"use client";

import type { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  subtitle: string;
  badge?: string;
  action?: ReactNode;
  delay?: number;
}

export function PageHeader({ title, subtitle, badge, action, delay = 0 }: PageHeaderProps) {
  return (
    <header
      className="animate-fade-in-up flex flex-wrap items-start justify-between gap-4"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div>
        {badge && (
          <span className="mb-2 inline-block rounded-full bg-indigo-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            {badge}
          </span>
        )}
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
          {title}
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          {subtitle}
        </p>
      </div>
      {action}
    </header>
  );
}
