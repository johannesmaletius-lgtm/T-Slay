/** Gravuren: seltene Zusätze für eine einzelne Fähigkeit. Die Wirkung steckt in `core/battle.ts`. */
export type ModId = 'nachhall' | 'leicht' | 'rand';
export interface ModDef { id: ModId; name: string; text: string }

export const mods: ModDef[] = [
  { id: 'nachhall', name: 'Nachhall', text: 'Beim ersten Einsatz im Kampf sofort erneut bereit. Der zweite Einsatz kostet normal Energie.' },
  { id: 'leicht', name: 'Federleicht', text: 'Einmal pro Kampf kostet der erste Einsatz 1 Energie weniger.' },
  { id: 'rand', name: 'Randschutz', text: 'Beim Einsatz erhält der handelnde Held 2 Block.' },
];
export const modById: Record<string, ModDef> = Object.fromEntries(mods.map((m) => [m.id, m]));
