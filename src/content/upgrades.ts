import p15 from '../../docs/gameplay/p15-additions.json';
import type { UpgradeDef } from '../core/types';
import { p27Upgrades } from './p27-heroes';

const u = (skillId: string, variant: 'a' | 'b', name: string, text: string, patch: UpgradeDef['patch']): UpgradeDef => ({
  id: `${skillId}_${variant}`, skillId, variant, name, text, patch,
});
const dmg = (amount: number, more = {}) => ({ type: 'damage' as const, amount, direct: true, ...more });

/** Zwei Varianten je Fähigkeit, pro Run nur eine davon. */
export const upgrades: UpgradeDef[] = [
  u('kael_breach', 'a', 'Rammstoß', 'Entfernt 8 Block, dann 6 Schaden plus bis zu 2 eigenen Block.', { effects: [{ type: 'removeBlock', amount: 8 }, dmg(6, { shieldSpend: 2 })] }),
  u('kael_breach', 'b', 'Gegenhalt', 'Kael erhält zusätzlich 4 Block.', { effects: [{ type: 'removeBlock', amount: 3 }, dmg(5, { shieldSpend: 2 }), { type: 'block', amount: 4, to: 'self' }] }),
  u('kael_cover', 'a', 'Schwerer Schild', '12 Block und ein Konter mit +3 Schaden.', { effects: [{ type: 'block', amount: 12 }, { type: 'brace', amount: 3 }] }),
  u('kael_cover', 'b', 'Stehende Wache', '7 Block und Konter, dafür jede Runde bereit.', { cooldown: 0, effects: [{ type: 'block', amount: 7 }, { type: 'brace', amount: 3 }] }),
  u('kael_bastion', 'a', 'Vorposten', 'Kostet nur 1 Energie, 3 Block für alle.', { cost: 1, effects: [{ type: 'block', amount: 3 }] }),
  u('kael_bastion', 'b', 'Zitadelle', '7 Block für alle.', { effects: [{ type: 'block', amount: 7 }] }),

  u('nyra_cut', 'a', 'Scharfer Grat', '9 Schaden, mit Kette +1.', { effects: [dmg(9, { chain: 1 })] }),
  u('nyra_cut', 'b', 'Seitschritt', 'Nyra erhält zusätzlich 4 Block.', { effects: [dmg(6, { chain: 1 }), { type: 'block', amount: 4, to: 'self' }] }),
  u('nyra_trail', 'a', 'Tiefe Spur', '4 Schaden und Marke, jede Runde bereit.', { cooldown: 0, effects: [dmg(4), { type: 'status', statusId: 'marked', stacks: 1 }] }),
  u('nyra_trail', 'b', 'Nadelregen', 'Markiert alle Gegner.', { effects: [dmg(2), { type: 'status', statusId: 'marked', stacks: 1, to: 'all-enemies' }] }),
  u('nyra_flurry', 'a', 'Orkan', '16 Schaden, mit Kette und Ätzbruch.', { effects: [dmg(16, { execute: 3, chain: 2, rupture: 2 })] }),
  u('nyra_flurry', 'b', 'Sturmlauf', 'Besiegt sie das Ziel, kommen 2 Energie zurück.', { effects: [dmg(12, { killEnergy: 2, execute: 3, chain: 2, rupture: 2 })] }),

  u('veyr_fragment', 'a', 'Splitterfächer', '4 Schaden an allen Gegnern, die Marke bleibt.', { effects: [dmg(4, { to: 'all-enemies', keepMark: true })] }),
  u('veyr_fragment', 'b', 'Resonanz', '6 Schaden, die Marke bleibt.', { effects: [dmg(6, { keepMark: true })] }),
  u('veyr_disrupt', 'a', 'Rauschen', 'Angriff −9 (Fläche −5). Wunde und Störung entfallen.', { effects: [{ type: 'reduceIntentDamage', amount: 9, sweepAmount: 5, stripRider: true }, { type: 'foresee' }] }),
  u('veyr_disrupt', 'b', 'Rückkopplung', 'Angriff −5 und das Ziel ist markiert.', { effects: [{ type: 'reduceIntentDamage', amount: 5 }, { type: 'status', statusId: 'marked', stacks: 1 }, { type: 'foresee' }] }),
  u('veyr_redirect', 'a', 'Kurzer Weg', 'Kostet nur 1 Energie.', { cost: 1 }),
  u('veyr_redirect', 'b', 'Gegenimpuls', 'Der gewählte gegnerische Einzelangriff trifft vollständig seinen Angreifer statt das Team. Kostet 4 Energie.', { cost: 4, effects: [{ type: 'reflectIntent' }] }),

  u('sera_pulse', 'a', 'Druckwelle', '7 statt 4 Schaden.', { effects: [dmg(7), { type: 'block', amount: 3, to: 'lowest-ally' }] }),
  u('sera_pulse', 'b', 'Kreislauf', 'Wer die wenigsten LP hat, erhält 5 statt 3 Block.', { effects: [dmg(4), { type: 'block', amount: 5, to: 'lowest-ally' }] }),
  u('sera_clean', 'a', 'Quellwasser', '9 Block, entfernt alle negativen Zustände.', { effects: [{ type: 'block', amount: 9 }, { type: 'cleanse', count: 9 }] }),
  u('sera_clean', 'b', 'Kühlung', 'Verkürzt zusätzlich alle Abklingzeiten des Ziels um 1.', { effects: [{ type: 'block', amount: 6 }, { type: 'cleanse', count: 1 }, { type: 'reduceCooldown', amount: 1 }] }),
  u('sera_reserve', 'a', 'Tiefbrunnen', 'Heilt 12 statt 7 LP.', { effects: [{ type: 'heal', amount: 12 }] }),
  u('sera_reserve', 'b', 'Notration', 'Dreimal je Kampf einsetzbar und nur eine Runde Pause.', { maxUsesPerBattle: 3, cooldown: 1 }),

  u('kael_standhalten', 'a', 'Felswand', '9 statt 6 Block, Konter +7.', { effects: [{ type: 'block', amount: 9 }, { type: 'brace', amount: 7 }] }),
  u('kael_standhalten', 'b', 'Abrechnung', 'Der Konter macht +12 statt +7 Schaden.', { effects: [{ type: 'block', amount: 6 }, { type: 'brace', amount: 12 }] }),
  u('nyra_sandlaeuferin', 'a', 'Im Rudel', '+7 statt +3 Schaden, wenn das Ziel schon verletzt wurde.', { effects: [dmg(5, { chain: 7 })] }),
  u('nyra_sandlaeuferin', 'b', 'Windschatten', 'Nyra erhält zusätzlich 4 Block.', { effects: [dmg(5, { chain: 3 }), { type: 'block', amount: 4, to: 'self' }] }),
  u('veyr_vorahnung', 'a', 'Klarer Blick', 'Jede Runde bereit.', { cooldown: 0 }),
  u('veyr_vorahnung', 'b', 'Vorgriff', '3 Schaden, dann die Marke.', { effects: [dmg(3), { type: 'status', statusId: 'marked', stacks: 1 }, { type: 'foresee' }] }),
  u('sera_kondensat', 'a', 'Großer Tropfen', '6 LP, bei Wunde oder Störung 11.', { effects: [{ type: 'heal', amount: 6, afflicted: 5 }, { type: 'cleanse', count: 1 }] }),
  u('sera_kondensat', 'b', 'Leichte Hand', 'Kostet nur 1 Energie.', { cost: 1 }),
  u('nyra_duenengleiter', 'a', 'Leichtes Segel', 'Kostet nur 1 Energie.', { cost: 1 }),
  u('nyra_duenengleiter', 'b', 'Landepolster', 'Nyra erhält zusätzlich 3 Block.', { effects: [{ type: 'flight' }, { type: 'block', amount: 3, to: 'self' }] }),
  u('veyr_camouflage', 'a', 'Dünner Schleier', 'Kostet nur 1 Energie.', { cost: 1 }),
  u('veyr_camouflage', 'b', 'Ersatzschleier', 'Zweimal je Kampf einsetzbar.', { maxUsesPerBattle: 2 }),
  u('zahir_klonschlag', 'a', 'Kurzer Klonschlag', 'Kostet nur 1 Energie.', { cost: 1 }),
  u('zahir_klonschlag', 'b', 'Doppeltes Echo', 'Nur eine Runde Pause.', { cooldown: 1 }),
  u('kael_betaeubung', 'a', 'Schildknauf', '6 Schaden, Betäubung bei LP-Verlust.', { effects: [dmg(6), { type: 'stun' }] }),
  u('kael_betaeubung', 'b', 'Kurzer Hieb', 'Nur zwei Runden Pause.', { cooldown: 2 }),
  u('nyra_schlafpfeil', 'a', 'Leiser Pfeil', 'Kostet nur 3 Energie.', { cost: 3 }),
  u('nyra_schlafpfeil', 'b', 'Sicherer Abstand', 'Zusätzlich 4 eigener Block.', { effects: [{ type: 'sleep' }, { type: 'block', amount: 4, to: 'self' }] }),
  u('sera_stromernte', 'a', 'Stromstich', '4 Schaden, 1 Energie zurück.', { effects: [dmg(4), { type: 'energy', amount: 1 }] }),
  u('sera_stromernte', 'b', 'Kreislaufernte', 'Zusätzlich 3 eigener Block.', { effects: [dmg(2), { type: 'energy', amount: 1 }, { type: 'block', amount: 3, to: 'self' }] }),
  u('sera_energiesaat', 'a', 'Tiefe Saat', '4 Schaden, 2 Energie nächste Runde.', { effects: [dmg(4), { type: 'bankEnergy', amount: 2 }] }),
  u('sera_energiesaat', 'b', 'Schnelle Saat', 'Kostet nur 1 Energie.', { cost: 1 }),
  u('talia_lebensband', 'a', 'Lebensstrom', 'Überträgt bis zu 8 eigene LP.', { effects: [{ type: 'shareLife', amount: 8 }] }),
  u('talia_lebensband', 'b', 'Schnelles Band', 'Jede Runde bereit.', { cooldown: 0 }),
  ...(p15.newUpgrades as unknown as UpgradeDef[]).map((x) => ({ ...x, text: `${x.text}.` })),
  ...p27Upgrades,
];
export const upgradeById: Record<string, UpgradeDef> = Object.fromEntries(upgrades.map((x) => [x.id, x]));
