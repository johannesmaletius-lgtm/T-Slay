import type { ShopItem } from '../core/run';

export type ShelfId = 'finds' | 'skills' | 'supplies';
/** Die drei Reiter im Markt. */
export const shelves: { id: ShelfId; name: string; kinds: ShopItem['kind'][] }[] = [
  { id: 'finds', name: 'Fundstücke', kinds: ['relic'] },
  { id: 'skills', name: 'Techniken', kinds: ['upgrade', 'master', 'skill'] },
  { id: 'supplies', name: 'Versorgung', kinds: ['item', 'heal'] },
];
export const shelfOf = (x: ShopItem) => shelves.find((s) => s.kinds.includes(x.kind))!;

/** Was zuerst offen liegt: Fundstücke, solange ihr euch eins leisten könnt, sonst das Regal mit dem günstigsten Stück. */
export function firstShelf(stock: ShopItem[], water: number): ShelfId {
  const open = stock.filter((x) => !x.sold).sort((a, b) => a.price - b.price);
  const find = open.find((x) => x.kind === 'relic' && x.price <= water) ?? open[0];
  return find ? shelfOf(find).id : 'finds';
}
