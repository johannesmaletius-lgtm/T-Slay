import { enemyById } from '../src/content/enemies';
import { startTeam } from '../src/content/heroes';
import { createBattle } from '../src/core/battle';
import type { Trip } from '../src/core/coop';
import { newRun } from '../src/core/run';

/** Ein gemeinsamer Run, der gerade vor einem Kampf mit dem Startteam steht. */
export function duel(seed: number, guest: string[], foes = ['schildkommandant'], more: Partial<Parameters<typeof createBattle>[0]> = {}): Trip {
  const run = newRun({ seed: `koop-${seed}`, id: `koop-${seed}`, coop: true });
  run.battle = createBattle({ seed, team: startTeam, enemies: foes.map((id) => enemyById[id]!), ...more }).state;
  return { run: { ...run, screen: 'battle', battleTier: 'boss' }, guest, log: [] };
}

/** Was beim anderen ankommt. Der echte Dienst sortiert die Felder um, hier stehen sie verkehrt herum. */
export const delivered = (m: unknown): string => JSON.stringify(m, (_, v: unknown) => (typeof v === 'object' && v !== null && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).reverse()) : v));
