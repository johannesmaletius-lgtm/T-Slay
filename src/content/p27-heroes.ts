/**
 * Die vier Neuen aus P27. Rollen, Namen und Herkunft stammen von James (`docs/gameplay/p27-roles.json` auf seinem Branch),
 * Werte und B-Fassungen aus Runde 23 und 24. A ist die stärkere Zahl, B eine andere Spielweise.
 */
import type { HeroDef, UpgradeDef } from '../core/types';
import type { AltSkill } from './alternatives';

const dmg = (amount: number, more = {}) => ({ type: 'damage' as const, amount, direct: true, ...more });
const all = (amount: number, more = {}) => dmg(amount, { to: 'all-enemies', ...more });
const self = (amount: number) => ({ type: 'block' as const, amount, to: 'self' as const });
const block = (amount: number) => ({ type: 'block' as const, amount });
const bank = (amount: number) => ({ type: 'bankEnergy' as const, amount });
const drain = (amount: number, to: 'self' | 'lowest', chain?: number) => ({ type: 'drain' as const, amount, to, ...(chain && { chain }) });
const mark = { type: 'status' as const, statusId: 'marked', stacks: 1 };
const FIRST = { opener: 4 };

export const p27Heroes: HeroDef[] = [
  { id: 'orven', displayName: 'Orven', role: 'Abfangmaschine', origin: 'Bergungsroboter von einer eingestürzten Brücke auf Mareen', maxHp: 43, skills: [
    { id: 'orven_kern', name: 'Panzerkern', cost: 1, cooldown: 0, target: 'self', effects: [self(9)] },
    { id: 'orven_arm', name: 'Fangarm', cost: 1, cooldown: 1, target: 'living-ally', effects: [self(4), { type: 'intercept', mark: true }] },
    { id: 'orven_rad', name: 'Schwungrad', cost: 2, cooldown: 1, target: 'living-enemy', effects: [dmg(8), self(4)] },
  ] },
  { id: 'jarek', displayName: 'Jarek', role: 'Söldnerin', origin: 'Söldnerin, früher im Dienst von Haus Varr', maxHp: 29, skills: [
    { id: 'jarek_salve', name: 'Doppelsichel', cost: 1, cooldown: 0, target: 'living-enemy', effects: [dmg(3, FIRST), dmg(3)] },
    { id: 'jarek_streu', name: 'Sichelbogen', cost: 2, cooldown: 1, target: 'self', effects: [all(6, FIRST)] },
    { id: 'jarek_voll', name: 'Vollzug', cost: 3, cooldown: 1, target: 'living-enemy', effects: [{ type: 'recoil', amount: 3 }, dmg(22, FIRST)] },
  ] },
  { id: 'miren', displayName: 'Miren', role: 'Lebensräuber', origin: 'Vierbeiniges Wesen aus der Wildnis von Sahr', maxHp: 28, skills: [
    { id: 'miren_rudel', name: 'Rudelbiss', cost: 1, cooldown: 0, target: 'living-enemy', effects: [dmg(4), drain(2, 'lowest')] },
    { id: 'miren_haut', name: 'Häutung', cost: 1, cooldown: 1, target: 'living-enemy', effects: [dmg(3), drain(3, 'self'), self(4)] },
    { id: 'miren_nacht', name: 'Nachtjagd', cost: 2, cooldown: 1, target: 'living-enemy', effects: [dmg(9), drain(4, 'lowest')] },
  ] },
  { id: 'neris', displayName: 'Neris', role: 'Wasserhändlerin', origin: 'Karawanentechnikerin der Drakaren', maxHp: 28, skills: [
    { id: 'neris_kond', name: 'Kondensator', cost: 1, cooldown: 1, maxUsesPerBattle: 2, target: 'living-ally', effects: [block(5), bank(1)] },
    { id: 'neris_druck', name: 'Druckstrahl', cost: 1, cooldown: 0, target: 'living-enemy', effects: [dmg(5), { type: 'salvage', amount: 2 }] },
    { id: 'neris_ventil', name: 'Ventilstoß', cost: 2, cooldown: 1, target: 'living-enemy', effects: [dmg(9), bank(1)] },
  ] },
];

