/** Was Sieg 9 bis 20 öffnet, je Sieg ein Fund. Die acht davor gehören den Helden (`unlockOrder` in `heroes.ts`). */
import { unlockOrder } from './heroes';

export type FindKind = 'relic' | 'mod' | 'item';
export interface Find { kind: FindKind; id: string }

export const findOrder: Find[] = [
  { kind: 'relic', id: 'mauerkrone' },
  { kind: 'item', id: 'item_blendpulver' },
  { kind: 'relic', id: 'blendglas' },
  { kind: 'mod', id: 'kennung' },
  { kind: 'relic', id: 'wellenbrecher' },
  { kind: 'relic', id: 'gruenspan' },
  { kind: 'item', id: 'item_rauchkapsel' },
  { kind: 'relic', id: 'hammerkopf' },
  { kind: 'relic', id: 'schlaufe' },
  { kind: 'mod', id: 'riss' },
  { kind: 'relic', id: 'zweitfeder' },
  { kind: 'relic', id: 'jagdhorn' },
];

/** Mit welchem Sieg sich dieser Fund öffnet. 0 heißt: von Anfang an dabei. */
export const findWin = (id: string): number => { const i = findOrder.findIndex((x) => x.id === id); return i < 0 ? 0 : unlockOrder.length + i + 1; };
export const findOpen = (id: string, wins: number): boolean => findWin(id) <= wins;
/** Was genau dieser Sieg öffnet. */
export const findAt = (win: number): Find | null => findOrder[win - unlockOrder.length - 1] ?? null;
/** Ab diesem Sieg ist alles offen. */
export const lastUnlock = unlockOrder.length + findOrder.length;
