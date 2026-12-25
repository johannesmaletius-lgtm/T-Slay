/**
 * Segnungen: eine je Welt, freiwillig, immer mit Preis. Die Wirkung steckt in `core/run.ts`.
 * Vergeben werden sie von vier Hütern. Die IDs heißen weiter wie die Häuser, damit Spielstände und Seeds gültig bleiben.
 */
import type { WorldDef } from './worlds';

export interface ContractDef {
  id: 'ozai' | 'drakaren' | 'collas' | 'varr';
  name: string;
  title: string;
  /** Bild unter `guide/<guide>/figure`. */
  guide: string;
  line: string;
  gain: string;
  /** Aurens Preis hängt vom Run ab, siehe `blessingPrice`. */
  price: string;
}

export const contracts: ContractDef[] = [
  { id: 'ozai', name: 'Auren', title: 'Hüter der Morgenflamme', guide: 'auren', line: 'Ich gebe euch Kraft für den ersten Zug. Denkt daran, dass ihr euch danach am Lager weniger gut erholen werdet.', gain: 'Jeder Kampf beginnt mit +1 Energie in Runde 1.', price: 'Ruhen heilt 5 Prozentpunkte weniger.' },
  { id: 'drakaren', name: 'Nahara', title: 'Hüterin der Quellen', guide: 'nahara', line: 'Nach schweren Kämpfen gebe ich euch Wasser aus meinen Quellen. Bei leichten Siegen fällt eure Beute dafür kleiner aus.', gain: 'Elitesieg: +15 Wasser.', price: 'Normaler Sieg: −5 Wasser. Bosse unverändert.' },
  { id: 'collas', name: 'Tavren', title: 'Hüter der Schwelle', guide: 'tavren', line: 'Ich schütze euch zu Beginn jedes Kampfes. Dafür müsst ihr bei den Händlern etwas höhere Preise bezahlen.', gain: 'Alle Helden starten mit 4 Block.', price: 'Marktpreise +10 %.' },
  { id: 'varr', name: 'Vesha', title: 'Hüterin des Wandels', guide: 'vesha', line: 'Nach jedem Elitesieg könnt ihr mehr lernen als sonst. Doch auch eure Gegner werden zäher, wenn ich euch begleite.', gain: 'Nach Elitesiegen 2 Verbesserungen statt 1.', price: 'Gegner haben +8 % maximale LP.' },
];
export const contractById: Record<string, ContractDef> = Object.fromEntries(contracts.map((c) => [c.id, c]));

/** Wer nach dem Boss dankt: wer die Welt begleitet hat, sonst der Hüter dieser Welt. Reine Darstellung, ohne Würfel und ohne Wirkung. */
export const thanksFrom = (w: WorldDef, contract: string | null | undefined): { guardian: ContractDef; text: string } => ({ guardian: contractById[contract ?? ''] ?? contractById[w.thanks.by]!, text: w.thanks.text });