export const p27Alternatives: AltSkill[] = [
  { id: 'orven_feder', hero: 'orven', replaces: 'orven_kern', name: 'Stahlfeder', cost: 1, cooldown: 0, target: 'self', effects: [block(7), { type: 'brace', amount: 5 }] },
  { id: 'orven_kran', hero: 'orven', replaces: 'orven_arm', name: 'Notkran', cost: 1, cooldown: 2, maxUsesPerBattle: 2, target: 'living-ally', effects: [self(10), { type: 'intercept' }] },
  { id: 'orven_kolben', hero: 'orven', replaces: 'orven_rad', name: 'Presskolben', cost: 1, cooldown: 0, target: 'living-enemy', effects: [dmg(4), self(3)] },
  { id: 'jarek_lauf', hero: 'jarek', replaces: 'jarek_salve', name: 'Laufschnitt', cost: 1, cooldown: 0, target: 'living-enemy', effects: [dmg(4, FIRST), self(3)] },
  { id: 'jarek_sturm', hero: 'jarek', replaces: 'jarek_streu', name: 'Sturmreihe', cost: 3, cooldown: 1, target: 'self', effects: [all(9, FIRST)] },
  { id: 'jarek_duell', hero: 'jarek', replaces: 'jarek_voll', name: 'Duell', cost: 2, cooldown: 0, target: 'living-enemy', effects: [dmg(12, FIRST)] },
  { id: 'miren_riss', hero: 'miren', replaces: 'miren_rudel', name: 'Risszahn', cost: 1, cooldown: 0, target: 'living-enemy', effects: [{ type: 'removeBlock', amount: 3 }, dmg(3), drain(2, 'lowest')] },
  { id: 'miren_schleier', hero: 'miren', replaces: 'miren_haut', name: 'Fellschirm', cost: 1, cooldown: 0, target: 'living-ally', effects: [block(5), self(2)] },
  { id: 'miren_splitter', hero: 'miren', replaces: 'miren_nacht', name: 'Splitterzahn', cost: 2, cooldown: 1, target: 'self', effects: [all(4), drain(4, 'lowest')] },
  { id: 'neris_spule', hero: 'neris', replaces: 'neris_kond', name: 'Feldspule', cost: 1, cooldown: 2, maxUsesPerBattle: 2, target: 'living-ally', effects: [{ type: 'rally', amount: 4 }, bank(1)] },
  { id: 'neris_schnitt', hero: 'neris', replaces: 'neris_druck', name: 'Wasserschnitt', cost: 1, cooldown: 0, target: 'living-enemy', effects: [{ type: 'removeBlock', amount: 4 }, dmg(5)] },
  { id: 'neris_pumpe', hero: 'neris', replaces: 'neris_ventil', name: 'Vorschuss', cost: 0, cooldown: 2, maxUsesPerBattle: 2, target: 'self', effects: [{ type: 'energy', amount: 2 }, { type: 'debt', amount: 2 }, self(3)] },
];

const u = (skillId: string, variant: 'a' | 'b', name: string, text: string, patch: UpgradeDef['patch']): UpgradeDef => ({ id: `${skillId}_${variant}`, skillId, variant, name, text, patch });

