/** Fraktionsidentität – absichtlich nur Metadaten, keine passive Kampfregel. */
export const factions = {
  aster: { name: 'Haus Aster', short: 'Aster', identity: 'Formation · Schilde & Deckung', counter: 'Schutzlücken nutzen und Angreifer wechseln.' },
  zisternenbund: { name: 'Zisternenbund', short: 'Bund', identity: 'Durst · Tempo & Störung', counter: 'Störung abfangen, Wasserbeute bewusst priorisieren.' },
  varr: { name: 'Haus Varr', short: 'Varr', identity: 'Ätzspur · Wunden & Industrie', counter: 'LP-Treffer verhindern, Wunden reinigen.' },
  direktorat: { name: 'Direktorat', short: 'Direktorat', identity: 'Befehl · Bindung & Verstärkung', counter: 'Den angekündigten Befehl und seinen Urheber lesen.' },
  wildnis: { name: 'Wildnis', short: 'Wildnis', identity: 'Natur · Panzer & Flanken', counter: 'Individuelle Angriffsabsicht und Schwachstelle lesen.' },
} as const;

export type FactionId = keyof typeof factions;
export const factionByEnemy: Readonly<Record<string, FactionId>> = {
  hofgardist: 'aster', pikenier: 'aster', klippenwaechter: 'aster', schildkommandant: 'aster', wachposten: 'aster',
  staubreiter: 'zisternenbund', wasserdieb: 'zisternenbund', konvoidrohne: 'zisternenbund',
  nebellaeufer: 'varr', erntekoloss: 'varr', schichtlaeufer: 'varr', stanzdrohne: 'varr', lichtschneider: 'varr', arenachampion: 'varr',
  signaltraeger: 'direktorat', aufseher: 'direktorat', klammer: 'direktorat', direktor: 'direktorat',
  glasskorpion: 'wildnis', wuestenschatten_linke_klaue: 'wildnis', wuestenschatten_rechte_klaue: 'wildnis',
};
export const factionId = (enemyId: string): FactionId | undefined => factionByEnemy[enemyId];
export const factionFor = (enemyId: string) => {
  const id = factionId(enemyId);
  return id === undefined ? undefined : factions[id];
};
