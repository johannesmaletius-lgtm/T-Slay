import roster from '../../docs/gameplay/hero-roster-v1.json';
import { altById, alternatives } from './alternatives';
import type { HeroDef, SkillDef } from '../core/types';

/** Einzige Quelle der Heldenwerte ist das gemeinsame Roster-JSON. */
export const heroes: HeroDef[] = roster.heroes as unknown as HeroDef[];
export const teamEnergy: number = roster.teamEnergyPerRound;
export const heroById: Record<string, HeroDef> = Object.fromEntries(heroes.map((h) => [h.id, h]));
export const skillById: Record<string, SkillDef> = Object.fromEntries([...heroes.flatMap((h) => h.skills), ...alternatives].map((s) => [s.id, s]));
export const ownerOf: Record<string, string> = Object.fromEntries([...heroes.flatMap((h) => h.skills.map((s) => [s.id, h.id])), ...alternatives.map((a) => [a.id, a.hero])]);
/** Die drei ausgerüsteten Fähigkeiten eines Helden in fester Reihenfolge. */
export const loadout = (heroId: string, learned: readonly string[] = []): SkillDef[] =>
  heroById[heroId]!.skills.map((s) => altById[learned.find((id) => altById[id]?.replaces === s.id) ?? ''] ?? s);
export const startTeam: string[] = ['kael', 'nyra', 'veyr', 'sera'];
