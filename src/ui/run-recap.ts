/** Beobachtete Beiträge aus dem beendeten Run, keine Rangliste der Nützlichkeit.
 *  Fähigkeiten werden nach ihrer stabilen ID gezählt, auch wenn sie verbessert oder getauscht wurden.
 */
import { ownerOf, skillById } from '../content/heroes';
import type { RunState } from '../core/run';

const count = (n: unknown): number => typeof n === 'number' && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;

export interface HeroRecap {
  id: string;
  damage: number;
  energyPercent: number | null;
  leader: boolean;
  favorite: { id: string; name: string; uses: number; tied: number } | null;
}

export function runRecap(r: Pick<RunState, 'team' | 'stats'>): HeroRecap[] {
  const { team, stats } = r;
  const total = team.reduce((sum, id) => sum + count(stats.energyByHero[id]), 0);
  const maxDamage = Math.max(0, ...team.map((id) => count(stats.damageByHero[id])));
  return [...team].reverse().map((id) => {
    const damage = count(stats.damageByHero[id]);
    const used = Object.entries(stats.usesBySkill)
      .filter(([s, n]) => Object.hasOwn(skillById, s) && ownerOf[s] === id && count(n) > 0)
      .map(([s, n]) => ({ id: s, name: skillById[s]!.name, uses: count(n) }))
      .sort((a, b) => b.uses - a.uses || a.id.localeCompare(b.id));
    const top = used[0];
    return {
      id, damage, energyPercent: total ? Math.round(100 * count(stats.energyByHero[id]) / total) : null,
      leader: maxDamage > 0 && damage === maxDamage,
      favorite: top ? { ...top, tied: used.filter((s) => s.uses === top.uses).length - 1 } : null,
    };
  });
}
