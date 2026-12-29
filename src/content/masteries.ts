/**
 * Meisterungen: die zweite Stufe einer schon verbesserten Technik. Sie bauen auf der gewählten Fassung auf und gelten für alle Helden gleich,
 * nur welche zwei zur Wahl stehen, hängt an Technik und Held. Was sich ändert, liest die Oberfläche aus den Werten ab.
 */
import type { Effect, MasterId, SkillDef } from '../core/types';

export const masterName: Record<MasterId, string> = {
  kern: 'Steigerung', deckung: 'Deckung', eile: 'Eile', leicht: 'Leichtigkeit', reserve: 'Reserve',
  faehrte: 'Fährte', bruch: 'Schildbruch', klaerung: 'Klärung', vorsorge: 'Vorsorge', hieb: 'Nachstoß',
};
const ids = Object.keys(masterName) as MasterId[];
export const isMaster = (x: unknown): x is MasterId => ids.includes(x as MasterId);

/** Um so viel wächst der Hauptwert. Der erste Eintrag, den die Technik hat, zählt. */
const steps: [Effect['type'], (fx: never, group: boolean) => Partial<Effect>][] = [
  ['corrode', (fx: { amount: number }) => ({ amount: fx.amount + 1 })],
  ['damage', (fx: { amount: number; to?: string }) => ({ amount: fx.amount + (fx.to === 'all-enemies' ? 2 : fx.amount >= 12 ? 4 : 3) })],
  ['heal', (fx: { amount: number }) => ({ amount: fx.amount + 3 })],
  ['reduceIntentDamage', (fx: { amount: number; sweepAmount?: number }) => ({ amount: fx.amount + 3, sweepAmount: (fx.sweepAmount ?? 3) + 2 })],
  ['seedHeal', (fx: { amount: number }) => ({ amount: fx.amount + 2 })],
  ['renew', (fx: { amount: number }) => ({ amount: fx.amount + 2 })],
  ['shareLife', (fx: { amount: number }) => ({ amount: fx.amount + 2 })],
  ['rally', (fx: { amount: number }) => ({ amount: fx.amount + 3 })],
  ['transferBlock', (fx: { amount: number }) => ({ amount: fx.amount + 4 })],
  ['redirectIntent', (fx: { blockBonus: number }) => ({ blockBonus: fx.blockBonus + 4 })],
  ['block', (fx: { amount: number }, group) => ({ amount: fx.amount + (group ? 2 : 4) })],
];

const enemyTarget = (d: SkillDef): boolean => d.target.includes('enemy');

/** Die gemeisterte Technik oder `null`, wenn diese Meisterung ihr nichts bringt. `base` ist die unverbesserte Fassung. */
export function mastered(base: SkillDef, d: SkillDef, id: MasterId): SkillDef | null {
  const does = (...types: Effect['type'][]): boolean => d.effects.some((fx) => types.includes(fx.type));
  const add = (fx: Effect): SkillDef => ({ ...d, effects: [...d.effects, fx] });
  const uses = d.maxUsesPerBattle, group = d.target === 'all-living-allies';
  switch (id) {
    case 'kern': {
      const step = steps.find(([type]) => does(type));
      if (!step) return null;
      const at = d.effects.findIndex((fx) => fx.type === step[0]);
      return { ...d, effects: d.effects.map((fx, i) => (i === at ? ({ ...fx, ...step[1](fx as never, group) } as Effect) : fx)) };
    }
    case 'deckung':
      return group || does('cloak') || d.effects.some((fx) => fx.type === 'block' && (fx.to === 'self' || d.target === 'self')) ? null : add({ type: 'block', amount: 3, to: 'self' });
    case 'eile':
      return d.cooldown > 0 && uses !== 1 ? { ...d, cooldown: d.cooldown - 1 } : null;
    case 'leicht':
      // Nur was keinen Schaden macht und noch den alten Preis hat. Energie aus dem Nichts soll es nicht geben, der Gegenimpuls bleibt bei vier.
      return d.cost >= 2 && d.cost === base.cost && !does('damage', 'cloneHit', 'sleep', 'energy', 'bankEnergy', 'reflectIntent') ? { ...d, cost: d.cost - 1 } : null;
    case 'reserve':
      return uses && !does('stun', 'sleep', 'energy', 'bankEnergy') ? { ...d, maxUsesPerBattle: uses + 1 } : null;
    case 'faehrte':
      return enemyTarget(d) && !does('status') ? add({ type: 'status', statusId: 'marked', stacks: 1 }) : null;
    case 'bruch':
      return enemyTarget(d) && does('damage') && !does('removeBlock') ? { ...d, effects: [{ type: 'removeBlock', amount: 4 }, ...d.effects] } : null;
    case 'klaerung':
      return d.target === 'living-ally' && !does('cleanse') ? add({ type: 'cleanse', count: 1 }) : null;
    case 'vorsorge':
      return enemyTarget(d) || does('nextBlock') ? null : add({ type: 'nextBlock', amount: group ? 2 : 3 });
    case 'hieb':
      // Der Treffer kommt vor der Marke derselben Technik, sonst verbraucht er sie gleich wieder.
      return enemyTarget(d) && !does('damage', 'cloneHit', 'sleep', 'reflectIntent') ? { ...d, effects: [...d.effects.filter((fx) => fx.type !== 'status'), { type: 'damage', amount: 3, direct: true }, ...d.effects.filter((fx) => fx.type === 'status')] } : null;
  }
}

/** Was zu einem Helden passt, zuerst. Danach gilt die allgemeine Reihenfolge. */
const taste: Record<string, MasterId[]> = {
  kael: ['deckung', 'bruch', 'eile'], nyra: ['faehrte', 'eile'], veyr: ['eile', 'faehrte'], sera: ['klaerung', 'reserve', 'deckung'],
  ilyan: ['vorsorge', 'eile'], rask: ['bruch', 'eile'], talia: ['vorsorge', 'klaerung'], zahir: ['leicht', 'eile', 'faehrte'],
  orven: ['vorsorge', 'eile', 'bruch'], jarek: ['eile', 'bruch', 'deckung'], miren: ['bruch', 'deckung', 'faehrte'], neris: ['faehrte', 'reserve', 'leicht'],
};

/** Die zwei Meisterungen, die für diese Fassung zur Wahl stehen: mehr vom Hauptwert und etwas, das zum Helden passt. */
export function mastersFor(base: SkillDef, d: SkillDef, heroId: string): MasterId[] {
  const order = new Set<MasterId>(['kern', ...(taste[heroId] ?? []), ...ids]);
  return [...order].filter((id) => mastered(base, d, id)).slice(0, 2);
}
