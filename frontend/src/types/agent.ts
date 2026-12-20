// types/agent.ts — Phase 2 agent event types

export interface AgentEvent {
  agent: string;
  action: string;
  detail: string;
  timestamp?: number; // injected client-side when received
}

export interface AgentStatus {
  name: string;
  status: "idle" | "busy" | "error";
}

export interface AgentStatusResponse {
  queue_depth: number;
  agents: AgentStatus[];
}
