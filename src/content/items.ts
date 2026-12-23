import type { Effect } from '../core/types';

export interface ItemDef {
  id: string;
  name: string;
  text: string;
  price: number;
  target: 'hurt-ally' | 'team';
  effects: Effect[];
}

/** So viel passt in den gemeinsamen Beutel. */
export const BAG_SIZE = 2;

export const items: ItemDef[] = [
  { id: 'item_kondensat', name: 'Kondensat', text: 'Heilt einen lebenden, verletzten Helden um bis zu 6 LP.', price: 32, target: 'hurt-ally', effects: [{ type: 'heal', amount: 6 }] },
  { id: 'item_energiespeicher', name: 'Energiespeicher', text: 'Sofort +1 Energie für diese Runde.', price: 36, target: 'team', effects: [{ type: 'energy', amount: 1 }] },
  { id: 'item_schildkapsel', name: 'Schildkapsel', text: 'Jeder lebende Held erhält 5 Block.', price: 30, target: 'team', effects: [{ type: 'block', amount: 5 }] },
];
export const itemById: Record<string, ItemDef> = Object.fromEntries(items.map((x) => [x.id, x]));
