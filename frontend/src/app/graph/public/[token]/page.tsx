"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { fetchPublicGraph } from "@/lib/api";
import { KnowledgeGraph } from "@/components/graph/KnowledgeGraph";
import type { GraphData } from "@/types/graph";

export default function PublicGraphPage() {
  const params = useParams();
  const token = params.token as string;
  const [data, setData] = useState<GraphData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPublicGraph(token)
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load graph"))
      .finally(() => setLoading(false));
  }, [token]);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <header className="border-b border-zinc-200 bg-white px-6 py-4 dark:border-zinc-800 dark:bg-zinc-900">
        <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">Research OS</p>
        <h1 className="text-lg font-semibold">Shared Knowledge Graph</h1>
        <p className="text-sm text-zinc-500">Read-only public view</p>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-8">
        <KnowledgeGraph
          data={data}
          loading={loading}
          error={error}
          onNodeSelect={() => {}}
          onRefresh={() => {
            setLoading(true);
            fetchPublicGraph(token).then(setData).finally(() => setLoading(false));
          }}
        />
      </main>
    </div>
  );
}
