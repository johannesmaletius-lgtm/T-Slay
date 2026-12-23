import p15 from '../../docs/gameplay/p15-additions.json';
import type { SkillDef } from '../core/types';

/** Lernbare Fähigkeiten. Jede ersetzt genau einen Platz des Startsets, ein vierter Platz entsteht nie. */
export interface AltSkill extends SkillDef { hero: string; replaces: string }

const dmg = (amount: number, more = {}) => ({ type: 'damage' as const, amount, direct: true, ...more });

export const alternatives: AltSkill[] = [
  { id: 'kael_standhalten', hero: 'kael', replaces: 'kael_cover', name: 'Standhalten', cost: 1, cooldown: 1, target: 'living-ally', effects: [{ type: 'block', amount: 6 }, { type: 'brace', amount: 4 }] },
  { id: 'nyra_sandlaeuferin', hero: 'nyra', replaces: 'nyra_cut', name: 'Sandläuferin', cost: 1, cooldown: 0, target: 'living-enemy', effects: [dmg(5, { chain: 3 })] },
  { id: 'veyr_vorahnung', hero: 'veyr', replaces: 'veyr_fragment', name: 'Vorahnung', cost: 1, cooldown: 1, target: 'living-enemy', effects: [{ type: 'status', statusId: 'marked', stacks: 1 }, { type: 'foresee' }] },
  { id: 'sera_kondensat', hero: 'sera', replaces: 'sera_reserve', name: 'Auswaschen', cost: 2, cooldown: 2, target: 'living-ally', maxUsesPerBattle: 2, effects: [{ type: 'heal', amount: 3, afflicted: 3 }, { type: 'cleanse', count: 1 }] },
  ...(p15.newAlternatives as unknown as AltSkill[]),
];
export const altById: Record<string, AltSkill> = Object.fromEntries(alternatives.map((a) => [a.id, a]));
