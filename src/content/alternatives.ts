import p15 from '../../docs/gameplay/p15-additions.json';
import type { SkillDef } from '../core/types';
import { p27Alternatives } from './p27-heroes';

/** Lernbare Fähigkeiten. Jede ersetzt genau einen Platz des Startsets, ein vierter Platz entsteht nie. */
export interface AltSkill extends SkillDef { hero: string; replaces: string }

const dmg = (amount: number, more = {}) => ({ type: 'damage' as const, amount, direct: true, ...more });

export const alternatives: AltSkill[] = [
  { id: 'kael_standhalten', hero: 'kael', replaces: 'kael_cover', name: 'Standhalten', cost: 1, cooldown: 1, target: 'living-ally', effects: [{ type: 'block', amount: 6 }, { type: 'brace', amount: 7 }] },
  { id: 'nyra_sandlaeuferin', hero: 'nyra', replaces: 'nyra_cut', name: 'Sandläuferin', cost: 1, cooldown: 0, target: 'living-enemy', effects: [dmg(5, { chain: 3 })] },
  { id: 'veyr_vorahnung', hero: 'veyr', replaces: 'veyr_fragment', name: 'Vorahnung', cost: 1, cooldown: 1, target: 'living-enemy', effects: [{ type: 'status', statusId: 'marked', stacks: 1 }, { type: 'foresee' }] },
  { id: 'sera_kondensat', hero: 'sera', replaces: 'sera_reserve', name: 'Auswaschen', cost: 2, cooldown: 2, target: 'living-ally', maxUsesPerBattle: 2, effects: [{ type: 'heal', amount: 4, afflicted: 5 }, { type: 'cleanse', count: 1 }] },
  { id: 'zahir_klonschlag', hero: 'zahir', replaces: 'zahir_eidklinge', name: 'Klonschlag', cost: 2, cooldown: 2, maxUsesPerBattle: 2, target: 'living-enemy', effects: [{ type: 'cloneHit' }] },
  { id: 'kael_betaeubung', hero: 'kael', replaces: 'kael_breach', name: 'Betäubungsschlag', cost: 2, cooldown: 3, maxUsesPerBattle: 2, target: 'living-enemy', effects: [dmg(4), { type: 'stun' }] },
  { id: 'nyra_schlafpfeil', hero: 'nyra', replaces: 'nyra_flurry', name: 'Schlafpfeil', cost: 4, cooldown: 3, maxUsesPerBattle: 1, target: 'living-enemy', effects: [{ type: 'sleep' }] },
  { id: 'sera_stromernte', hero: 'sera', replaces: 'sera_pulse', name: 'Stromernte', cost: 1, cooldown: 0, target: 'living-enemy', effects: [dmg(2), { type: 'energy', amount: 1 }] },
  { id: 'sera_energiesaat', hero: 'sera', replaces: 'sera_clean', name: 'Energiesaat', cost: 2, cooldown: 2, target: 'living-enemy', effects: [dmg(2), { type: 'bankEnergy', amount: 2 }] },
  { id: 'talia_lebensband', hero: 'talia', replaces: 'talia_heilkranz', name: 'Lebensband', cost: 1, cooldown: 1, target: 'living-ally', effects: [{ type: 'shareLife', amount: 6 }] },
  ...(p15.newAlternatives as unknown as AltSkill[]),
  { id: 'nyra_duenengleiter', hero: 'nyra', replaces: 'nyra_trail', name: 'Dünengleiter', cost: 2, cooldown: 2, maxUsesPerBattle: 2, target: 'self', effects: [{ type: 'flight' }] },
  { id: 'veyr_camouflage', hero: 'veyr', replaces: 'veyr_disrupt', name: 'Camouflage-Mantel', cost: 2, cooldown: 3, maxUsesPerBattle: 1, target: 'self', effects: [{ type: 'cloak' }] },
  ...p27Alternatives,
];
export const altById: Record<string, AltSkill> = Object.fromEntries(alternatives.map((a) => [a.id, a]));
