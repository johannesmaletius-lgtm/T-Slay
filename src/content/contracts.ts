/** Verträge: einer je Welt, freiwillig, immer mit Preis. Die Wirkung steckt in `core/run.ts`. */
export interface ContractDef { id: 'ozai' | 'drakaren' | 'collas' | 'varr'; name: string; gain: string; price: string }

export const contracts: ContractDef[] = [
  { id: 'ozai', name: 'Eid', gain: 'Jeder Kampf beginnt mit +1 Energie in Runde 1.', price: 'Ruhen heilt 5 Prozentpunkte weniger (35 % → 30 %, ab Härtegrad 2: 25 % → 20 %).' },
  { id: 'drakaren', name: 'Dürre', gain: 'Elitesieg: +15 Wasser.', price: 'Normaler Sieg: −5 Wasser. Bosse unverändert.' },
  { id: 'collas', name: 'Formation', gain: 'Alle Helden starten mit 4 Block.', price: 'Marktpreise +10 %.' },
  { id: 'varr', name: 'Akkord', gain: 'Nach Elitesiegen 2 Verbesserungen statt 1.', price: 'Gegner haben +8 % maximale LP.' },
];
export const contractById: Record<string, ContractDef> = Object.fromEntries(contracts.map((c) => [c.id, c]));
