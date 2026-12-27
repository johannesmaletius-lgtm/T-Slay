import p15 from '../../docs/gameplay/p15-additions.json';
import { mareenNewFactions } from './roster-mareen';
import { sahrNewFactions } from './roster-sahr';

/** Fraktionsidentität – absichtlich nur Metadaten, keine passive Kampfregel. */
export const factions = {
  collas: { name: 'Haus Collas', short: 'Collas', identity: 'Formation · Schilde & Deckung', counter: 'Schutzlücken nutzen und Angreifer wechseln.' },
  drakaren: { name: 'Drakaren', short: 'Drakaren', identity: 'Durst · Tempo & Störung', counter: 'Störung abfangen, Wasserbeute bewusst priorisieren.' },
  varr: { name: 'Haus Varr', short: 'Varr', identity: 'Ätzspur · Wunden & Industrie', counter: 'LP-Treffer verhindern, Wunden reinigen.' },
  ozai: { name: 'Haus Ozai', short: 'Ozai', identity: 'Befehl · Bindung & Verstärkung', counter: 'Den angekündigten Befehl und seinen Urheber lesen.' },
  wildnis: { name: 'Wildnis', short: 'Wildnis', identity: 'Natur · Panzer & Flanken', counter: 'Individuelle Angriffsabsicht und Schwachstelle lesen.' },
  mutanten: { name: 'Mutanten', short: 'Mutanten', identity: 'Vorausberechnung · Muster & Ziele', counter: 'Energie auf mehrere Helden verteilen, das Ziel vorher decken.' },
  kraeuterfrauen: { name: 'Kräuterfrauen', short: 'Kräuterfrauen', identity: 'Regeneration · Einfluss & Pflege', counter: 'Die angekündigte Heilung mit Schaden abbrechen.' },
} as const;

export type FactionId = keyof typeof factions;
export const factionByEnemy: Readonly<Record<string, FactionId>> = {
  hofgardist: 'collas', pikenier: 'collas', klippenwaechter: 'collas', schildkommandant: 'collas', gezeitenrichter: 'collas', wachposten: 'collas',
  brutmeister: 'kraeuterfrauen', brutling: 'kraeuterfrauen', stimmweberin: 'mutanten', glasstachel: 'wildnis', eisenphoenix: 'varr', glutkern_kraft: 'varr', glutkern_schild: 'varr', druckorakel: 'ozai',
  staubreiter: 'drakaren', wasserdieb: 'drakaren', konvoidrohne: 'drakaren', nachruecker: 'drakaren',
  nebellaeufer: 'varr', erntekoloss: 'varr', schichtlaeufer: 'varr', stanzdrohne: 'varr', lichtschneider: 'varr', arenachampion: 'varr',
  signaltraeger: 'ozai', aufseher: 'ozai', klammer: 'ozai', direktor: 'ozai',
  glasskorpion: 'wildnis', wuestenschatten_linke_klaue: 'wildnis', wuestenschatten_rechte_klaue: 'wildnis',
  hafenbastion: 'collas', nebelschleuser: 'drakaren', siegelwache: 'ozai', samenhueterin: 'kraeuterfrauen',
  duenenlaeufer: 'drakaren', salzsammler: 'varr', sandglasmotte: 'wildnis', musterleser: 'mutanten',
  druckmeister: 'varr', vollstreckerin: 'ozai', relaiswaechter: 'wildnis',
  flutlotsin: 'drakaren', vordenker: 'mutanten', wurzelmutter: 'kraeuterfrauen', bluetenmotte: 'kraeuterfrauen',
  ...mareenNewFactions, ...sahrNewFactions,
  aetzwerfer: 'varr', nahtknacker: 'varr', leitungsdrohne: 'wildnis', pressenpanzer: 'varr', taktkommissar: 'ozai', kernmechanikerin: 'kraeuterfrauen',
};
/** Auch Helden kommen von irgendwo. Das Wappen gibt ihnen nichts. */
export const factionByHero: Readonly<Record<string, FactionId>> = { ...(p15.factions as Record<string, FactionId>), orven: 'collas', jarek: 'varr', miren: 'wildnis', neris: 'drakaren' };
export const factionId = (id: string): FactionId | undefined => factionByEnemy[id] ?? factionByHero[id];
export const factionFor = (enemyId: string) => {
  const id = factionId(enemyId);
  return id === undefined ? undefined : factions[id];
};
