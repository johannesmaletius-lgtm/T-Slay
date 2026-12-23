/** Verträge: einer je Welt, freiwillig, immer mit Preis. Die Wirkung steckt in `core/run.ts`. */
export interface ContractDef { id: 'ozai' | 'drakaren' | 'collas' | 'varr'; name: string; gain: string; price: string }

export const contracts: ContractDef[] = [
  { id: 'ozai', name: 'Eid', gain: 'Runde 1 jedes Kampfes: +1 Energie.', price: 'Ruhen heilt 5 % weniger.' },
  { id: 'drakaren', name: 'Dürre', gain: 'Jeder Elitesieg: +15 Wasser.', price: 'Jeder normale Sieg: −5 Wasser.' },
  { id: 'collas', name: 'Formation', gain: 'Zu Kampfbeginn haben alle 4 Block.', price: 'Der Markt ist 10 % teurer.' },
  { id: 'varr', name: 'Akkord', gain: 'Nach Eliten zwei Verbesserungen statt einer.', price: 'Gegner haben 8 % mehr LP.' },
];
export const contractById: Record<string, ContractDef> = Object.fromEntries(contracts.map((c) => [c.id, c]));
