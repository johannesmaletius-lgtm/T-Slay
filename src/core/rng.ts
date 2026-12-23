/** Mulberry32 als reine Funktion: Zustand rein, Zufallszahl und neuer Zustand raus. */
export function nextRandom(state: number): [value: number, next: number] {
  const next = (state + 0x6d2b79f5) | 0;
  let t = next;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, next];
}

export interface HasRng {
  rng: number;
}

export function rand(s: HasRng): number {
  const [v, n] = nextRandom(s.rng);
  s.rng = n;
  return v;
}

export function randInt(s: HasRng, maxExclusive: number): number {
  return Math.floor(rand(s) * maxExclusive);
}

export function pick<T>(s: HasRng, list: readonly T[]): T {
  return list[randInt(s, list.length)]!;
}

export function shuffle<T>(s: HasRng, list: readonly T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(s, i + 1);
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

export function hashSeed(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h | 0;
}