export const p27Upgrades: UpgradeDef[] = [
  u('orven_kern', 'a', 'Doppelte Platte', '12 statt 9 Block.', { effects: [self(12)] }),
  u('orven_kern', 'b', 'Standfest', 'Hält der Block einen Angriff ganz auf, verliert der Angreifer 5 LP.', { effects: [self(9), { type: 'stand', amount: 5 }] }),
  u('orven_arm', 'a', 'Starker Arm', '8 statt 4 eigener Block.', { effects: [self(8), { type: 'intercept', mark: true }] }),
  u('orven_arm', 'b', 'Greifer', 'Jede Runde bereit.', { cooldown: 0 }),
  u('orven_rad', 'a', 'Schwere Scheibe', '12 statt 8 Schaden.', { effects: [dmg(12), self(4)] }),
  u('orven_rad', 'b', 'Ausfall', '6 Schaden. Hat Orven gerade abgefangen, 14.', { effects: [dmg(6, { afterGuard: 8 }), self(4)] }),
  u('orven_feder', 'a', 'Gehärtete Feder', '10 statt 7 Block.', { effects: [block(10), { type: 'brace', amount: 5 }] }),
  u('orven_feder', 'b', 'Rückschnellen', 'Der Konter macht +10 statt +5 Schaden.', { effects: [block(7), { type: 'brace', amount: 10 }] }),
  u('orven_kran', 'a', 'Großer Kran', '14 statt 10 eigener Block.', { effects: [self(14), { type: 'intercept' }] }),
  u('orven_kran', 'b', 'Dritter Haken', 'Dreimal je Kampf einsetzbar.', { maxUsesPerBattle: 3 }),
  u('orven_kolben', 'a', 'Voller Druck', '7 statt 4 Schaden.', { effects: [dmg(7), self(3)] }),
  u('orven_kolben', 'b', 'Aufbrechen', 'Entfernt zuerst 4 Block.', { effects: [{ type: 'removeBlock', amount: 4 }, dmg(4), self(3)] }),

  u('jarek_salve', 'a', 'Scharfe Sicheln', 'Zwei Treffer mit je 4 Schaden und +1 Erstschlag.', { effects: [dmg(4, { opener: 5 }), dmg(4)] }),
  u('jarek_salve', 'b', 'Nachsetzen', 'Kette +5 statt Erstschlag.', { effects: [dmg(3, { chain: 5 }), dmg(3)] }),
  u('jarek_streu', 'a', 'Weiter Bogen', '9 statt 6 Schaden an allen Gegnern.', { effects: [all(9, FIRST)] }),
  u('jarek_streu', 'b', 'Kurzer Bogen', 'Kostet nur 1 Energie, dafür 3 Schaden.', { cost: 1, effects: [all(3, FIRST)] }),
  u('jarek_voll', 'a', 'Voller Schwung', '28 statt 22 Schaden.', { effects: [{ type: 'recoil', amount: 3 }, dmg(28, FIRST)] }),
  u('jarek_voll', 'b', 'Kopfgeld', 'Fällt das Ziel, bekommt Jarek ihre LP zurück.', { effects: [{ type: 'recoil', amount: 3, refund: true }, dmg(22, FIRST)] }),
  u('jarek_lauf', 'a', 'Langer Schritt', '7 statt 4 Schaden.', { effects: [dmg(7, FIRST), self(3)] }),
  u('jarek_lauf', 'b', 'Aus der Deckung', '6 statt 3 eigener Block.', { effects: [dmg(4, FIRST), self(6)] }),
  u('jarek_sturm', 'a', 'Zweite Reihe', '13 statt 9 Schaden an allen Gegnern.', { effects: [all(13, FIRST)] }),
  u('jarek_sturm', 'b', 'Durchbruch', 'Je gefallenem Gegner 1 Energie zurück.', { effects: [all(9, { ...FIRST, killEnergy: 1 })] }),
  u('jarek_duell', 'a', 'Offene Klinge', '16 statt 12 Schaden.', { effects: [dmg(16, FIRST)] }),
  u('jarek_duell', 'b', 'Letztes Wort', '+7 Schaden bei höchstens einem Drittel LP.', { effects: [dmg(12, { ...FIRST, execute: 7 })] }),

  u('miren_rudel', 'a', 'Starker Kiefer', '6 statt 4 Schaden.', { effects: [dmg(6), drain(2, 'lowest')] }),
  u('miren_rudel', 'b', 'Meute', 'Kette +1. Nach einem Verbündeten entzieht Miren 2 LP mehr.', { effects: [dmg(4, { chain: 1 }), drain(2, 'lowest', 2)] }),
  u('miren_haut', 'a', 'Zweite Haut', '7 statt 4 eigener Block.', { effects: [dmg(3), drain(3, 'self'), self(7)] }),
  u('miren_haut', 'b', 'Beutespur', 'Trifft danach ein anderer Held das Ziel, heilt das den Schwächsten um bis zu 3 LP.', { effects: [dmg(3), drain(3, 'self'), self(4), { type: 'trail', amount: 3 }] }),
  u('miren_nacht', 'a', 'Blutmond', '13 statt 9 Schaden.', { effects: [dmg(13), drain(4, 'lowest')] }),
  u('miren_nacht', 'b', 'Witterung', 'Nutzt eine Marke, ohne sie zu verbrauchen.', { effects: [dmg(9, { keepMark: true }), drain(4, 'lowest')] }),
  u('miren_riss', 'a', 'Tiefer Riss', 'Entfernt 6 Block, dann 4 Schaden.', { effects: [{ type: 'removeBlock', amount: 6 }, dmg(4), drain(2, 'lowest')] }),
  u('miren_riss', 'b', 'Fährte legen', 'Das Ziel ist danach markiert.', { effects: [{ type: 'removeBlock', amount: 3 }, dmg(3), drain(2, 'lowest'), mark] }),
  u('miren_schleier', 'a', 'Dichtes Fell', '8 statt 5 Block.', { effects: [block(8), self(2)] }),
  u('miren_schleier', 'b', 'Nestwärme', 'Das Ziel heilt nächste Runde 2 LP.', { effects: [block(5), self(2), { type: 'renew', amount: 2 }] }),
  u('miren_splitter', 'a', 'Splitterregen', '6 statt 4 Schaden an allen Gegnern.', { effects: [all(6), drain(4, 'lowest')] }),
  u('miren_splitter', 'b', 'Rudelruf', 'Markiert danach alle Gegner.', { effects: [all(4), drain(4, 'lowest'), { ...mark, to: 'all-enemies' }] }),

  u('neris_kond', 'a', 'Großer Speicher', '9 statt 5 Block.', { effects: [block(9), bank(1)] }),
  u('neris_kond', 'b', 'Alles auf morgen', 'Speichert 2 Energie, gibt aber keinen Block.', { effects: [bank(2)] }),
  u('neris_druck', 'a', 'Hochdruck', '7 statt 5 Schaden.', { effects: [dmg(7), { type: 'salvage', amount: 2 }] }),
  u('neris_druck', 'b', 'Pfand', '6 Schaden. Wasser gibt es nur für den letzten Treffer, dafür 3.', { effects: [dmg(6), { type: 'salvage', amount: 3, last: true }] }),
  u('neris_ventil', 'a', 'Starker Stoß', '13 statt 9 Schaden.', { effects: [dmg(13), bank(1)] }),
  u('neris_ventil', 'b', 'Überdruck', 'Verbraucht gespeicherte Energie für je +6 Schaden, statt zu speichern.', { effects: [dmg(9, { burst: 6 })] }),
  u('neris_spule', 'a', 'Starkes Feld', 'Der nächste Treffer macht +7 statt +4 Schaden.', { effects: [{ type: 'rally', amount: 7 }, bank(1)] }),
  u('neris_spule', 'b', 'Dritte Wicklung', 'Dreimal je Kampf einsetzbar.', { maxUsesPerBattle: 3 }),
  u('neris_schnitt', 'a', 'Feiner Strahl', '7 statt 5 Schaden.', { effects: [{ type: 'removeBlock', amount: 4 }, dmg(7)] }),
  u('neris_schnitt', 'b', 'Auffangen', 'Bringt zusätzlich 2 Wasser.', { effects: [{ type: 'removeBlock', amount: 4 }, dmg(5), { type: 'salvage', amount: 2 }] }),
  u('neris_pumpe', 'a', 'Sicherheit', '7 statt 3 eigener Block.', { effects: [{ type: 'energy', amount: 2 }, { type: 'debt', amount: 2 }, self(7)] }),
  u('neris_pumpe', 'b', 'Kulanz', 'Nächste Runde fehlt nur 1 Energie.', { effects: [{ type: 'energy', amount: 2 }, { type: 'debt', amount: 1 }, self(3)] }),
];
