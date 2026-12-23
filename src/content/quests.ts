import type { BattleState } from '../core/types';
import type { Tier } from './worlds';

/** Nebenaufgaben: eine je Welt, ohne Nachteil. Wer sie erfüllt, darf eine Fähigkeit gravieren. */
export interface QuestDef {
  id: string;
  text: string;
  goal: number;
  /** Zählt dieser gewonnene Kampf? `water` ist der Vorrat danach. */
  counts(b: BattleState, tier: Tier, water: number): boolean;
}

export const quests: QuestDef[] = [
  { id: 'unversehrt', text: 'Gewinnt gegen eine Elite, ohne dass jemand fällt', goal: 1, counts: (b, tier) => tier === 'elite' && b.heroes.every((h) => h.hp > 0) },
  { id: 'zuegig', text: 'Gewinnt zwei Kämpfe in höchstens drei Runden', goal: 2, counts: (b) => b.round <= 3 },
  { id: 'alle_vier', text: 'Gewinnt zwei Kämpfe, in denen jeder Held Schaden macht', goal: 2, counts: (b) => b.heroes.every((h) => (b.stats.damageByHero[h.uid] ?? 0) > 0) },
  { id: 'vorrat', text: 'Habt nach einem Sieg 110 Wasser', goal: 1, counts: (_b, _tier, water) => water >= 110 },
];
export const questById: Record<string, QuestDef> = Object.fromEntries(quests.map((q) => [q.id, q]));
