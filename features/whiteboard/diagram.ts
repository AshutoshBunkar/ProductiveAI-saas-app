import { z } from "zod";
import type { ExcalidrawElementSkeleton } from "@excalidraw/excalidraw/data/transform";

export const diagramRequest = z.object({
  prompt: z.string().trim().min(1).max(2000),
  diagramType: z.enum(["flowchart", "architecture", "mindmap", "process"]).default("flowchart"),
});

const id = z.string().trim().min(1).max(64);
export const diagramSchema = z.object({
  title: z.string().trim().min(1).max(120),
  nodes: z.array(z.object({
    id,
    label: z.string().trim().min(1).max(48),
    type: z.enum(["rectangle", "diamond", "circle", "sticky"]),
    color: z.enum(["#fef08a", "#bbf7d0", "#bfdbfe", "#fbcfe8", "#fed7aa", "#ddd6fe", "#e2e8f0"]),
  })).min(2).max(15),
  edges: z.array(z.object({
    from: id, to: id, label: z.string().trim().max(32).optional(),
  })).min(1).max(30),
}).refine(({ nodes, edges }) => {
  const neighbors = new Map(nodes.map(n => [n.id, new Set<string>()]));
  if (neighbors.size !== nodes.length) return false;
  for (const { from, to } of edges) {
    if (from === to || !neighbors.has(from) || !neighbors.has(to)) return false;
    neighbors.get(from)!.add(to);
    neighbors.get(to)!.add(from);
  }
  const seen = new Set([nodes[0].id]);
  for (const key of seen) for (const neighbor of neighbors.get(key)!) seen.add(neighbor);
  return seen.size === nodes.length;
});

type Diagram = z.infer<typeof diagramSchema>;
type Mode = z.infer<typeof diagramRequest>["diagramType"];
type Point = [number, number];

// Ignore only DFS back edges when ranking. Keep them in the drawing as return paths.
function ranks({nodes, edges}: Diagram) {
  const outgoing = new Map(nodes.map(n => [n.id, [] as string[]]));
  const targets = new Set<string>();
  for (const edge of edges) {
    outgoing.get(edge.from)!.push(edge.to);
    targets.add(edge.to);
  }
  const visiting = new Set<string>();
  const order = new Map<string, string[]>();
  function visit(key: string) {
    if (order.has(key)) return;
    visiting.add(key);
    const children = outgoing.get(key)!.filter(child => !visiting.has(child));
    children.forEach(visit);
    visiting.delete(key);
    order.set(key, children);
  }
  nodes.filter(n => !targets.has(n.id)).forEach(n => visit(n.id));
  nodes.forEach(n => visit(n.id));
  const rank = new Map(nodes.map(n => [n.id, 0]));
  for (const [key, children] of [...order].reverse()) {
    for (const child of children) rank.set(child, Math.max(rank.get(child)!, rank.get(key)! + 1));
  }
  return rank;
}

export function layoutDiagram(data: Diagram, mode: Mode, left: number, top: number) {
  const rank = ranks(data);
  const layers = new Map<number, string[]>();
  for (const [id, level] of rank) {
    if (!layers.has(level)) layers.set(level, []);
    layers.get(level)!.push(id);
  }
  const horizontal = mode === "process" || mode === "mindmap";
  const widest = Math.max(...Array.from(layers.values(), row => row.length));
  const positions = new Map<string, {x:number; y:number; w:number; h:number}>();
  const result: ExcalidrawElementSkeleton[] = [];
  for (const node of data.nodes) {
    const level = rank.get(node.id)!;
    const row = layers.get(level)!;
    const offset = row.indexOf(node.id) + (widest - row.length) / 2;
    const x = left + 130 + (horizontal ? level * 380 : offset * 320);
    const y = top + 100 + (horizontal ? offset * 260 : level * 300);
    const w = node.type === "diamond" ? 260 : node.type === "circle" ? 188 : 220;
    const h = node.type === "diamond" ? 200 : node.type === "circle" ? 188 : 116;
    positions.set(node.id, {x,y,w,h});
    result.push({
      id: node.id, type: node.type === "circle" ? "ellipse" : node.type === "diamond" ? "diamond" : "rectangle",
      x: x - w/2, y: y - h/2, width: w, height: h,
      backgroundColor: node.color, fillStyle: "solid", strokeColor: "#334155",
      roughness: 0, strokeWidth: 2,
      label: {text: node.label, fontSize: 16, fontFamily: 2, textAlign: "center", verticalAlign: "middle"},
    });
  }
  let lane = 0;
  for (const edge of data.edges) {
    const a = positions.get(edge.from)!;
    const b = positions.get(edge.to)!;
    const distance = rank.get(edge.to)! - rank.get(edge.from)!;
    let path: Point[];
    if (distance === 1) {
      path = horizontal
        ? [[a.x+a.w/2+6,a.y],[b.x-b.w/2-6,b.y]]
        : [[a.x,a.y+a.h/2+6],[b.x,b.y-b.h/2-6]];
    } else {
      const margin = 60 + 32 * lane++;
      if (horizontal) {
        const bottom = top + (widest-1)*260 + 200 + margin;
        path = [[a.x,a.y+a.h/2+6],[a.x,bottom],[b.x,bottom],[b.x,b.y+b.h/2+6]];
      } else {
        const right = left + (widest-1)*320 + 260 + margin;
        path = [[a.x+a.w/2+6,a.y],[right,a.y],[right,b.y],[b.x+b.w/2+6,b.y]];
      }
    }
    const [x,y] = path[0];
    result.push({
      type: "arrow", x, y, roughness: 0, strokeColor: "#475569",
      start: {id: edge.from}, end: {id: edge.to},
      points: path.map(([px,py]) => [px-x,py-y]) as Extract<ExcalidrawElementSkeleton, {type: "arrow" | "line"}>["points"],
      endArrowhead: mode === "mindmap" ? null : "arrow",
      ...(edge.label && {label: {text: edge.label, fontFamily: 2, fontSize: 14}}),
    });
  }
  return result;
}
