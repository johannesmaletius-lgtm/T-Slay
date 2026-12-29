/** Gravuren: seltene Zusätze für eine einzelne Fähigkeit. Die Wirkung steckt in `core/battle.ts`. */
export type ModId = 'nachhall' | 'leicht' | 'rand' | 'tropfen' | 'zuender' | 'kennung' | 'schirm' | 'riss';
export interface ModDef { id: ModId; name: string; text: string }

export const mods: ModDef[] = [
  { id: 'nachhall', name: 'Nachhall', text: 'Beim ersten Einsatz im Kampf sofort erneut bereit. Der zweite Einsatz kostet normal Energie.' },
  { id: 'leicht', name: 'Federleicht', text: 'Einmal pro Kampf kostet der erste Einsatz 1 Energie weniger.' },
  { id: 'rand', name: 'Randschutz', text: 'Beim Einsatz erhält der handelnde Held 2 Block.' },
  { id: 'tropfen', name: 'Tropfen', text: 'Der erste Einsatz im Kampf heilt den schwächsten Helden um 3 LP.' },
  { id: 'zuender', name: 'Zünder', text: 'Der erste Einsatz im Kampf macht +4 Schaden.' },
  { id: 'kennung', name: 'Kennung', text: 'Der erste Einsatz im Kampf markiert das Ziel.' },
  { id: 'schirm', name: 'Schirm', text: 'Beim Einsatz erhält der schwächste Held 2 Block.' },
  { id: 'riss', name: 'Riss', text: 'Entfernt vor dem Treffer 3 Block vom Ziel.' },
];
export const modById: Record<string, ModDef> = Object.fromEntries(mods.map((m) => [m.id, m]));
