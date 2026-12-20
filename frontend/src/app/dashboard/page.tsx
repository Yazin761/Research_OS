"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  BookOpen,
  Brain,
  FileText,
  MessageSquare,
  Network,
  Sparkles,
  Upload,
  Zap,
} from "lucide-react";
import { fetchAnalytics } from "@/lib/api";
import type { Analytics } from "@/lib/api";
import { FeatureCard } from "@/components/ui/FeatureCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";

const workflow = [
  { step: "1", title: "Ingest", desc: "Upload PDFs or paste article URLs" },
  { step: "2", title: "Index", desc: "Agents chunk, embed, and store in Chroma" },
  { step: "3", title: "Connect", desc: "Organizer builds topic clusters & edges" },
  { step: "4", title: "Ask", desc: "Chat with cited answers from your library" },
];

export default function DashboardPage() {
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics()
      .then(setAnalytics)
      .catch(() => setAnalytics(null))
      .finally(() => setLoading(false));
  }, []);

  const docCount = analytics?.document_count ?? 0;
  const readyCount = analytics?.ready_document_count ?? 0;

  return (
    <div className="space-y-10">
      <section
        className="animate-scale-in glass-card overflow-hidden p-8 sm:p-10"
        style={{ animationDelay: "0ms" }}
      >
        <div className="relative">
          <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-indigo-500/20 blur-2xl animate-pulse-glow" />
          <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
            Welcome back
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            Your research command center
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Turn scattered PDFs and bookmarks into a searchable, connected knowledge base — with
            agents working in the background and answers you can trust.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/dashboard/documents" className="btn-primary inline-flex items-center gap-2">
              <Upload className="h-4 w-4" />
              Add content
            </Link>
            <Link href="/dashboard/chat" className="btn-secondary inline-flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              Start chatting
            </Link>
          </div>
        </div>
      </section>

      <PageHeader
        title="At a glance"
        subtitle="Live stats from your workspace — updates as you upload and query."
        badge="Analytics"
        delay={80}
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total documents"
          value={loading ? "…" : String(docCount)}
          icon={FileText}
          accent="indigo"
          delay={120}
        />
        <StatCard
          label="Ready for chat"
          value={loading ? "…" : String(readyCount)}
          icon={Zap}
          accent="emerald"
          delay={200}
        />
        <StatCard
          label="Chat queries"
          value={loading ? "…" : String(analytics?.query_count ?? 0)}
          icon={MessageSquare}
          accent="cyan"
          delay={280}
        />
        <StatCard
          label="Top topic"
          value={analytics?.top_topics[0] ?? "—"}
          icon={Brain}
          accent="violet"
          small
          subtitle={
            analytics && analytics.top_topics.length > 1
              ? analytics.top_topics.slice(1, 3).join(", ")
              : "Upload more docs to discover clusters"
          }
          delay={360}
        />
      </section>

      {docCount === 0 && !loading && (
        <section
          className="animate-fade-in-up rounded-2xl border border-dashed border-indigo-300/60 bg-indigo-500/5 p-6 dark:border-indigo-500/30"
          style={{ animationDelay: "400ms" }}
        >
          <p className="font-medium text-indigo-800 dark:text-indigo-200">Get started in 2 minutes</p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Upload a research PDF or paste a blog URL on the Documents page. The ingestion agent
            will process it in the background — watch progress on the Agent Feed.
          </p>
        </section>
      )}

      <PageHeader
        title="How it works"
        subtitle="Your content flows through four specialized agents automatically."
        delay={450}
      />

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {workflow.map((item, i) => (
          <div
            key={item.step}
            className="animate-fade-in-up glass-card p-5"
            style={{ animationDelay: `${500 + i * 70}ms` }}
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white">
              {item.step}
            </span>
            <h3 className="mt-3 font-semibold text-slate-900 dark:text-white">{item.title}</h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{item.desc}</p>
          </div>
        ))}
      </section>

      <PageHeader
        title="Explore your workspace"
        subtitle="Jump into the tools that make your research feel alive."
        delay={750}
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <FeatureCard
          title="Document library"
          description="PDF upload, URL ingestion, and status tracking with live processing updates."
          href="/dashboard/documents"
          icon={BookOpen}
          delay={800}
        />
        <FeatureCard
          title="Cited chat"
          description="Ask questions across your entire collection — every answer links to real sources."
          href="/dashboard/chat"
          icon={MessageSquare}
          delay={880}
        />
        <FeatureCard
          title="Knowledge graph"
          description="Force-directed visualization of semantic links and topic clusters from the Organizer."
          href="/dashboard/graph"
          icon={Network}
          delay={960}
        />
        <FeatureCard
          title="Agent feed"
          description="Watch Ingestion, Organizer, Insight, and Monitor agents work in real time."
          href="/dashboard/feed"
          icon={Sparkles}
          delay={1040}
        />
      </section>
    </div>
  );
}
