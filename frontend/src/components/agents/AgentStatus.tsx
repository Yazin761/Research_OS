"use client";

import type { AgentStatus } from "@/types/agent";

const STATUS_COLOR: Record<string, string> = {
  idle: "bg-emerald-500",
  busy: "bg-amber-400 animate-pulse",
  error: "bg-red-500",
};

const AGENT_ICONS: Record<string, string> = {
  IngestionAgent: "📥",
  OrganizerAgent: "🕸️",
  InsightAgent: "💡",
  MonitorAgent: "👁️",
};

interface AgentStatusProps {
  agents: AgentStatus[];
  queueDepth: number;
}

export default function AgentStatusBar({ agents, queueDepth }: AgentStatusProps) {
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-xl border border-zinc-200 bg-white px-5 py-3 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      {agents.map((agent) => (
        <div key={agent.name} className="flex items-center gap-2">
          <span className="text-lg">{AGENT_ICONS[agent.name] ?? "🤖"}</span>
          <span
            className={`inline-block h-2.5 w-2.5 rounded-full ${STATUS_COLOR[agent.status] ?? "bg-zinc-400"}`}
          />
          <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            {agent.name}
          </span>
          <span className="text-xs text-zinc-400 dark:text-zinc-500">
            {agent.status}
          </span>
        </div>
      ))}
      {queueDepth > 0 && (
        <span className="ml-auto rounded-full bg-amber-100 px-3 py-0.5 text-xs font-semibold text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
          {queueDepth} queued
        </span>
      )}
    </div>
  );
}
