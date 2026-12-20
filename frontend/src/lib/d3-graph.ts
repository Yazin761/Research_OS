import * as d3 from "d3";
import type { GraphLink, GraphNode } from "@/types/graph";

interface RenderGraphOptions {
  width: number;
  height: number;
  onNodeClick: (node: GraphNode) => void;
  onNodeHover: (node: GraphNode | null) => void;
  isDarkMode: boolean;
}

export function createGraphSimulation(
  nodes: GraphNode[],
  links: GraphLink[],
  width: number,
  height: number
) {
  // Deep clone nodes and links to prevent mutating state directly
  const d3Nodes = nodes.map((n) => ({ ...n }));
  const d3Links = links.map((l) => ({
    ...l,
    source: typeof l.source === "object" ? l.source.id : l.source,
    target: typeof l.target === "object" ? l.target.id : l.target,
  })) as any[];

  const simulation = d3
    .forceSimulation<GraphNode>(d3Nodes)
    .force(
      "link",
      d3
        .forceLink<GraphNode, any>(d3Links)
        .id((d) => d.id)
        .distance((d) => (d.type === "topic" ? 60 : 100))
    )
    .force("charge", d3.forceManyBody().strength(-200))
    .force("center", d3.forceCenter(width / 2, height / 2))
    .force("collide", d3.forceCollide<GraphNode>().radius((d) => (d.type === "topic" ? 30 : 25)));

  return { simulation, d3Nodes, d3Links };
}

