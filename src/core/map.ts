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
  /** Nur Expedition: Ebenen je Abschnitt, ohne die Station dahinter. */
  sections?: number[];
}

/** Bauplan einer langen Welt. Hinter jedem Abschnitt laufen alle Wege an einer Station zusammen. */
export interface ExpeditionPlan {
  /** Ebenen mit freier Routenwahl je Abschnitt. */
  sections: number[];
  /** Kämpfe je vollständigem Weg samt Boss, mindestens und höchstens. */
  fights: [min: number, max: number];
}

const COLS = 4;
const MIDDLE = (COLS - 1) / 2;
/** Stationen hinter den drei Abschnitten. */
const STATIONS: NodeType[] = ['shop', 'rest', 'rest'];
const MAX_STREAK = 3;

/** Geschichtete Route: Läufer gehen je Ebene höchstens eine Spalte zur Seite, Kreuzungen sind verboten. */
function layRoutes(s: HasRng, layers: number): { edges: Set<string>[]; used: Set<number>[] } {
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
  return { edges, used };
}

/** Kurze Karte mit 6 oder 7 Ebenen. Würfelt genau wie immer, damit alte Seeds gültig bleiben. */
export function generateMap(s: HasRng, layers: number): RunMap {
  const { edges, used } = layRoutes(s, layers);
  const id = (layer: number, col: number) => `n${layer}_${col}`;
  const nodes: MapNode[] = [];
  used.forEach((cols, layer) => {
    for (const col of [...cols].sort()) {
      const next = layer === layers - 1 ? ['boss'] : [...edges[layer]!].filter((e) => e.startsWith(`${col}>`)).map((e) => id(layer + 1, Number(e.split('>')[1]))).sort();
      nodes.push({ id: id(layer, col), layer, col, type: 'battle', next });
    }
  });
  nodes.push({ id: 'boss', layer: layers, col: MIDDLE, type: 'boss', next: [] });
  if (nodes.filter((n) => n.next.length > 1).length < 2) return generateMap(s, layers);
  assignTypes(s, nodes, layers);
  return { layers, cols: COLS, nodes };
}

function crosses(edges: Set<string>, from: number, to: number): boolean {
  if (from === to) return false;
  return edges.has(`${to}>${from}`);
}

function assignTypes(s: HasRng, nodes: MapNode[], layers: number): void {
  for (const n of nodes) {
    if (n.type === 'boss' || n.layer === 0) continue;
    if (n.layer === layers - 1) {
      n.type = 'rest';
      continue;
    }
    n.type = rollType(s, nodes, n, {
      battle: 38,
      event: 26,
      shop: n.layer >= 2 ? 11 : 0,
      elite: n.layer >= 2 ? 16 : 0,
      rest: n.layer >= 3 && n.layer < layers - 2 ? 10 : 0,
    });
  }
  // Elite und Karawane müssen je Welt mindestens einmal vorkommen.
  for (const t of ['elite', 'shop'] as const) {
    if (nodes.some((n) => n.type === t)) continue;
    const free = nodes.filter((n) => n.layer >= 2 && n.layer < layers - 1 && (n.type === 'battle' || n.type === 'event'));
    free[randInt(s, free.length)]!.type = t;
  }
}

