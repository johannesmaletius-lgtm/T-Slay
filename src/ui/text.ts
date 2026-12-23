/** Alle Texte zu Regeln entstehen aus den Daten, damit Zahlen nie veralten. */
import { MARK_BONUS, MARK_BONUS_OIL, SWEEP_DISRUPT, WOUND_DAMAGE, WOUND_DAMAGE_SALT, WOUND_TICKS } from '../core/battle';
import type { BattleState, Effect, Intent, Move, SkillDef } from '../core/types';
import type { Outcome } from '../content/events';
import type { NodeType } from '../core/map';

function effectText(fx: Effect, group: boolean): string {
  switch (fx.type) {
    case 'removeBlock': return `Entfernt ${fx.amount} Block.`;
    case 'damage': return `${fx.amount} Schaden${fx.to === 'all-enemies' ? ' an allen Gegnern' : ''}.${fx.keepMark ? ' Die Marke bleibt.' : ''}${fx.killEnergy ? ` Fällt das Ziel: +${fx.killEnergy} Energie.` : ''}`;
    case 'block': return fx.to === 'self' ? `Selbst ${fx.amount} Block.` : fx.to === 'lowest-ally' ? `Schwächster Held: ${fx.amount} Block.` : group ? `${fx.amount} Block für alle.` : `${fx.amount} Block.`;
    case 'heal': return `Heilt ${fx.amount} LP.`;
    case 'status': return fx.to === 'all-enemies' ? 'Markiert alle Gegner.' : 'Markiert das Ziel.';
    case 'cleanse': return fx.count > 1 ? 'Entfernt Wunde und Störung.' : 'Entfernt Wunde oder Störung.';
    case 'reduceIntentDamage': return `Angriff −${fx.amount}, Fläche −${fx.sweepAmount ?? SWEEP_DISRUPT}.${fx.stripRider ? ' Ohne Zusatzeffekt.' : ''}`;
    case 'redirectIntent': return `Lenkt einen Angriff auf den Helden mit dem meisten Block. Er erhält ${fx.blockBonus} dazu.`;
    case 'reflectIntent': return 'Lenkt einen Angriff auf einen anderen Gegner. Allein trifft er sich selbst.';
    case 'reduceCooldown': return `Abklingzeiten des Ziels −${fx.amount}.`;
  }
}

export function describeSkill(d: SkillDef): string {
  const group = d.target === 'all-living-allies';
  return d.effects.map((e) => effectText(e, group)).join(' ');
}

export function skillMeta(d: SkillDef): string {
  const parts = [`${d.cost} Energie`];
  if (d.cooldown > 0) parts.push(`${d.cooldown} ${d.cooldown === 1 ? 'Runde' : 'Runden'} Pause`);
  if (d.maxUsesPerBattle) parts.push(`${d.maxUsesPerBattle}× je Kampf`);
  return parts.join(' · ');
}

const riderText = { wound: 'Wunde', jam: 'Störung' } as const;

export function moveText(m: Move): string {
  switch (m.kind) {
    case 'attack': return `${m.heavy ? 'Schwerer Schlag' : 'Angriff'} ${m.damage}${m.rider ? ` + ${riderText[m.rider]}` : ''}`;
    case 'sweep': return `Fläche ${m.damage}${m.rider ? ` + ${riderText[m.rider]}` : ''}`;
    case 'block': return `Block ${m.amount}`;
    case 'guard': return `Schützt Verbündeten ${m.amount}`;
    case 'buff': return `${m.all ? 'Alle' : 'Selbst'} +${m.amount} Schaden`;
    case 'charge': return `Lädt auf, Abbruch ab ${m.threshold} LP`;
    case 'rest': return 'Wartet';
  }
}

export function moveValue(m: Move): string {
  return m.kind === 'attack' || m.kind === 'sweep' ? String(m.damage) : m.kind === 'charge' || m.kind === 'rest' ? '' : String(m.amount);
}

export function intentSentence(s: BattleState, it: Intent): string {
  const name = (id: string) => [...s.heroes, ...s.enemies].find((u) => u.uid === id)?.name ?? '';
  switch (it.kind) {
    case 'attack': return `greift ${name(it.targetId)} mit ${it.damage} Schaden an${it.rider ? ` und verursacht ${riderText[it.rider]}, wenn LP verloren gehen` : ''}`;
    case 'sweep': return `trifft alle Helden mit ${it.damage} Schaden${it.rider ? ` und verursacht ${riderText[it.rider]}` : ''}`;
    case 'block': return `erhält ${it.amount} Block`;
    case 'guard': return `schützt ${name(it.targetId)} mit ${it.amount} Block`;
    case 'buff': return `gibt ${it.all ? 'allen Gegnern' : 'sich selbst'} dauerhaft +${it.amount} Schaden`;
    case 'charge': return `lädt einen schweren Schlag auf. ${it.threshold} LP-Verlust in dieser Runde brechen ihn ab`;
    case 'rest': return it.broken ? 'ist aus dem Takt und setzt aus' : 'wartet ab';
  }
}

export const statusInfo: Record<string, { name: string; text: string }> = {
  marked: { name: 'Markiert', text: `Der nächste direkte Treffer macht +${MARK_BONUS} Schaden und verbraucht die Marke.` },
  wound: { name: 'Wunde', text: `Verliert am Rundenende ${WOUND_DAMAGE} LP, ${WOUND_TICKS} Runden lang. Block hilft nicht.` },
  jam: { name: 'Gestört', text: 'Die nächste Fähigkeit kostet 1 Energie mehr. Endet mit der Runde.' },
  strength: { name: 'Verstärkt', text: 'Alle künftigen Angriffe machen so viel mehr Schaden.' },
};

/** Regeltext mit den Zahlen, die mit den gesammelten Fundstücken wirklich gelten. */
export function statusText(id: string, relics: readonly string[]): string {
  const text = statusInfo[id]!.text;
  if (id === 'marked' && relics.includes('klingenoel')) return text.replace(`+${MARK_BONUS}`, `+${MARK_BONUS_OIL}`);
  if (id === 'wound' && relics.includes('salzkristall')) return text.replace(`${WOUND_DAMAGE} LP`, `${WOUND_DAMAGE_SALT} LP`);
  return text;
}

export const nodeText: Record<NodeType, string> = { battle: 'Kampf', elite: 'Elite', rest: 'Lager', event: 'Ereignis', shop: 'Karawane', boss: 'Boss' };

export function outcomeText(o: Outcome): string {
  const p: string[] = [];
  if (o.fight) p.push('Kampf');
  if (o.water) p.push(`${o.water > 0 ? '+' : '−'}${Math.abs(o.water)} Wasser`);
  if (o.hurt) p.push(`Alle −${o.hurt} LP`);
  if (o.heal) p.push(`Alle +${o.heal} LP`);
  if (o.maxHp) p.push(`Alle +${o.maxHp} maximale LP`);
  if (o.relic) p.push('Fundstück');
  if (o.upgrade) p.push('Verbesserung');
  return p.join(' · ');
}
