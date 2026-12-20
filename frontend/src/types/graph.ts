export interface GraphNode extends d3.SimulationNodeDatum {
  id: string;
  title: string;
  type: "document" | "topic";
  status?: string;
  chunk_count?: number;

  // D3 Simulation properties added at runtime
  x?: number;
  y?: number;
  fx?: number | null;
  fy?: number | null;
}

export interface GraphLink {
  source: string | GraphNode;
  target: string | GraphNode;
  type: "semantic" | "topic";
  weight: number;
}

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphLink[];
}
