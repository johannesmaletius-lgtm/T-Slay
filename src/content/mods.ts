/** Gravuren: seltene Zusätze für eine einzelne Fähigkeit. Die Wirkung steckt in `core/battle.ts`. */
export type ModId = 'nachhall' | 'leicht' | 'rand';
export interface ModDef { id: ModId; name: string; text: string }

export const mods: ModDef[] = [
  { id: 'nachhall', name: 'Nachhall', text: 'Nach dem ersten Einsatz im Kampf ist sie sofort wieder bereit.' },
  { id: 'leicht', name: 'Federleicht', text: 'Der erste Einsatz im Kampf kostet 1 Energie weniger.' },
  { id: 'rand', name: 'Randschutz', text: 'Wer sie einsetzt, erhält 2 Block.' },
];
export const modById: Record<string, ModDef> = Object.fromEntries(mods.map((m) => [m.id, m]));
