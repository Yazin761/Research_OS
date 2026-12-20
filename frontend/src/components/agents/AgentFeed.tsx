"use client";

import { useRef, useEffect } from "react";
import type { AgentEvent } from "@/types/agent";

const ACTION_STYLE: Record<string, string> = {
  started: "text-sky-500",
  chunking: "text-violet-400",
  chunked: "text-violet-500",
  embedding: "text-indigo-400",
  embedded: "text-indigo-500",
  completed: "text-emerald-500 font-semibold",
  pipeline_complete: "text-emerald-600 font-bold",
  clusters_found: "text-orange-400 font-semibold",
  proactive_insight: "text-yellow-500 font-semibold",
  error: "text-red-500 font-semibold",
  skipped: "text-zinc-400 italic",
  queue_watch: "text-zinc-400",
};

const AGENT_BG: Record<string, string> = {
  IngestionAgent: "bg-violet-50 dark:bg-violet-950/30 border-violet-200 dark:border-violet-800",
  OrganizerAgent: "bg-orange-50 dark:bg-orange-950/30 border-orange-200 dark:border-orange-800",
  InsightAgent:   "bg-yellow-50 dark:bg-yellow-950/30 border-yellow-200 dark:border-yellow-800",
  MonitorAgent:   "bg-sky-50 dark:bg-sky-950/30 border-sky-200 dark:border-sky-800",
  Worker:         "bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700",
  system:         "bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800",
};

const AGENT_ICONS: Record<string, string> = {
  IngestionAgent: "📥",
  OrganizerAgent: "🕸️",
  InsightAgent:   "💡",
  MonitorAgent:   "👁️",
  Worker:         "⚙️",
  system:         "🚨",
};

interface AgentFeedProps {
  events: AgentEvent[];
  connected: boolean;
  onClear: () => void;
}

function formatTime(ts?: number): string {
  if (!ts) return "";
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export default function AgentFeed({ events, connected, onClear }: AgentFeedProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to top (newest event is first)
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [events.length]);

  return (
    <div className="flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span
            className={`inline-block h-2.5 w-2.5 rounded-full ${
              connected ? "bg-emerald-500 animate-pulse" : "bg-zinc-400"
            }`}
          />
          <span className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
            {connected ? "Live — connected to agent feed" : "Disconnected — reconnecting…"}
          </span>
        </div>
        {events.length > 0 && (
          <button
            onClick={onClear}
            className="text-xs text-zinc-400 underline hover:text-zinc-600 dark:hover:text-zinc-200"
          >
            Clear
          </button>
        )}
      </div>

      {/* Event list */}
      <div className="flex flex-col gap-2 max-h-[600px] overflow-y-auto pr-1">
        {events.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-200 py-16 text-center text-zinc-400 dark:border-zinc-700">
            <p className="text-3xl mb-2">🤖</p>
            <p className="text-sm">No agent activity yet.</p>
            <p className="text-xs mt-1">Upload a document to trigger the pipeline.</p>
          </div>
        ) : (
          events.map((event, idx) => {
            const bg = AGENT_BG[event.agent] ?? AGENT_BG["Worker"];
            const actionStyle = ACTION_STYLE[event.action] ?? "text-zinc-600 dark:text-zinc-300";
            const icon = AGENT_ICONS[event.agent] ?? "🤖";
            return (
              <div
                key={idx}
                className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm transition-all ${bg}`}
              >
                <span className="text-lg shrink-0 mt-0.5">{icon}</span>
                <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-zinc-700 dark:text-zinc-200 shrink-0">
                      {event.agent}
                    </span>
                    <span className={`text-xs ${actionStyle} shrink-0`}>
                      [{event.action}]
                    </span>
                    {event.timestamp && (
                      <span className="ml-auto text-xs text-zinc-400 dark:text-zinc-500 shrink-0">
                        {formatTime(event.timestamp)}
                      </span>
                    )}
                  </div>
                  {event.detail && (
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 break-words">
                      {event.detail}
                    </p>
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