/** Besondere Orte folgen nie auf ihresgleichen, und Nachbarn an derselben Gabelung unterscheiden sich meist. */
function rollType(s: HasRng, nodes: MapNode[], n: MapNode, weight: Partial<Record<NodeType, number>>): NodeType {
  const above = nodes.filter((p) => p.next.includes(n.id));
  const siblings = above.flatMap((p) => p.next).map((x) => nodes.find((m) => m.id === x)!).filter((m) => m !== n && m.col < n.col);
  for (const t of ['elite', 'shop', 'rest', 'event'] as const) if (above.some((p) => p.type === t)) weight[t] = 0;
  for (const m of siblings) weight[m.type] = (weight[m.type] ?? 0) * 0.15;
  return roll(s, weight);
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

// ---------- Expedition ----------

/**
 * Baut die Welt Abschnitt für Abschnitt. Alle Wege laufen an den Stationen zusammen, deshalb reicht es,
 * jeden Abschnitt für sich fair zu würfeln und am Ende die Kämpfe zu addieren.
 */
export function generateExpedition(s: HasRng, { sections, fights: [lo, hi] }: ExpeditionPlan): RunMap {
  const layers = sections.reduce((a, n) => a + n + 1, 0);
  for (let i = 0; i < 400; i++) {
    const nodes: MapNode[] = [];
    let from = 0, min = 1, max = 1;
    for (const [k, depth] of sections.entries()) {
      const part = fairSection(s, from, depth, k);
      nodes.push(...part.nodes);
      min += part.min;
      max += part.max;
      from += depth + 1;
    }
    nodes.push({ id: stationId(layers - 1), layer: layers - 1, col: MIDDLE, type: STATIONS[sections.length - 1]!, next: ['boss'] });
    nodes.push({ id: 'boss', layer: layers, col: MIDDLE, type: 'boss', next: [] });
    if (min >= lo && max <= hi && nodes.some((n) => n.type === 'elite')) return { layers, cols: COLS, nodes, sections: [...sections] };
  }
  throw new Error('Expedition: Der Plan lässt keine faire Karte zu.');
}

const stationId = (layer: number): string => `n${layer}`;

function fairSection(s: HasRng, from: number, depth: number, k: number): { nodes: MapNode[]; min: number; max: number } {
  for (let i = 0; i < 2000; i++) {
    const nodes = draftSection(s, from, depth, k), f = fairFights(nodes);
    if (f) return { nodes, ...f };
  }
  throw new Error('Expedition: Ein Abschnitt lässt keine fairen Wege zu.');
}

/** Ein Abschnitt samt der Station davor, von der aus die Wege wieder auseinandergehen. */
function draftSection(s: HasRng, from: number, depth: number, k: number): MapNode[] {
  const { edges, used } = layRoutes(s, depth), after = STATIONS[k]!;
  const id = (i: number, col: number) => `n${from + i}_${col}`;
  const nodes: MapNode[] = k ? [{ id: stationId(from - 1), layer: from - 1, col: MIDDLE, type: STATIONS[k - 1]!, next: [...used[0]!].sort().map((col) => id(0, col)) }] : [];
  used.forEach((cols, i) => {
    for (const col of [...cols].sort()) {
      const next = i === depth - 1 ? [stationId(from + depth)] : [...edges[i]!].filter((e) => e.startsWith(`${col}>`)).map((e) => id(i + 1, Number(e.split('>')[1]))).sort();
      nodes.push({ id: id(i, col), layer: from + i, col, type: 'battle', next });
    }
  });
  for (const n of nodes) {
    if (n.layer === 0 || n.layer < from) continue;
    const last = n.layer === from + depth - 1;
    // Markt und Lager sind durch die Stationen sicher, dazwischen bleiben sie selten.
    n.type = rollType(s, nodes, n, {
      battle: 38,
      event: 26,
      shop: n.layer >= 2 && !(last && after === 'shop') ? 5 : 0,
      elite: n.layer >= 2 ? 16 : 0,
      rest: n.layer >= 3 && !(last && after === 'rest') ? 7 : 0,
    });
  }
  return nodes;
}

/**
 * Kämpfe auf dem leichtesten und dem vollsten Weg durch einen Abschnitt. `null`, wenn ein Weg unfair wäre:
 * zu viele Kämpfe in Folge, eine Elite ohne Ausweg, keine echte Wahl oder mehr als ein Kampf Unterschied.
 */
function fairFights(nodes: MapNode[]): { min: number; max: number } | null {
  const by = new Map(nodes.map((n) => [n.id, n]));
  const best = new Map<string, { min: number; max: number; row: number }>();
  let choice = false, min = Infinity, max = 0;
  // Die Orte liegen nach Ebenen sortiert, jeder Vorgänger ist also schon fertig gerechnet.
  for (const n of nodes) {
    const f = n.type === 'battle' || n.type === 'elite' ? 1 : 0, old = best.get(n.id) ?? { min: 0, max: 0, row: 0 };
    const here = { min: old.min + f, max: old.max + f, row: f ? old.row + 1 : 0 };
    if (here.row > MAX_STREAK) return null;
    const ahead = n.next.map((x) => by.get(x)).filter((x) => x !== undefined);
    if (ahead.length && ahead.every((x) => x.type === 'elite')) return null;
    if (new Set(ahead.map((x) => x.type)).size > 1) choice = true;
    for (const x of ahead) {
      const b = best.get(x.id);
      best.set(x.id, b ? { min: Math.min(b.min, here.min), max: Math.max(b.max, here.max), row: Math.max(b.row, here.row) } : here);
    }
    if (!ahead.length) { min = Math.min(min, here.min); max = Math.max(max, here.max); }
  }
  return choice && max - min <= 1 ? { min, max } : null;
}

/** In welchem Abschnitt liegt diese Ebene? Die Station gehört noch dazu, der Boss zum letzten. */
export function sectionAt(sections: number[], layer: number): number {
  let end = 0;
  for (let k = 0; k < sections.length; k++) if (layer < (end += sections[k]! + 1)) return k;
  return sections.length - 1;
}
