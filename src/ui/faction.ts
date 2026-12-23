import { factionId, factions, type FactionId } from '../content/factions';
import collas from '../../design-assets/p6-james-factions/emblems/collas.svg?raw';
import drakaren from '../../design-assets/p6-james-factions/emblems/drakaren.svg?raw';
import varr from '../../design-assets/p6-james-factions/emblems/varr.svg?raw';
import ozai from '../../design-assets/p6-james-factions/emblems/ozai.svg?raw';
import wildnis from '../../design-assets/p6-james-factions/emblems/wildnis.svg?raw';
import mutanten from '../../design-assets/p6-james-factions/emblems/mutanten.svg?raw';
import kraeuterfrauen from '../../design-assets/p6-james-factions/emblems/kraeuterfrauen.svg?raw';
import { h } from './dom';
import { help } from './context-help';
const symbols: Record<FactionId, string> = { collas, drakaren, varr, ozai, wildnis, mutanten, kraeuterfrauen };
/** Die Wappen beschreiben Zugehörigkeit; niemals selbst Kampfeffekte auslösen. */
export const factionEmblem = (id: FactionId): HTMLElement => h('i.faction-emblem', { html: symbols[id], 'aria-hidden': true });
export function factionBadge(enemyId: string, full = false): HTMLElement | null {
  const id = factionId(enemyId);
  if (!id) return null;
  const f = factions[id];
  return h('span.faction-badge', { 'data-faction': id, ...help(f.name, f.identity + '. ' + f.counter + ' Das Wappen zeigt die Zugehörigkeit, verleiht aber allein keine Kampfeffekte.', true), title: `${f.name} · ${f.identity}`, 'aria-hidden': full ? undefined : true },
    factionEmblem(id),
    full ? h('span.faction-caption', h('b', f.name), h('small', f.identity)) : null);
}
