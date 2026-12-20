"use client";

import { useEffect, useState } from "react";
import AgentFeed from "@/components/agents/AgentFeed";
import AgentStatusBar from "@/components/agents/AgentStatus";
import { PageHeader } from "@/components/ui/PageHeader";
import { useAgentFeed } from "@/hooks/useAgentFeed";
import type { AgentStatus } from "@/types/agent";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

const DEFAULT_AGENTS: AgentStatus[] = [
  { name: "IngestionAgent", status: "idle" },
  { name: "OrganizerAgent", status: "idle" },
  { name: "InsightAgent",   status: "idle" },
  { name: "MonitorAgent",   status: "idle" },
];

export default function FeedPage() {
  const { events, connected, error, clearEvents } = useAgentFeed();
  const [agents, setAgents] = useState<AgentStatus[]>(DEFAULT_AGENTS);
  const [queueDepth, setQueueDepth] = useState(0);

  // Poll /api/agents/status every 5 seconds
  useEffect(() => {
    let cancelled = false;

    async function fetchStatus() {
      try {
        const res = await fetch(`${API_URL}/api/agents/status`);
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) {
          setAgents(data.agents ?? DEFAULT_AGENTS);
          setQueueDepth(data.queue_depth ?? 0);
        }
      } catch {
        // ignore — backend may be starting up
      }
    }

    fetchStatus();
    const interval = setInterval(fetchStatus, 5000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  // Derive agent status from live events
  useEffect(() => {
    if (events.length === 0) return;
    const latest = events[0];
    setAgents((prev) =>
      prev.map((a) => {
        if (a.name !== latest.agent) return a;
        if (latest.action === "error") return { ...a, status: "error" };
        if (latest.action === "completed" || latest.action === "pipeline_complete")
          return { ...a, status: "idle" };
        return { ...a, status: "busy" };
      })
    );
  }, [events]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Agent activity feed"
        subtitle="Watch Ingestion, Organizer, Insight, and Monitor agents work in real time via WebSocket."
        badge="Live · Redis"
      />

      {/* Error banner */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950/30 dark:text-red-400">
          ⚠️ {error}
        </div>
      )}

      {/* Agent status bar */}
      <AgentStatusBar agents={agents} queueDepth={queueDepth} />

      {/* Live event feed */}
      <div className="glass-card p-6">
        <AgentFeed events={events} connected={connected} onClear={clearEvents} />
      </div>

      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Events this session", value: events.length, color: "text-indigo-600" },
          { label: "Jobs in queue", value: queueDepth, color: "text-amber-500" },
          {
            label: connected ? "Connected" : "Reconnecting",
            value: connected ? "Live" : "…",
            color: connected ? "text-emerald-500" : "text-slate-400",
          },
        ].map((stat, i) => (
          <div
            key={stat.label}
            className="animate-fade-in-up glass-card p-4 text-center"
            style={{ animationDelay: `${150 + i * 60}ms` }}
          >
            <p className={`text-2xl font-bold tabular-nums ${stat.color}`}>{stat.value}</p>
            <p className="mt-1 text-xs text-slate-500">{stat.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
