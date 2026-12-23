import { rand, randInt, shuffle, type HasRng } from './rng';

export type NodeType = 'battle' | 'elite' | 'rest' | 'event' | 'shop' | 'boss';

export interface MapNode {
  id: string;
  layer: number;
  col: number;
  type: NodeType;
  next: string[];
}

export interface RunMap {
  layers: number;
  cols: number;
  nodes: MapNode[];
}

const COLS = 4;

/** Geschichtete Route: Läufer gehen je Ebene höchstens eine Spalte zur Seite, Kreuzungen sind verboten. */
export function generateMap(s: HasRng, layers: number): RunMap {
  const edges: Set<string>[] = Array.from({ length: layers - 1 }, () => new Set());
  const used: Set<number>[] = Array.from({ length: layers }, () => new Set());
  const starts = shuffle(s, [0, 1, 2, 3]).slice(0, 3);
  const walkers = [...starts, starts[randInt(s, 3)]!, starts[randInt(s, 3)]!];
  for (const start of walkers) {
    let col = start;
    used[0]!.add(col);
    for (let layer = 0; layer < layers - 1; layer++) {
      const options = [col - 1, col, col + 1].filter((c) => c >= 0 && c < COLS && !crosses(edges[layer]!, col, c));
      const to = options[randInt(s, options.length)]!;
      edges[layer]!.add(`${col}>${to}`);
      used[layer + 1]!.add(to);
      col = to;
    }
  }
  const id = (layer: number, col: number) => `n${layer}_${col}`;
  const nodes: MapNode[] = [];
  used.forEach((cols, layer) => {
    for (const col of [...cols].sort()) {
      const next = layer === layers - 1 ? ['boss'] : [...edges[layer]!].filter((e) => e.startsWith(`${col}>`)).map((e) => id(layer + 1, Number(e.split('>')[1]))).sort();
      nodes.push({ id: id(layer, col), layer, col, type: 'battle', next });
    }
  });
  nodes.push({ id: 'boss', layer: layers, col: (COLS - 1) / 2, type: 'boss', next: [] });
  if (nodes.filter((n) => n.next.length > 1).length < 2) return generateMap(s, layers);
  assignTypes(s, nodes, layers);
  return { layers, cols: COLS, nodes };
}

function crosses(edges: Set<string>, from: number, to: number): boolean {
  if (from === to) return false;
  return edges.has(`${to}>${from}`);
}

function assignTypes(s: HasRng, nodes: MapNode[], layers: number): void {
  const parents = (n: MapNode) => nodes.filter((p) => p.next.includes(n.id));
  for (const n of nodes) {
    if (n.type === 'boss' || n.layer === 0) continue;
    if (n.layer === layers - 1) {
      n.type = 'rest';
      continue;
    }
    const above = parents(n);
    const siblings = above.flatMap((p) => p.next).map((x) => nodes.find((m) => m.id === x)!).filter((m) => m !== n && m.col < n.col);
    const weight: Partial<Record<NodeType, number>> = {
      battle: 38,
      event: 26,
      shop: n.layer >= 2 ? 11 : 0,
      elite: n.layer >= 2 ? 16 : 0,
      rest: n.layer >= 3 && n.layer < layers - 2 ? 10 : 0,
    };
    for (const t of ['elite', 'shop', 'rest', 'event'] as const) if (above.some((p) => p.type === t)) weight[t] = 0;
    for (const m of siblings) weight[m.type] = (weight[m.type] ?? 0) * 0.15;
    n.type = roll(s, weight);
  }
  // Elite und Karawane müssen je Welt mindestens einmal vorkommen.
  for (const t of ['elite', 'shop'] as const) {
    if (nodes.some((n) => n.type === t)) continue;
    const free = nodes.filter((n) => n.layer >= 2 && n.layer < layers - 1 && (n.type === 'battle' || n.type === 'event'));
    free[randInt(s, free.length)]!.type = t;
  }
}

function roll(s: HasRng, weights: Partial<Record<NodeType, number>>): NodeType {
  const list = Object.entries(weights) as [NodeType, number][];
  let r = rand(s) * list.reduce((a, [, w]) => a + w, 0);
  for (const [t, w] of list) {
    r -= w;
    if (r < 0) return t;
  }
  return 'battle';
}
