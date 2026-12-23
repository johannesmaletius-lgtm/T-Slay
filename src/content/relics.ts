export interface RelicDef {
  id: string;
  name: string;
  text: string;
}

/** Fundstücke wirken über feste Haken in `core/battle.ts` und `core/run.ts`. */
export const relics: RelicDef[] = [
  { id: 'windkompass', name: 'Windkompass', text: 'Runde 1 jedes Kampfes: +1 Energie.' },
  { id: 'schulterplatte', name: 'Alte Schulterplatte', text: 'Zu Kampfbeginn erhalten alle 4 Block.' },
  { id: 'korallfaden', name: 'Korallfaden', text: 'Der erste Treffer jedes Kampfes macht +5 Schaden.' },
  { id: 'messlinse', name: 'Messlinse', text: 'Zu Kampfbeginn ist der zäheste Gegner markiert.' },
  { id: 'tiefenflasche', name: 'Tiefenflasche', text: 'Nach jedem Sieg heilen alle 3 LP.' },
  { id: 'salzkristall', name: 'Salzkristall', text: 'Wunden kosten 1 statt 2 LP.' },
  { id: 'resonanzkern', name: 'Resonanzkern', text: 'Jede dritte Runde: +1 Energie.' },
  { id: 'sturmmantel', name: 'Sturmmantel', text: 'Bis zu 4 Block bleiben in der nächsten Runde stehen.' },
  { id: 'klingenoel', name: 'Klingenöl', text: 'Marken geben +7 statt +4 Schaden.' },
  { id: 'doppelschluessel', name: 'Doppelschlüssel', text: 'Handeln alle vier in einer Runde, bringt die nächste +1 Energie.' },
  { id: 'letzter_atem', name: 'Letzter Atem', text: 'Einmal je Kampf überlebt ein Held einen tödlichen Treffer mit 1 LP.' },
  { id: 'echoglocke', name: 'Echoglocke', text: 'Besiegt eine Fähigkeit einen Gegner, gibt es 1 Energie. Einmal pro Runde.' },
  { id: 'karawanenmarke', name: 'Karawanenmarke', text: 'Kämpfe bringen ein Drittel mehr Wasser.' },
  { id: 'taktgeber', name: 'Stiller Taktgeber', text: '1 ungenutzte Energie bleibt für die nächste Runde.' },
  { id: 'bruchstein', name: 'Bruchstein', text: 'Bricht eine Fähigkeit den ganzen Block eines Gegners, verliert er 4 LP.' },
  { id: 'wasserwaage', name: 'Wasserwaage', text: 'Zu Rundenbeginn erhält der schwächste Held 3 Block.' },
  { id: 'grauer_stern', name: 'Grauer Stern', text: 'Alle Helden haben 4 LP mehr.' },
  { id: 'kursbuch', name: 'Kursbuch', text: 'Am Lager habt ihr zwei Aktionen statt einer.' },
  { id: 'funkstoerer', name: 'Funkstörer', text: 'In Runde 1 machen alle Angriffe 3 Schaden weniger.' },
  { id: 'sandanker', name: 'Sandanker', text: 'Sturm trifft nur Gegner, der Takt verstärkt keine Angriffe.' },
  { id: 'schutzfuge', name: 'Schutzfuge', text: 'Bricht ein Angriff den Block eines Helden, erhält dieser nächste Runde 4 Block. Einmal pro Runde.' },
  { id: 'tropfenfaenger', name: 'Tropfenfänger', text: 'Stehen nach einem Sieg noch alle, gibt es 6 Wasser extra.' },
  { id: 'aetzschluessel', name: 'Ätzschlüssel', text: 'Wird eine Marke verbraucht, verliert das Ziel zuerst 4 Block.' },
  { id: 'eidring', name: 'Eidring', text: 'Handeln drei Helden in einer Runde, erhalten nächste Runde alle 2 Block.' },
];
export const relicById: Record<string, RelicDef> = Object.fromEntries(relics.map((r) => [r.id, r]));
