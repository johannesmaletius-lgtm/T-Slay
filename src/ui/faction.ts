import { factionId, factions, type FactionId } from '../content/factions';
import aster from '../../design-assets/p6-james-factions/emblems/aster.svg?raw';
import zisternenbund from '../../design-assets/p6-james-factions/emblems/zisternenbund.svg?raw';
import varr from '../../design-assets/p6-james-factions/emblems/varr.svg?raw';
import direktorat from '../../design-assets/p6-james-factions/emblems/direktorat.svg?raw';
import wildnis from '../../design-assets/p6-james-factions/emblems/wildnis.svg?raw';
import { h } from './dom';
const symbols: Record<FactionId, string> = { aster, zisternenbund, varr, direktorat, wildnis };
/** Die Wappen beschreiben Zugehörigkeit; niemals selbst Kampfeffekte auslösen. */
export function factionBadge(enemyId: string, full = false): HTMLElement | null {
  const id = factionId(enemyId);
  if (!id) return null;
  const f = factions[id];
  return h('span.faction-badge', { 'data-faction': id, title: `${f.name} · ${f.identity}`, 'aria-hidden': full ? undefined : true },
    h('i.faction-emblem', { html: symbols[id], 'aria-hidden': true }),
    full ? h('span.faction-caption', h('b', f.name), h('small', f.identity)) : null);
}
