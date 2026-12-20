"use client";

import type { GraphData, GraphNode } from "@/types/graph";
import { FileText, Folder, Link2, X } from "lucide-react";

interface GraphSidebarProps {
  node: GraphNode | null;
  graphData: GraphData | null;
  onClose: () => void;
  onSelectNode: (node: GraphNode) => void;
}

export function GraphSidebar({
  node,
  graphData,
  onClose,
  onSelectNode,
}: GraphSidebarProps) {
  if (!node) return null;

  // 1. Calculate connected elements in the graph
  const connections = {
    documents: [] as GraphNode[],
    topics: [] as GraphNode[],
  };

  if (graphData) {
    const connectedIds = new Set<string>();

    graphData.edges.forEach((edge) => {
      const srcId = typeof edge.source === "object" ? edge.source.id : edge.source;
      const tgtId = typeof edge.target === "object" ? edge.target.id : edge.target;

      if (srcId === node.id) connectedIds.add(tgtId);
      if (tgtId === node.id) connectedIds.add(srcId);
    });

    graphData.nodes.forEach((n) => {
      if (connectedIds.has(n.id) && n.id !== node.id) {
        if (n.type === "topic") {
          connections.topics.push(n);
        } else {
          connections.documents.push(n);
        }
      }
    });
  }

  const isDoc = node.type === "document";

  return (
    <div className="flex h-[calc(100vh-14rem)] w-full flex-col rounded-2xl border border-zinc-200 bg-white shadow-xl dark:border-zinc-800 dark:bg-zinc-950">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-zinc-150 p-4 dark:border-zinc-800">
        <div className="flex items-center gap-2">
          {isDoc ? (
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400">
              <FileText className="h-4.5 w-4.5" />
            </div>
          ) : (
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-50 text-cyan-600 dark:bg-cyan-950/40 dark:text-cyan-400">
              <Folder className="h-4.5 w-4.5" />
            </div>
          )}
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            {isDoc ? "Document Metadata" : "Topic Cluster"}
          </span>
        </div>
        <button
          onClick={onClose}
          className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        {/* Title */}
        <div>
          <h3 className="text-lg font-semibold text-zinc-800 dark:text-zinc-100 leading-tight">
            {node.title}
          </h3>
          {isDoc && (
            <div className="flex items-center gap-2 mt-2.5">
              <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/10 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/20">
                Indexed: {node.status ?? "ready"}
              </span>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                {node.chunk_count ?? 0} total chunks
              </span>
            </div>
          )}
        </div>

        {/* Excerpt/Description Section */}
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
            Overview
          </h4>
          <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
            {isDoc
              ? "This research document has been parsed and divided into logical semantic chunks stored inside ChromaDB. The Organizer Agent has evaluated its semantic content to group it alongside related topics and articles in the knowledge repository."
              : `This topic cluster groups documents talking about '${node.title}'. These relationships are dynamically evaluated by GPT-4o during background ingestion cycles based on metadata and abstract excerpts.`}
          </p>
        </div>

        {/* Connected Topics (Only for Documents) */}
        {isDoc && connections.topics.length > 0 && (
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2.5 flex items-center gap-1.5">
              <Folder className="h-3.5 w-3.5" />
              Assigned Topics
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {connections.topics.map((topic) => (
                <button
                  key={topic.id}
                  onClick={() => onSelectNode(topic)}
                  className="inline-flex items-center rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-cyan-600 hover:border-cyan-500 hover:bg-cyan-50/20 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-cyan-400 dark:hover:border-cyan-800"
                >
                  {topic.title}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Cluster Documents (Only for Topics) */}
        {!isDoc && connections.documents.length > 0 && (
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2.5 flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5" />
              Documents in Cluster ({connections.documents.length})
            </h4>
            <div className="flex flex-col gap-1.5">
              {connections.documents.map((doc) => (
                <button
                  key={doc.id}
                  onClick={() => onSelectNode(doc)}
                  className="flex items-start gap-2.5 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-left hover:border-indigo-400 dark:border-zinc-800 dark:bg-zinc-900/40 dark:hover:border-indigo-800"
                >
                  <FileText className="h-4 w-4 shrink-0 text-indigo-500 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 leading-snug">
                      {doc.title}
                    </p>
                    <span className="text-[10px] text-zinc-500 mt-1 block">
                      {doc.chunk_count ?? 0} Chunks
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Semantic Similarity Connections (For Documents) */}
        {isDoc && connections.documents.length > 0 && (
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2.5 flex items-center gap-1.5">
              <Link2 className="h-3.5 w-3.5" />
              Related Documents ({connections.documents.length})
            </h4>
            <div className="flex flex-col gap-2">
              {connections.documents.map((doc) => (
                <button
                  key={doc.id}
                  onClick={() => onSelectNode(doc)}
                  className="flex items-start gap-2.5 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-left hover:border-indigo-400 dark:border-zinc-800 dark:bg-zinc-900/40 dark:hover:border-indigo-800"
                >
                  <FileText className="h-4 w-4 shrink-0 text-indigo-500 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 leading-snug">
                      {doc.title}
                    </p>
                    <span className="text-[10px] text-zinc-500 mt-1 block">
                      {doc.chunk_count ?? 0} Chunks
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