export function drawD3Graph(
  svgElement: SVGSVGElement,
  nodes: GraphNode[],
  links: GraphLink[],
  options: RenderGraphOptions
) {
  const { width, height, onNodeClick, onNodeHover, isDarkMode } = options;

  // Clear previous SVG contents
  const svg = d3.select(svgElement);
  svg.selectAll("*").remove();

  // Define colors based on theme
  const colors = {
    bg: isDarkMode ? "#09090b" : "#f4f4f5",
    linkSemantic: isDarkMode ? "rgba(113, 113, 122, 0.4)" : "rgba(161, 161, 170, 0.6)",
    linkTopic: isDarkMode ? "rgba(99, 102, 241, 0.3)" : "rgba(129, 140, 248, 0.4)",
    linkHover: isDarkMode ? "#818cf8" : "#4f46e5",
    nodeDoc: isDarkMode ? "#6366f1" : "#4f46e5",
    nodeDocHover: isDarkMode ? "#a5b4fc" : "#312e81",
    nodeTopic: isDarkMode ? "#06b6d4" : "#0891b2",
    nodeTopicHover: isDarkMode ? "#67e8f9" : "#155e75",
    text: isDarkMode ? "#e4e4e7" : "#27272a",
    textMuted: isDarkMode ? "#71717a" : "#a1a1aa",
    glow: isDarkMode ? "#818cf8" : "#4f46e5",
    glowTopic: isDarkMode ? "#22d3ee" : "#0891b2",
  };

  // Create defs for filters and gradients
  const defs = svg.append("defs");

  // Document node glow filter
  const docGlow = defs.append("filter").attr("id", "doc-glow").attr("x", "-30%").attr("y", "-30%").attr("width", "160%").attr("height", "160%");
  docGlow.append("feGaussianBlur").attr("stdDeviation", "4").attr("result", "blur");
  docGlow.append("feComposite").attr("in", "SourceGraphic").attr("in2", "blur").attr("operator", "over");

  // Topic node glow filter
  const topicGlow = defs.append("filter").attr("id", "topic-glow").attr("x", "-30%").attr("y", "-30%").attr("width", "160%").attr("height", "160%");
  topicGlow.append("feGaussianBlur").attr("stdDeviation", "5").attr("result", "blur");
  topicGlow.append("feComposite").attr("in", "SourceGraphic").attr("in2", "blur").attr("operator", "over");

  // Document node gradient
  const docGrad = defs.append("radialGradient").attr("id", "doc-grad");
  docGrad.append("stop").attr("offset", "0%").attr("stop-color", isDarkMode ? "#818cf8" : "#6366f1");
  docGrad.append("stop").attr("offset", "100%").attr("stop-color", isDarkMode ? "#4f46e5" : "#3730a3");

  // Topic node gradient
  const topicGrad = defs.append("radialGradient").attr("id", "topic-grad");
  topicGrad.append("stop").attr("offset", "0%").attr("stop-color", isDarkMode ? "#22d3ee" : "#06b6d4");
  topicGrad.append("stop").attr("offset", "100%").attr("stop-color", isDarkMode ? "#0891b2" : "#0f766e");

  // Create simulation
  const { simulation, d3Nodes, d3Links } = createGraphSimulation(nodes, links, width, height);

  // Main container group for zoom/pan
  const gContainer = svg.append("g").attr("class", "graph-container");

  // Enable Zoom & Pan
  const zoomBehavior = d3
    .zoom<SVGSVGElement, unknown>()
    .scaleExtent([0.1, 4])
    .on("zoom", (event) => {
      gContainer.attr("transform", event.transform);
    });

  svg.call(zoomBehavior);

  // Render Links
  const link = gContainer
    .append("g")
    .attr("class", "links")
    .selectAll("line")
    .data(d3Links)
    .enter()
    .append("line")
    .attr("stroke", (d) => (d.type === "topic" ? colors.linkTopic : colors.linkSemantic))
    .attr("stroke-width", (d) => (d.type === "topic" ? 1.5 : Math.max(1, d.weight * 3.5)))
    .attr("stroke-dasharray", (d) => (d.type === "topic" ? "3,3" : d.type === "semantic" ? "0" : "5,5"))
    .attr("opacity", 0.75)
    .attr("class", "transition-all duration-300");

  // Render Nodes
  const node = gContainer
    .append("g")
    .attr("class", "nodes")
    .selectAll(".node")
    .data(d3Nodes)
    .enter()
    .append("g")
    .attr("class", "node cursor-pointer")
    .attr("data-node-id", (d) => d.id)
    .call(
      d3
        .drag<any, GraphNode>()
        .on("start", dragstarted)
        .on("drag", dragged)
        .on("end", dragended)
    )
    .on("click", (event, d) => {
      event.stopPropagation();
      onNodeClick(d);
    })
    .on("mouseenter", (event, d) => {
      onNodeHover(d);
      highlightConnections(d);
    })
    .on("mouseleave", () => {
      onNodeHover(null);
      resetHighlights();
    });

  // Draw circle shapes inside node group
  node
    .append("circle")
    .attr("r", (d) => (d.type === "topic" ? 18 : 12))
    .attr("fill", (d) => (d.type === "topic" ? "url(#topic-grad)" : "url(#doc-grad)"))
    .attr("stroke", (d) => (d.type === "topic" ? colors.glowTopic : "#ffffff"))
    .attr("stroke-width", (d) => (d.type === "topic" ? 1.5 : 1))
    .attr("class", "transition-all duration-300 shadow-md");

  // Draw node labels (titles)
  node
    .append("text")
    .attr("dy", (d) => (d.type === "topic" ? 30 : 24))
    .attr("text-anchor", "middle")
    .attr("fill", colors.text)
    .attr("font-size", (d) => (d.type === "topic" ? "12px" : "10px"))
    .attr("font-weight", (d) => (d.type === "topic" ? "600" : "500"))
    .attr("class", "select-none pointer-events-none")
    .text((d) => {
      const limit = 18;
      return d.title.length > limit ? d.title.slice(0, limit) + "..." : d.title;
    });

  // Add subtle tooltips on hover
  node.append("title").text((d) => `${d.type === "topic" ? "Topic Cluster" : "Document"}: ${d.title}`);

  // Update simulation positions on tick
  simulation.on("tick", () => {
    link
      .attr("x1", (d: any) => d.source.x)
      .attr("y1", (d: any) => d.source.y)
      .attr("x2", (d: any) => d.target.x)
      .attr("y2", (d: any) => d.target.y);

    node.attr("transform", (d) => `translate(${d.x},${d.y})`);
  });

  // Highlight connections on hovering a node
  function highlightConnections(hoveredNode: GraphNode) {
    // 1. Identify adjacent node IDs
    const connectedNodeIds = new Set<string>();
    connectedNodeIds.add(hoveredNode.id);

    d3Links.forEach((l) => {
      if (l.source.id === hoveredNode.id) connectedNodeIds.add(l.target.id);
      if (l.target.id === hoveredNode.id) connectedNodeIds.add(l.source.id);
    });

    // 2. Dim unconnected nodes
    node.style("opacity", (d) => (connectedNodeIds.has(d.id) ? 1 : 0.15));

    // 3. Highlight/Dim links
    link
      .style("opacity", (l: any) =>
        l.source.id === hoveredNode.id || l.target.id === hoveredNode.id ? 1 : 0.05
      )
      .attr("stroke", (l: any) =>
        l.source.id === hoveredNode.id || l.target.id === hoveredNode.id
          ? colors.linkHover
          : l.type === "topic"
          ? colors.linkTopic
          : colors.linkSemantic
      )
      .attr("stroke-width", (l: any) =>
        l.source.id === hoveredNode.id || l.target.id === hoveredNode.id
          ? 2.5
          : l.type === "topic"
          ? 1.5
          : Math.max(1, l.weight * 3.5)
      );

    // 4. Glow target node (avoid querySelector — topic ids contain ":" and spaces)
    node
      .filter((d) => d.id === hoveredNode.id)
      .select("circle")
      .attr("filter", hoveredNode.type === "topic" ? "url(#topic-glow)" : "url(#doc-glow)")
      .attr("stroke-width", 2.5);
  }

  function resetHighlights() {
    node.style("opacity", 1);
    link
      .style("opacity", 0.75)
      .attr("stroke", (d) => (d.type === "topic" ? colors.linkTopic : colors.linkSemantic))
      .attr("stroke-width", (d) => (d.type === "topic" ? 1.5 : Math.max(1, d.weight * 3.5)));

    node.selectAll("circle").attr("filter", null).attr("stroke-width", (d: any) => (d.type === "topic" ? 1.5 : 1));
  }

  // D3 Drag event handlers
  function dragstarted(event: any, d: any) {
    if (!event.active) simulation.alphaTarget(0.3).restart();
    d.fx = d.x;
    d.fy = d.y;
  }

  function dragged(event: any, d: any) {
    d.fx = event.x;
    d.fy = event.y;
  }

  function dragended(event: any, d: any) {
    if (!event.active) simulation.alphaTarget(0);
    d.fx = null;
    d.fy = null;
  }

  // Return reset controls
  return {
    zoomIn: () => svg.transition().duration(400).call(zoomBehavior.scaleBy, 1.3),
    zoomOut: () => svg.transition().duration(400).call(zoomBehavior.scaleBy, 0.7),
    resetZoom: () =>
      svg
        .transition()
        .duration(600)
        .call(zoomBehavior.transform, d3.zoomIdentity.translate(0, 0).scale(1)),
  };
}
