"use client";

import { useState } from "react";
import { createGraphShare } from "@/lib/api";
import { useGraph } from "@/hooks/useGraph";
import { KnowledgeGraph } from "@/components/graph/KnowledgeGraph";
import { GraphSidebar } from "@/components/graph/GraphSidebar";
import { PageHeader } from "@/components/ui/PageHeader";
import type { GraphNode } from "@/types/graph";

export default function GraphPage() {
  const { data, loading, error, refresh } = useGraph();
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [shareError, setShareError] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);

  async function handleShare() {
    setSharing(true);
    setShareError(null);
    try {
      const share = await createGraphShare();
      setShareUrl(share.public_url);
      await navigator.clipboard.writeText(share.public_url);
    } catch (err) {
      setShareError(err instanceof Error ? err.message : "Failed to create share link");
    } finally {
      setSharing(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Knowledge graph"
        subtitle="Semantic links and topic clusters from the Organizer Agent — hover nodes to highlight connections."
        badge="D3 · Live"
        action={
          <button
            type="button"
            onClick={handleShare}
            disabled={sharing}
            className="btn-secondary"
          >
            {sharing ? "Creating link…" : "Public share link"}
          </button>
        }
      />
      {shareUrl && (
        <p className="rounded-lg bg-emerald-50 px-4 py-2 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
          Public link copied:{" "}
          <a href={shareUrl} className="underline" target="_blank" rel="noreferrer">
            {shareUrl}
          </a>
        </p>
      )}
      {shareError && <p className="text-sm text-red-600">{shareError}</p>}

      {/* Main Graph Layout */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Knowledge Graph Rendering (Takes 2 columns if sidebar open, else all 3) */}
        <div className={selectedNode ? "lg:col-span-2" : "lg:col-span-3"}>
          <KnowledgeGraph
            data={data}
            loading={loading}
            error={error}
            onNodeSelect={(node) => setSelectedNode(node)}
            onRefresh={refresh}
          />
        </div>

        {/* Selected Node Details Sidebar (Takes 1 column if node selected) */}
        {selectedNode && (
          <div className="lg:col-span-1 transition-all duration-300">
            <GraphSidebar
              node={selectedNode}
              graphData={data}
              onClose={() => setSelectedNode(null)}
              onSelectNode={(node) => setSelectedNode(node)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
