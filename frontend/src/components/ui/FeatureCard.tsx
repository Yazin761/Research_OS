"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowRight } from "lucide-react";

interface FeatureCardProps {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  delay?: number;
}

export function FeatureCard({ title, description, href, icon: Icon, delay = 0 }: FeatureCardProps) {
  return (
    <Link
      href={href}
      className="animate-fade-in-up glass-card group block p-6"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-indigo-500/15 p-3 text-indigo-600 transition-all duration-300 group-hover:bg-indigo-500 group-hover:text-white dark:text-indigo-400">
          <Icon className="h-6 w-6" />
        </div>
        <ArrowRight className="ml-auto h-4 w-4 text-slate-400 opacity-0 transition-all duration-300 group-hover:translate-x-1 group-hover:opacity-100 group-hover:text-indigo-500" />
      </div>
      <h3 className="mt-4 font-semibold text-slate-900 dark:text-white">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{description}</p>
    </Link>
  );
}
