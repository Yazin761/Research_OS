"""
LangGraph state machine — Phase 2 Multi-Agent Orchestration

State flows:
  ingest → organize → monitor → END

The graph is compiled once and invoked by the background worker for
every new document upload job.
"""

from __future__ import annotations

from typing import TypedDict

from langgraph.graph import END, StateGraph

from app.agents.ingestion_agent import run_ingestion_agent
from app.agents.insight_agent import run_insight_agent
from app.agents.monitor_agent import run_monitor_agent
from app.agents.organizer_agent import run_organizer_agent


# ── Shared state schema ──────────────────────────────────────────────────────

class AgentState(TypedDict, total=False):
    """Mutable state dict threaded through every agent node."""

    # Input: set by the worker before invoking the graph
    document_id: str
    user_id: str
    source_type: str          # "pdf" | "url"
    source_url: str | None
    file_bytes: bytes         # PDF bytes (pdf ingest only)
    file_name: str

    # Written by IngestionAgent
    chunk_count: int
    ingest_success: bool

    # Written by OrganizerAgent
    clusters_found: int
    edges_written: int

    # Written by InsightAgent
    proactive_summary: str    # "" if nothing triggered

    # Written by MonitorAgent
    monitor_events: list[str]

    # Accumulated agent log (every node appends)
    log: list[str]


# ── Node wrappers (signature: state → partial-state-update) ─────────────────

def ingest_node(state: AgentState) -> dict:
    return run_ingestion_agent(state)


def organize_node(state: AgentState) -> dict:
    return run_organizer_agent(state)


def insight_node(state: AgentState) -> dict:
    return run_insight_agent(state)


def monitor_node(state: AgentState) -> dict:
    return run_monitor_agent(state)


# ── Conditional routing ──────────────────────────────────────────────────────

def route_after_ingest(state: AgentState) -> str:
    """Skip downstream agents if ingestion failed."""
    if not state.get("ingest_success", False):
        return "monitor"   # still want monitor to log the failure
    return "organize"


# ── Build the graph ──────────────────────────────────────────────────────────

def build_agent_graph() -> StateGraph:
    graph = StateGraph(AgentState)

    graph.add_node("ingest", ingest_node)
    graph.add_node("organize", organize_node)
    graph.add_node("insight", insight_node)
    graph.add_node("monitor", monitor_node)

    graph.set_entry_point("ingest")

    graph.add_conditional_edges(
        "ingest",
        route_after_ingest,
        {"organize": "organize", "monitor": "monitor"},
    )
    graph.add_edge("organize", "insight")
    graph.add_edge("insight", "monitor")
    graph.add_edge("monitor", END)

    return graph.compile()


# Compiled graph singleton — imported by worker.py
agent_graph = build_agent_graph()
