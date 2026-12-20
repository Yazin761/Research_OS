"use client";

import { useEffect, useRef, useState } from "react";
import { drawD3Graph } from "@/lib/d3-graph";
import type { GraphData, GraphNode } from "@/types/graph";
import { Maximize2, Minus, Plus } from "lucide-react";

interface KnowledgeGraphProps {
  data: GraphData | null;
  loading: boolean;
  error: string | null;
  onNodeSelect: (node: GraphNode) => void;
  onRefresh: () => void;
}

export function KnowledgeGraph({
  data,
  loading,
  error,
  onNodeSelect,
  onRefresh,
}: KnowledgeGraphProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
  const [isDarkMode, setIsDarkMode] = useState(false);
  const controlsRef = useRef<{
    zoomIn: () => void;
    zoomOut: () => void;
    resetZoom: () => void;
  } | null>(null);

  // 1. Detect color theme
  useEffect(() => {
    setIsDarkMode(window.matchMedia("(prefers-color-scheme: dark)").matches);
    const matcher = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e: MediaQueryListEvent) => setIsDarkMode(e.matches);
    matcher.addEventListener("change", handler);
    return () => matcher.removeEventListener("change", handler);
  }, []);

  // 2. Handle container resizing
  useEffect(() => {
    if (!containerRef.current) return;

    const observer = new ResizeObserver((entries) => {
      if (!entries || entries.length === 0) return;
      const { width, height } = entries[0].contentRect;
      setDimensions({
        width: Math.max(width, 400),
        height: Math.max(height, 500),
      });
    });

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // 3. Render and update D3 Graph
  useEffect(() => {
    if (loading || error || !data || !svgRef.current) return;

    const controls = drawD3Graph(svgRef.current, data.nodes, data.edges, {
      width: dimensions.width,
      height: dimensions.height,
      onNodeClick: onNodeSelect,
      onNodeHover: () => {}, // Can add status feed here if desired
      isDarkMode,
    });

    controlsRef.current = controls;
  }, [data, loading, error, dimensions, isDarkMode, onNodeSelect]);

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-14rem)] w-full items-center justify-center rounded-2xl border border-zinc-200 bg-white/50 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/50">
        <div className="text-center space-y-3">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
          <p className="text-sm font-medium text-zinc-500">Compiling knowledge graph...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-[calc(100vh-14rem)] w-full items-center justify-center rounded-2xl border border-zinc-200 bg-white/50 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/50">
        <div className="max-w-md text-center space-y-4 p-6">
          <p className="text-sm text-red-600 dark:text-red-400 font-medium">Error loading graph: {error}</p>
          <button
            onClick={onRefresh}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  if (!data || data.nodes.length === 0) {
    return (
      <div className="flex h-[calc(100vh-14rem)] w-full items-center justify-center rounded-2xl border border-zinc-200 bg-white/50 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/50">
        <div className="max-w-md text-center space-y-4 p-6">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800">
            <Maximize2 className="h-6 w-6 text-zinc-400" />
          </div>
          <h3 className="text-lg font-semibold">Graph Workspace Empty</h3>
          <p className="text-sm text-zinc-500">
            Ingest at least one PDF research document to visualize clusters, semantic edges, and topical maps.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative h-[calc(100vh-14rem)] w-full overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100/50 dark:border-zinc-800 dark:bg-zinc-900/40"
    >
      {/* SVG Canvas */}
      <svg
        ref={svgRef}
        width={dimensions.width}
        height={dimensions.height}
        className="block cursor-grab active:cursor-grabbing"
      />

      {/* Floating Zoom & Controls HUD */}
      <div className="absolute bottom-6 left-6 flex items-center gap-1 rounded-xl border border-zinc-200 bg-white/80 p-1.5 shadow-lg backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/80">
        <button
          onClick={() => controlsRef.current?.zoomIn()}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
          title="Zoom In"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          onClick={() => controlsRef.current?.zoomOut()}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
          title="Zoom Out"
        >
          <Minus className="h-4 w-4" />
        </button>
        <button
          onClick={() => controlsRef.current?.resetZoom()}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
          title="Recenter Graph"
        >
          <Maximize2 className="h-4 w-4" />
        </button>
      </div>

      {/* Dynamic Graph Legend */}
      <div className="absolute top-6 left-6 hidden flex-col gap-2 rounded-xl border border-zinc-200 bg-white/80 p-4 shadow-lg backdrop-blur-md sm:flex dark:border-zinc-800 dark:bg-zinc-950/80">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">Legend</h4>
        <div className="flex flex-col gap-2.5 text-xs font-medium mt-1">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-gradient-to-r from-indigo-500 to-indigo-600 shadow-md shadow-indigo-500/30"></span>
            <span>Document node</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-gradient-to-r from-cyan-400 to-cyan-500 shadow-md shadow-cyan-400/30"></span>
            <span>Topic Cluster</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-0.5 w-5 bg-zinc-400 dark:bg-zinc-600"></span>
            <span>Semantic Similarity Link</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-0.5 w-5 border-t-2 border-dashed border-indigo-400 dark:border-indigo-600"></span>
            <span>Topical Membership</span>
          </div>
        </div>
      </div>
    </div>
  );
}
