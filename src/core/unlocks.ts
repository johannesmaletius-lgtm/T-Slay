/** Was ein gewonnener Run über ihn hinaus verändert. Reine Rechnung, gespeichert wird in `ui/meta.ts`. */
import { startTeam, unlockOrder } from '../content/heroes';
import { findAt, type Find } from '../content/unlocks';
import { unlockedBy, type RunState } from './run';

/** Der Teil des Fortschritts, den nur Siege ändern. */
export interface Standing {
  /** Ganz gewonnene Runs. Daran hängen Helden und Funde, deshalb braucht es keine eigene Liste und alte Stände gelten weiter. */
  wins: number;
  /** Höchster freigeschalteter Härtegrad. */
  unlocked: number;
  best: number;
  /** Kennung des letzten gezählten Siegs. */
  lastWin?: string | undefined;
}

export const openHeroes = (wins: number): string[] => [...startTeam, ...unlockOrder.slice(0, wins)];
/** Wie viele Siege bis zu diesem Helden noch fehlen. */
export const winsMissing = (heroId: string, wins: number): number => Math.max(0, unlockOrder.indexOf(heroId) + 1 - wins);

/** Runs von vor P15 haben keine Kennung. Ihr Seed ist zufällig und reicht dafür. */
const runId = (r: RunState): string => r.id ?? `alt/${r.mode ?? 'kurz'}/${r.difficulty}/${r.seed}`;

/** Wertet einen beendeten Run aus. Derselbe Sieg zählt nie zweimal, auch wenn der Stand nach dem Zählen noch einmal geladen wird. */
export function settle<T extends Standing>(m: T, r: RunState): { meta: T; grade: number | null; hero: string | null; find: Find | null } {
  if (r.screen !== 'won' || m.lastWin === runId(r)) return { meta: m, grade: null, hero: null, find: null };
  const grade = unlockedBy(r, m.unlocked);
  return {
    meta: { ...m, wins: m.wins + 1, unlocked: grade ?? m.unlocked, best: Math.max(m.best, r.difficulty), lastWin: runId(r) },
    grade, hero: unlockOrder[m.wins] ?? null, find: findAt(m.wins + 1),
  };
}

/** Stellt einen Helden auf diesen Platz. Steht er schon woanders, tauschen die beiden, so bleiben es immer vier verschiedene. */
export function placeHero(team: readonly string[], slot: number, heroId: string): string[] {
  const from = team.indexOf(heroId);
  return team.map((id, i) => (i === slot ? heroId : i === from ? team[slot]! : id));
}
