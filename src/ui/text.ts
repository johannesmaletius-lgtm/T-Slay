/** Alle Texte zu Regeln entstehen aus den Daten, damit Zahlen nie veralten. */
import { enemyById } from '../content/enemies';
import { FACING_GUARD, MARK_BONUS, MARK_BONUS_OIL, SWEEP_DISRUPT, WOUND_DAMAGE, WOUND_DAMAGE_SALT, WOUND_TICKS } from '../core/battle';
import type { BattleState, Effect, EnemyDef, Flank, Intent, Move, SkillDef } from '../core/types';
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
    case 'summon': return `ruft Verstärkung: ${it.name} mit ${it.hp} LP. In dieser Runde greift er nicht an`;
    case 'rest': return it.broken ? 'ist aus dem Takt und setzt aus' : 'wartet ab';
  }
}

export const statusInfo: Record<string, { name: string; text: string }> = {
  marked: { name: 'Markiert', text: `Der nächste direkte Treffer macht +${MARK_BONUS} Schaden und verbraucht die Marke.` },
  wound: { name: 'Wunde', text: `Verliert am Rundenende ${WOUND_DAMAGE} LP, ${WOUND_TICKS} Runden lang. Block hilft nicht.` },
  jam: { name: 'Gestört', text: 'Die nächste Fähigkeit kostet 1 Energie mehr. Endet mit der Runde.' },
  strength: { name: 'Verstärkt', text: 'Alle künftigen Angriffe machen so viel mehr Schaden.' },
  oath: { name: 'Letzte Pflicht', text: 'Fällt der Partner, passiert zu Beginn der nächsten Runde einmalig etwas. Ein Tipp auf den Gegner zeigt, was.' },
};

/** Regeltext mit den Zahlen, die mit den gesammelten Fundstücken wirklich gelten. */
export function statusText(id: string, relics: readonly string[]): string {
  const text = statusInfo[id]!.text;
  if (id === 'marked' && relics.includes('klingenoel')) return text.replace(`+${MARK_BONUS}`, `+${MARK_BONUS_OIL}`);
  if (id === 'wound' && relics.includes('salzkristall')) return text.replace(`${WOUND_DAMAGE} LP`, `${WOUND_DAMAGE_SALT} LP`);
  return text;
}

export const flankText: Record<Flank, string> = { left: 'links', right: 'rechts' };
const both = (hp = 0, strength = 0) => [hp ? `+${hp} LP` : '', strength ? `+${strength} Schaden` : ''].filter(Boolean).join(' und ');

/** Besonderheiten eines Gegners in ganzen Sätzen, für Infofeld und Handbuch. */
export function traits(d: EnemyDef): string[] {
  const out: string[] = [];
  if (d.flank) out.push(`Greift immer von ${flankText[d.flank]} an. Schaut ihr nach ${flankText[d.flank]}, trifft jeden ${FACING_GUARD} Schaden weniger.`);
  if (d.summon) out.push(`Ruft bei ${d.summon.at.map((x) => `${Math.round(x * 100)} %`).join(' und ')} LP je einmal: ${d.summon.unit.name}, ${d.summon.unit.maxHp} LP. Der Ruf kostet einen Angriff.`);
  if (d.oath) {
    const who = enemyById[d.oath.when]?.name ?? 'der Partner';
    out.push(d.oath.call ? `Fällt ${who}, kommt in der nächsten Runde einmal Ersatz: ${d.oath.call.name}, ${d.oath.call.maxHp} LP.` : `Fällt ${who}, gibt es in der nächsten Runde einmalig ${both(d.oath.hp, d.oath.strength)}.`);
  }
  if (d.script2) out.push(`Ab ${Math.round((d.phaseAt ?? 0.5) * 100)} % LP ändert sich das Muster.`);
  if (d.scriptAlone) out.push('Allein gilt ein anderes Muster.');
  return out;
}

/** Kurze Erklärung der neuen Regel zu Beginn eines Kampfes. */
export function openingHint(defs: EnemyDef[]): string {
  if (defs.some((d) => d.flank)) return `Wohin ihr schaut, trifft euch ${FACING_GUARD} Schaden weniger. Gezielte Aktionen drehen euch zum Ziel.`;
  const caller = defs.find((d) => d.summon), sworn = defs.find((d) => d.oath);
  if (caller) return `Bei ${caller.summon!.at.map((x) => `${Math.round(x * 100)} %`).join(' und ')} LP ruft er Verstärkung. In dieser Runde greift er nicht an.`;
  if (sworn?.oath?.call) return `Fällt ${enemyById[sworn.oath.when]!.name} zuerst, kommt einmal Ersatz.`;
  if (sworn) return `Fällt einer, bekommt der andere einmalig ${both(sworn.oath!.hp, sworn.oath!.strength)}.`;
  return '';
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
