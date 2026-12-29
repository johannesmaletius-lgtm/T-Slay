import type { Effect } from '../core/types';

export interface ItemDef {
  id: string;
  name: string;
  text: string;
  price: number;
  target: 'hurt-ally' | 'team';
  effects: Effect[];
  /** Alle Gegner verlieren so viele LP, durch Block hindurch. Zählt nicht als Treffer eines Helden. */
  burn?: number;
}

/** So viel passt in den gemeinsamen Beutel, mit der Dritten Schlaufe eins mehr. */
export const BAG_SIZE = 2;

export const items: ItemDef[] = [
  { id: 'item_kondensat', name: 'Kondensat', text: 'Heilt einen lebenden, verletzten Helden um bis zu 6 LP.', price: 32, target: 'hurt-ally', effects: [{ type: 'heal', amount: 6 }] },
  { id: 'item_energiespeicher', name: 'Energiespeicher', text: 'Sofort +1 Energie für diese Runde.', price: 36, target: 'team', effects: [{ type: 'energy', amount: 1 }] },
  { id: 'item_schildkapsel', name: 'Schildkapsel', text: 'Jeder lebende Held erhält 5 Block.', price: 30, target: 'team', effects: [{ type: 'block', amount: 5 }] },
  { id: 'item_brandsatz', name: 'Brandsatz', text: 'Alle Gegner verlieren 5 LP, auch hinter Block.', price: 34, target: 'team', effects: [], burn: 5 },
  { id: 'item_blendpulver', name: 'Blendpulver', text: 'Markiert alle Gegner.', price: 32, target: 'team', effects: [{ type: 'status', statusId: 'marked', stacks: 1, to: 'all-enemies' }] },
  { id: 'item_rauchkapsel', name: 'Rauchkapsel', text: 'Alle Angriffe dieser Runde machen 3 Schaden weniger.', price: 34, target: 'team', effects: [{ type: 'reduceIntentDamage', amount: 3, sweepAmount: 3 }] },
  { id: 'item_klarsalz', name: 'Klarsalz', text: 'Entfernt alle negativen Zustände vom ganzen Team.', price: 28, target: 'team', effects: [{ type: 'cleanse', count: 4 }] },
  { id: 'item_saatkapsel', name: 'Saatkapsel', text: 'Nächste Runde erhält jeder lebende Held 6 Block.', price: 28, target: 'team', effects: [{ type: 'nextBlock', amount: 6 }] },
];
export const itemById: Record<string, ItemDef> = Object.fromEntries(items.map((x) => [x.id, x]));
