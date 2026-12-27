/** Alle Texte zu Regeln entstehen aus den Daten, damit Zahlen nie veralten. */
import { enemyById } from '../content/enemies';
import { worlds } from '../content/worlds';
import type { ContractDef } from '../content/contracts';
import { skillById, heroById, ownerOf } from '../content/heroes';
import { expeditionFoes, restPercent, type Push, type RunState } from '../core/run';
import { BURST, COMMAND, CORE_BLOCK, CRACK_BONUS, GAUGE_DAMAGE, GAUGE_MAX, WAVE_HEROES, BANK_CAP, DRAIN_CAP, facedDamage, FACING_GUARD, LOUD_COST, MARK_BONUS, MARK_BONUS_OIL, MAX_TEMPO, OPEN_BLOCK, SWEEP_DISRUPT, WOUND_DAMAGE, WOUND_DAMAGE_SALT, WOUND_TICKS } from '../core/battle';
import type { BattleState, Bonus, Deepens, Effect, EnemyDef, EnemyUnit, Flank, Intent, Reaction, Move, SkillDef } from '../core/types';
import type { Outcome } from '../content/events';
import type { NodeType } from '../core/map';

function effectText(fx: Effect, group: boolean, who = 'der Held'): string {
  switch (fx.type) {
    case 'cloneHit': return 'Wiederholt den Einzeltreffer eines anderen Helden ohne Ketten- oder Ätzbruchbonus und ohne Energierückgabe.';
    case 'stun': return 'Verliert das Ziel dabei LP, setzt es einmal aus. Danach ist es kurz geschützt.';
    case 'sleep': return 'Ziel setzt einmal aus, auch durch Block. Nicht bei Flug und nicht kurz nach dem letzten Aussetzer.';
    case 'recoil': return `Kostet zuerst ${fx.amount} eigene LP, Block hilft nicht.${fx.refund ? ' Fällt das Ziel, kommen sie zurück.' : ''}`;
    case 'intercept': return `Fängt den nächsten Einzelangriff auf das Ziel ab. Angriffe auf alle gehen durch.${fx.mark ? ' Der Angreifer ist danach markiert.' : ''}`;
    case 'stand': return `Hält der Block einen Angriff ganz auf, verliert der Angreifer einmal ${fx.amount} LP.`;
    case 'drain': return `Entzug ${fx.amount}${fx.chain ? ` (+${fx.chain} nach einem anderen Helden)` : ''}: ${fx.to === 'self' ? who : 'Der Schwächste'} holt LP aus der letzten Gegnerphase zurück, höchstens so viel, wie der Treffer nimmt.`;
    case 'trail': return `Beutespur: Trifft ein anderer Held das Ziel noch in dieser Runde, holt der Schwächste bis zu ${fx.amount} LP zurück.`;
    case 'salvage': return `${fx.amount} Wasser nach dem Sieg, ${fx.last ? 'wenn das Ziel dabei fällt' : 'wenn das Ziel LP verliert'} (einmal je Kampf).`;
    case 'debt': return `Nächste Runde −${fx.amount} Energie.`;
    case 'bankEnergy': return `Nächste Runde +${fx.amount} Energie (maximal ${BANK_CAP} gespeichert).`;
    case 'shareLife': return `Überträgt bis zu ${fx.amount} eigene LP auf einen verletzten anderen Helden. Mindestens 1 LP bleibt übrig.`;
    case 'flight': return 'Fliegt bis zum Rundenende. Einzelangriffe verfehlen; Flächenschaden erzwingt die Landung. Wunden wirken weiter.';
    case 'cloak': return 'Bis zum Rundenende unsichtbar und gegen jeden Schaden geschützt. Gegner wählen ein anderes Ziel oder setzen aus.';
    case 'removeBlock': return `Entfernt ${fx.amount} Block.`;
    case 'damage': return `${fx.amount} Schaden${fx.to === 'all-enemies' ? ' an allen Gegnern' : ''}${fx.pierceBlock ? ' durch den Block hindurch' : ''}.${fx.direct === false ? ' Indirekt: Eine Marke wirkt nicht und bleibt.' : fx.keepMark ? ' Die Marke bleibt.' : ''}${fx.killEnergy ? ` Fällt das Ziel: +${fx.killEnergy} Energie.` : ''}${fx.chain ? ` +${fx.chain}, wenn ein anderer Held es in dieser Runde schon getroffen hat (Block zählt).` : ''}${fx.shieldSpend ? ` Verbraucht bis zu ${fx.shieldSpend} eigenen Block als Zusatzschaden.` : ''}${fx.execute ? ` +${fx.execute} bei höchstens einem Drittel LP.` : ''}${fx.rupture ? ` Ätzbruch: verbraucht bis zu ${fx.rupture} Ätzung für je +2 Schaden.` : ''}${fx.opener ? ` Erstschlag +${fx.opener}, wenn es in dieser Runde noch niemand getroffen hat.` : ''}${fx.afterGuard ? ` +${fx.afterGuard}, wenn ${who} zuletzt einen Angriff abgefangen hat.` : ''}${fx.burst ? ` Verbraucht gespeicherte Energie für je +${fx.burst} Schaden.` : ''}`;
    case 'block': return fx.to === 'self' ? `Selbst ${fx.amount} Block.` : fx.to === 'lowest-ally' ? `Schwächster Held: ${fx.amount} Block.` : group ? `${fx.amount} Block für alle.` : `${fx.amount} Block.`;
    case 'transferBlock': return `Verschiebt bis zu ${fx.amount} eigenen Block auf einen anderen Helden.`;
    case 'nextBlock': return `Nächste Runde noch einmal ${fx.amount} Block${group ? ' für alle' : ''}.`;
    case 'heal': return `Heilt ${fx.amount} LP${fx.afflicted ? `, bei Wunde oder Störung ${fx.amount + fx.afflicted}` : ''}.`;
    case 'brace': return `Bricht ein Angriff ihn, trifft ${who} danach einmal mit +${fx.amount}.`;
    case 'foresee': return 'Fällt es oder bricht seine Aufladung: nächste Runde +1 Energie.';
    case 'energy': return `+${fx.amount} Energie.`;
    case 'status': return fx.to === 'all-enemies' ? 'Markiert alle Gegner.' : 'Markiert das Ziel.';
    case 'cleanse': return fx.count > 1 ? 'Entfernt Wunde und Störung.' : 'Entfernt Wunde oder Störung.';
    case 'reduceIntentDamage': return `Angriff −${fx.amount}, Fläche −${fx.sweepAmount ?? SWEEP_DISRUPT}.${fx.stripRider ? ' Ohne Zusatzeffekt.' : ''}`;
    case 'reflectIntent': return 'Der ausgewählte Einzelangriff trifft den Angreifer selbst. Kein Schaden oder Zusatzeffekt für die Helden. Vier Energie, auch mit Federleicht.';
    case 'redirectIntent': return `Lenkt einen Angriff auf den Helden mit dem meisten Block. Er erhält ${fx.blockBonus} dazu.`;
    case 'corrode': return `+${fx.amount} Ätzung${fx.to === 'all-enemies' ? ' an allen Gegnern' : ''}. Am Rundenende so viel LP-Verlust, dann eine Stufe weniger (maximal fünf).`;
    case 'seedHeal': return `Notkeim: Holt beim ersten überlebten Angriff mit LP-Verlust sofort bis zu ${fx.amount} der dabei verlorenen LP zurück. Verfällt am Rundenende.`;
    case 'renew': return `Nächste Runde +${fx.amount} LP (stärkste Heilung zählt).`;
    case 'rally': return `Nächster direkter Treffer des Helden +${fx.amount} in dieser Runde (stärkster Befehl zählt).`;
    case 'reduceCooldown': return `Abklingzeiten des Ziels −${fx.amount}.`;
  }
}

/** Der Preis einer Segnung. Wie viel Auren am Lager kostet, hängt von Länge und Härtegrad ab. */
export function blessingPrice(c: ContractDef, r: RunState | null): string {
  if (c.id !== 'ozai' || !r) return c.price;
  const heal = (contract: string | null) => Math.round(100 * restPercent({ ...r, contract }));
  return `Ruhen heilt ${heal('ozai')} % statt ${heal(null)} %.`;
}

/** Erzähltext für dieses Team: `[sera?mit Sera|ohne Sera]`. Mehrere Namen vor dem Fragezeichen heißen: alle sind dabei. */
export const tell = (text: string, team: readonly string[]): string =>
  text.replace(/\[([a-z,]+)\?([^|\]]*)\|([^\]]*)\]/g, (_, who: string, yes: string, no: string) => (who.split(',').every((id) => team.includes(id)) ? yes : no));

export function describeSkill(d: SkillDef): string {
  const group = d.target === 'all-living-allies', who = heroById[ownerOf[d.id] ?? '']?.displayName;
  return d.effects.map((e) => effectText(e, group, who)).join(' ');
}

export function skillMeta(d: SkillDef): string {
  const parts = [`${d.cost} Energie`];
  if (d.cooldown > 0) parts.push(`${d.cooldown} ${d.cooldown === 1 ? 'Runde' : 'Runden'} Pause`);
  else if (!d.maxUsesPerBattle) parts.push('jede Runde');
  if (d.maxUsesPerBattle) parts.push(`${d.maxUsesPerBattle}× je Kampf`);
  return parts.join(' · ');
}

/** Dieselbe Wirkung als Stichwort. Der ganze Satz steht daneben auf der Karte. */
function effectShort(fx: Effect, group: boolean): string {
  switch (fx.type) {
    case 'cloneHit': return 'Letzten Einzeltreffer kopieren';
    case 'stun': return 'Betäubung bei LP-Verlust';
    case 'sleep': return 'Schlaf auch durch Block';
    case 'recoil': return `Kostet ${fx.amount} eigene LP`;
    case 'intercept': return 'Fängt einen Einzelangriff ab';
    case 'stand': return `Hält der Block: Angreifer −${fx.amount} LP`;
    case 'drain': return `Entzug ${fx.amount}${fx.to === 'self' ? ' für sich' : ' für den Schwächsten'}`;
    case 'trail': return `Beutespur bis ${fx.amount} LP`;
    case 'salvage': return `${fx.amount} Wasser nach dem Sieg`;
    case 'debt': return `−${fx.amount} Energie nächste Runde`;
    case 'bankEnergy': return `+${fx.amount} Energie nächste Runde`;
    case 'shareLife': return `Bis ${fx.amount} eigene LP übertragen`;
    case 'flight': return 'Flug, Fläche holt herunter';
    case 'cloak': return 'Tarnung, immun bis Rundenende';
    case 'damage': return `${fx.amount} Schaden${fx.to === 'all-enemies' ? ' an allen' : ''}${fx.pierceBlock ? ' durch Block' : ''}${fx.direct === false ? ', indirekt' : ''}`;
    case 'reduceIntentDamage': return `Angriff −${fx.amount}, Fläche −${fx.sweepAmount ?? SWEEP_DISRUPT}`;
    case 'removeBlock': return `${fx.amount} Block entfernen`;
    case 'transferBlock': return `Bis ${fx.amount} eigenen Block weitergeben`;
    case 'nextBlock': return `Nächste Runde ${fx.amount} Block`;
    case 'brace': return `Konter mit +${fx.amount}`;
    case 'foresee': return '+1 Energie bei Fall oder Abbruch';
    case 'reflectIntent': return 'Einzelangriff auf Angreifer zurück';
    case 'redirectIntent': return 'Umlenken auf den stärksten Block';
    case 'corrode': return `+${fx.amount} Ätzung${fx.to === 'all-enemies' ? ' an allen' : ''}`;
    case 'seedHeal': return `Notkeim bis ${fx.amount} LP`;
    case 'renew': return `+${fx.amount} LP nächste Runde`;
    case 'rally': return `Nächster direkter Treffer +${fx.amount}`;
    default: return effectText(fx, group).replace(/\.$/, '');
  }
}

export interface Brief { icon: string; text: string }

/** Zeichen und Zahl für den ruhigen Kampfbildschirm. Der ganze Satz steht hinter dem Fragezeichen und im ausführlichen Modus. */
function effectBrief(fx: Effect, group: boolean): Brief[] {
  const one = (icon: string, ...text: (string | false | undefined)[]): Brief => ({ icon, text: text.filter(Boolean).join(' · ') });
  switch (fx.type) {
    case 'cloneHit': return [one('cloneHit','letzter Einzeltreffer')];
    case 'stun': case 'sleep': return [one(fx.type,'setzt aus')];
    case 'recoil': return [one('recoil', `−${fx.amount} selbst`, fx.refund && 'zurück bei Fall')];
    case 'intercept': return [one('intercept', 'fängt ab', fx.mark && 'markiert')];
    case 'stand': return [one('stand', `hält: −${fx.amount}`)];
    case 'drain': return [one('drain', `+${fx.amount}${fx.to === 'self' ? ' selbst' : ' Schwächster'}`, !!fx.chain && `+${fx.chain} Kette`)];
    case 'trail': return [one('trail', `Spur +${fx.amount}`)];
    case 'salvage': return [one('salvage', `+${fx.amount}${fx.last ? ' bei Fall' : ''}`)];
    case 'debt': return [one('debt', `−${fx.amount} danach`)];
    case 'bankEnergy': return [one('energy',`+${fx.amount} danach`, fx.amount < BANK_CAP && `max. ${BANK_CAP}`)];
    case 'shareLife': return [one('shareLife',`bis ${fx.amount} LP weiter · 1 bleibt`)];
    case 'flight': return [one('flight', 'fliegt · Fläche holt herunter')];
    case 'cloak': return [one('cloak', 'unsichtbar · immun')];
    case 'damage': return [
      one('attack', `${fx.amount}${fx.to === 'all-enemies' ? ' alle' : ''}${fx.pierceBlock ? ' durch Block' : ''}`, !!fx.chain && `+${fx.chain} Kette`, !!fx.shieldSpend && `bis +${fx.shieldSpend} aus Block`, !!fx.execute && `+${fx.execute} bei ≤⅓ LP`, !!fx.rupture && `Ätzbruch ${fx.rupture}×2`, !!fx.opener && `+${fx.opener} zuerst`, !!fx.afterGuard && `+${fx.afterGuard} nach Abfangen`, !!fx.burst && `+${fx.burst} je Speicher`),
      ...(fx.killEnergy ? [one('energy', `+${fx.killEnergy} bei Fall`)] : []),
    ];
    case 'removeBlock': return [one('block', `−${fx.amount}`)];
    case 'block': return [one('block', `+${fx.amount}${fx.to === 'self' ? ' selbst' : fx.to === 'lowest-ally' ? ' Schwächster' : group ? ' alle' : ''}`)];
    case 'transferBlock': return [one('transferBlock', `${fx.amount} weiter`)];
    case 'nextBlock': return [one('nextBlock', `+${fx.amount} danach${group ? ' alle' : ''}`)];
    case 'heal': return [one('mend', `+${fx.amount}${fx.afflicted ? `/${fx.amount + fx.afflicted}` : ''}`)];
    case 'status': return [one('marked', fx.to === 'all-enemies' ? 'alle' : 'Marke')];
    case 'cleanse': return [one('sera_clean', fx.count > 1 ? 'reinigt beides' : 'reinigt')];
    case 'reduceIntentDamage': return [one('veyr_disrupt', `−${fx.amount}/−${fx.sweepAmount ?? SWEEP_DISRUPT}`, fx.stripRider && 'ohne Status')];
    case 'reflectIntent': return [one('veyr_redirect', 'Angriff zurück')];
    case 'redirectIntent': return [one('veyr_redirect', 'umlenken'), one('block', `+${fx.blockBonus}`)];
    case 'corrode': return [one('corrode', `+${fx.amount}${fx.to === 'all-enemies' ? ' alle' : ''}`)];
    case 'seedHeal': return [one('seedHeal', `Notkeim bis ${fx.amount}`)];
    case 'renew': return [one('renew', `+${fx.amount} danach`)];
    case 'rally': return [one('rally', `+${fx.amount} Treffer`)];
    case 'brace': return [one('brace', `Konter +${fx.amount}`)];
    case 'foresee': return [one('omen', '+1 bei Fall/Abbruch')];
    case 'energy': return [one('energy', `+${fx.amount}`)];
    case 'reduceCooldown': return [one('hourglass', `−${fx.amount}`)];
  }
}

export const skillBrief = (d: SkillDef): Brief[] => {
  const out = d.effects.flatMap((e) => effectBrief(e, d.target === 'all-living-allies'));
  // Wer selbst markiert, muss nicht noch sagen, dass die Marke bleibt.
  return d.effects.some((e) => e.type === 'damage' && (e.keepMark || e.direct === false)) && !d.effects.some((e) => e.type === 'status') ? [...out, { icon: 'marked', text: 'bleibt' }] : out;
};

/** Was der Held bezahlt, ist ein Nachteil, wenn es dazukommt. */
const isPrice = (fx: Effect): boolean => fx.type === 'recoil' || fx.type === 'debt';

export interface SkillChange { text: string; good: boolean }

/** Was sich von `a` zu `b` ändert, je Punkt einmal, Nachteile eingeschlossen. Verglichen wird nur Gleiches mit Gleichem. */
export function skillChanges(a: SkillDef, b: SkillDef): SkillChange[] {
  const out: SkillChange[] = [];
  const add = (text: string, good: boolean) => out.push({ text, good });
  const num = (from: number, to: number, what: string) => { if (from !== to) add(`${to > from ? '+' : '−'}${Math.abs(to - from)} ${what}`, to > from); };
  const flag = (from: unknown, to: unknown, text: string) => { if (!!from !== !!to) add(to ? text : `Entfällt: ${text}`, !!to); };
  const group = b.target === 'all-living-allies', wide = (x: Effect) => 'to' in x && x.to === 'all-enemies';
  const open = [...a.effects];
  for (const y of b.effects) {
    // Schaden und Marke dürfen vom Ziel auf alle wachsen, Block für andere Helden ist etwas anderes.
    const i = open.findIndex((x) => x.type === y.type && (y.type !== 'block' || (x as typeof y).to === y.to));
    if (i < 0) { add(`Neu: ${effectShort(y, group)}`, !isPrice(y)); continue; }
    const x = open.splice(i, 1)[0]!;
    if (x.type === 'damage' && y.type === 'damage') {
      num(x.amount, y.amount, 'Schaden');
      flag(x.pierceBlock, y.pierceBlock, 'Geht durch Block');
      flag(wide(x), wide(y), 'Trifft alle Gegner');
      if ((x.direct === false) !== (y.direct === false)) {
        // Weder besser noch schlechter: Der eine nutzt die Marke, der andere lässt sie für andere stehen.
        const loose = y.direct === false;
        add(loose ? 'Marke bleibt' : 'Marke wirkt', true);
        add(loose ? 'Marke wirkt nicht' : 'Verbraucht die Marke', false);
      } else flag(x.keepMark, y.keepMark, 'Die Marke bleibt');
      num(x.killEnergy ?? 0, y.killEnergy ?? 0, 'Energie, wenn das Ziel fällt');
      num(x.chain ?? 0, y.chain ?? 0, 'Schaden durch Kette');
      num(x.rupture ?? 0, y.rupture ?? 0, 'Ätzstufen für Ätzbruch');
      num(x.opener ?? 0, y.opener ?? 0, 'Schaden durch Erstschlag');
      num(x.afterGuard ?? 0, y.afterGuard ?? 0, 'Schaden nach dem Abfangen');
      num(x.burst ?? 0, y.burst ?? 0, 'Schaden je gespeicherter Energie');
      num(x.execute ?? 0, y.execute ?? 0, 'Schaden bei höchstens einem Drittel LP');
      num(x.shieldSpend ?? 0, y.shieldSpend ?? 0, 'Schaden aus eigenem Block');
      if ((x.shieldSpend ?? 0) !== (y.shieldSpend ?? 0)) add(
        (y.shieldSpend ?? 0) > (x.shieldSpend ?? 0) ? 'Verbraucht mehr eigenen Block' : 'Verbraucht weniger eigenen Block',
        (y.shieldSpend ?? 0) < (x.shieldSpend ?? 0));
    } else if (x.type === 'block' && y.type === 'block') num(x.amount, y.amount, y.to === 'self' ? 'eigener Block' : y.to === 'lowest-ally' ? 'Block für den Schwächsten' : group ? 'Block für alle' : 'Block');
    else if (x.type === 'heal' && y.type === 'heal') {
      num(x.amount, y.amount, 'Heilung');
      num(x.afflicted ?? 0, y.afflicted ?? 0, 'extra bei Wunde oder Störung');
    } else if (x.type === 'reduceIntentDamage' && y.type === 'reduceIntentDamage') {
      num(x.amount, y.amount, 'gegen Angriffe');
      num(x.sweepAmount ?? SWEEP_DISRUPT, y.sweepAmount ?? SWEEP_DISRUPT, 'gegen Flächen');
      flag(x.stripRider, y.stripRider, 'Ohne Wunde und Störung');
    } else if (x.type === 'status' && y.type === 'status') flag(wide(x), wide(y), 'Markiert alle Gegner');
    else if (x.type === 'corrode' && y.type === 'corrode') { num(x.amount, y.amount, 'Ätzung'); flag(wide(x), wide(y), 'Ätzung an allen Gegnern'); }
    else if (x.type === 'cleanse' && y.type === 'cleanse') flag(x.count > 1, y.count > 1, 'Entfernt beide Zustände');
    else if (x.type === 'redirectIntent' && y.type === 'redirectIntent') num(x.blockBonus, y.blockBonus, 'Block beim Umlenken');
    else if (x.type === 'recoil' && y.type === 'recoil') flag(x.refund, y.refund, 'LP-Preis zurück, wenn das Ziel fällt');
    else if (x.type === 'intercept' && y.type === 'intercept') flag(x.mark, y.mark, 'Markiert den Angreifer');
    else if (x.type === 'drain' && y.type === 'drain') {
      num(x.amount, y.amount, 'Entzug');
      num(x.chain ?? 0, y.chain ?? 0, 'Entzug durch Kette');
    } else if (x.type === 'salvage' && y.type === 'salvage') {
      num(x.amount, y.amount, 'Wasser');
      if (x.last !== y.last) add(y.last ? 'Wasser nur beim letzten Treffer' : 'Wasser schon beim ersten Treffer', !y.last);
    } else if (x.type === 'debt' && y.type === 'debt') { if (x.amount !== y.amount) add(`Nächste Runde fehlt ${y.amount} statt ${x.amount} Energie`, y.amount < x.amount); }
    else if ('amount' in x && 'amount' in y) num(x.amount, y.amount, { removeBlock: 'Block entfernt', transferBlock: 'Block verschiebbar', nextBlock: 'Block nächste Runde', brace: 'Konter', energy: 'Energie',bankEnergy:'Energie nächste Runde',shareLife:'LP übertragbar', reduceCooldown: 'kürzere Pausen', corrode: 'Ätzung', renew: 'LP nächste Runde', seedHeal: 'Notkeim-Heilung', rally: 'Schaden des nächsten Treffers' }[y.type as string] ?? '');
  }
  for (const x of open) add(`Entfällt: ${effectShort(x, a.target === 'all-living-allies')}`, isPrice(x));
  if (a.cost !== b.cost) add(`${b.cost < a.cost ? '−' : '+'}${Math.abs(b.cost - a.cost)} Energie`, b.cost < a.cost);
  if (a.cooldown !== b.cooldown) add(b.cooldown === 0 ? 'Jede Runde bereit' : `${b.cooldown < a.cooldown ? '−' : '+'}${Math.abs(b.cooldown - a.cooldown)} ${Math.abs(b.cooldown - a.cooldown) === 1 ? 'Runde' : 'Runden'} Pause`, b.cooldown < a.cooldown);
  const [from, to] = [a.maxUsesPerBattle ?? Infinity, b.maxUsesPerBattle ?? Infinity], uses = (n: number) => (n === Infinity ? 'beliebig oft' : `${n}×`);
  if (from !== to) add(`${uses(to)} statt ${uses(from)} je Kampf`, to > from);
  return out;
}

const riderText = { wound: 'Wunde', jam: 'Störung', stun:'Betäubung', sleep:'Schlaf' } as const;

export function moveText(m: Move): string {
  switch (m.kind) {
    case 'attack': return `${m.heavy ? 'Schwerer Schlag' : 'Angriff'} ${m.damage}${m.rider ? ` + ${riderText[m.rider]}` : ''}`;
    case 'sweep': return `Fläche ${m.damage}${m.rider ? ` + ${riderText[m.rider]}` : ''}`;
    case 'block': return `Block ${m.amount}`;
    case 'guard': return `Schützt Verbündeten ${m.amount}`;
    case 'buff': return `${m.all ? 'Alle' : 'Selbst'} +${m.amount} Schaden`;
    case 'mend': if(m.transfer)return `Überträgt bis zu ${m.amount} eigene LP`; return m.self ? `Heilt sich selbst bis zu ${m.amount} LP (einmal)` : `Heilt Verbündeten ${m.amount}`;
    case 'charge': return `Lädt auf, Abbruch ab ${m.threshold} LP`;
    case 'hypnosis': return `Lenkt einen Helden, Abbruch ab ${m.threshold} LP`;
    case 'flee': return 'Zieht ab';
    case 'command': return 'Befehl gegen eure meistgenutzte Fähigkeit';
    case 'rest': return m.aura ? 'Stärkt den Eisenphönix' : 'Wartet';
  }
}

export function moveValue(m: Move): string {
  return m.kind === 'attack' || m.kind === 'sweep' ? String(m.damage) : m.kind === 'charge' || m.kind === 'hypnosis' || m.kind === 'rest' || m.kind === 'flee' || m.kind === 'command' ? '' : String(m.amount);
}

export function intentSentence(s: BattleState, it: Intent): string {
  const name = (id: string) => [...s.heroes, ...s.enemies].find((u) => u.uid === id)?.name ?? '';
  const deeper = (x: Deepens) => ` und verlängert die Wunde um ${x.woundAdd} Runden, höchstens auf ${x.woundCap}, wenn LP verloren gehen`;
  switch (it.kind) {
    case 'attack': if (it.reflected) return `trifft sich selbst mit ${it.damage} Schaden`; return `${it.seal?'steht hinter einem Siegel. Bricht ihr seinen Block, fällt der Konter aus. Sonst ':''}${it.echo?'kopiert '+it.echo+' und ':''}${it.store?'lädt 3 Energie und ':''}${it.release?'entlädt seine Ladung und ':''}greift ${name(it.targetId)} mit ${it.damage} Schaden an${it.rider ? (it.woundAdd ? deeper(it) : it.rider==='sleep' ? ' und schläfert auch durch Block ein' : ` und verursacht ${riderText[it.rider]}, wenn LP verloren gehen`) : ''}`;
    case 'sweep': return `trifft alle Helden mit ${it.damage} Schaden${it.rider ? (it.woundAdd ? deeper(it) : ` und verursacht ${riderText[it.rider]}`) : ''}${it.burst ? `, dazu ${BURST.perWound} je Runde Wunde, höchstens ${BURST.perWound * BURST.cap}. Die Wunden sind danach weg` : ''}${it.builds ? `. Verlieren dadurch mindestens ${WAVE_HEROES} Helden LP, steigt der Druck` : ''}`;
    case 'block': return `erhält ${it.amount} Block`;
    case 'guard': return `schützt ${name(it.targetId)} mit ${it.amount} Block`;
    case 'buff': return `gibt ${it.all ? 'allen Gegnern' : 'sich selbst'} dauerhaft +${it.amount} Schaden`;
    case 'mend': if(it.transfer)return `überträgt bis zu ${it.amount} eigene LP auf ${name(it.targetId)}`; return `heilt ${name(it.targetId)} um bis zu ${it.amount} LP`;
    case 'charge': return `${it.next.kind === 'buff' ? `kündigt +${it.next.amount} Schaden für alle an` : it.next.kind === 'mend' ? `kündigt ${it.next.self ? 'Selbstheilung' : 'eine Heilung'} um ${it.next.amount} LP an` : it.next.kind === 'sweep' && it.next.burst ? 'lädt einen Wundbruch auf. Bis dahin ruhen eure Wunden, Reinigen hilft' : 'lädt einen schweren Schlag auf'}. ${it.threshold} LP-Verlust in dieser Runde brechen das ab`;
    case 'flee': return 'zieht sich zurück. Danach ist er weg, ohne Schaden zu machen';
    case 'summon': return `ruft Verstärkung: ${it.name} mit ${it.hp} LP. In dieser Runde greift er nicht an`;
    case 'multiply': return it.fresh ? `ruft ${it.count} neue Brutlinge. In dieser Runde greift er nicht an` : it.count ? `verdoppelt die Brut: ${it.count} ${it.count === 1 ? 'kommt' : 'kommen'} dazu` : 'findet keine Brut mehr. Es passiert nichts';
    case 'hypnosis': return `lenkt ${name(it.targetId)} in der nächsten Runde. ${it.threshold} LP-Verlust in dieser Runde brechen das ab`;
    case 'command': return `lauert auf ${skillById[it.skillId]?.name ?? 'eine Fähigkeit'}. Setzt ihr sie in dieser Runde ein, bekommen alle Gegner ${COMMAND.block} Block und dauerhaft +${COMMAND.strength} Schaden`;
    case 'rest': return it.aura === 'power' ? 'macht den Eisenphönix stärker. Zerstört ihr diesen Kern, sinkt sein Schaden, aber der Schildkern verschmilzt mit ihm' : it.aura === 'shield' ? `gibt dem Eisenphönix ${CORE_BLOCK} Block vor jedem Angriff. Zerstört ihr diesen Kern, endet das, aber der Kraftkern verschmilzt mit ihm` : it.broken ? 'ist aus dem Takt und setzt aus' : it.hidden ? 'findet kein sichtbares Ziel' : 'wartet ab';
  }
}

/** Dieselbe Absicht mit dem Schaden, der beim jetzigen Blick ankommt. Warum er sich ändert, sagt sie nicht. */
export function facedSentence(s: BattleState, u: EnemyUnit): string {
  const it = u.intent;
  if (!it) return '';
  const hits = it.kind === 'sweep' || (it.kind === 'attack' && !it.targetId.startsWith('e'));
  return intentSentence(s, hits ? { ...it, damage: facedDamage(s, u, it.damage) } : it);
}

/** Was `secret` ist, steht nicht im Handbuch: Man lernt es bei einem Boss kennen. */
export const statusInfo: Record<string, { name: string; text: string; secret?: true }> = {
  stun: { name: 'Betäubt', text: 'Setzt eine Runde aus, auch ein geladener Schlag fällt weg. Danach kurz geschützt.' },
  sleep: { name: 'Schläft', text: 'Setzt eine Runde aus, auch ein geladener Schlag fällt weg. Block hilft nicht. Danach kurz geschützt.' },
  controlWard: { name: 'Hellwach', text: 'Kann kurz nicht erneut betäubt oder eingeschläfert werden.' },
  storedEnergy: { name: 'Geladen', text: 'So viel Schaden kommt beim nächsten Entladen dazu. Danach ist die Ladung weg.' },
  flight: { name: 'Flug', text: 'Einzelschaden aus Angriffen verfehlt. Flächenschaden trifft normal und holt die Figur herunter; Wunden und Ätzung wirken weiter. Fliegende Gegner landen in geraden Runden und wenn sie aufladen.' },
  cloak: { name: 'Tarnung', text: 'Bis zum Ende der Runde vor jedem Schaden geschützt. Angriffe suchen ein anderes sichtbares Ziel. Andere Helden bleiben verwundbar.' },
  marked: { name: 'Markiert', text: `Der nächste direkte Treffer macht +${MARK_BONUS} Schaden und verbraucht die Marke.` },
  wound: { name: 'Wunde', text: `Verliert am Rundenende ${WOUND_DAMAGE} LP, ${WOUND_TICKS} Runden lang. Block hilft nicht.` },
  jam: { name: 'Gestört', text: 'Die nächste Fähigkeit kostet 1 Energie mehr. Endet mit der Runde.' },
  strength: { name: 'Verstärkt', text: 'Alle künftigen Angriffe machen so viel mehr Schaden.' },
  oath: { name: 'Letzte Pflicht', text: 'Fällt der Partner, passiert zu Beginn der nächsten Runde einmalig etwas. Ein Tipp auf den Gegner zeigt, was.' },
  brace: { name: 'Standhalten', text: 'Bricht ein Angriff in dieser Runde den Block, bekommt einen Konter, wer ihn gegeben hat.' },
  counter: { name: 'Konter', text: 'Der nächste Treffer dieses Helden macht so viel mehr Schaden. Endet mit der Runde.' },
  omen: { name: 'Vorahnung', text: 'Nächste Runde gibt es 1 Energie mehr.' },
  nextBlock: { name: 'Zweite Schicht', text: 'Zu Beginn der nächsten Runde kommt so viel Block dazu.' },
  guarded: { name: 'Abgefangen', text: 'Der nächste Einzelangriff auf diesen Helden trifft stattdessen Orven. Angriffe auf alle gehen durch.' },
  stand: { name: 'Standfest', text: 'Hält der Block einen Angriff ganz auf, verliert der Angreifer einmal so viel LP. Endet mit der Runde.' },
  trail: { name: 'Beutespur', text: 'Trifft ein anderer Held als Miren dieses Ziel noch in dieser Runde, holt der Schwächste so viele LP zurück.' },
  lost: { name: 'Frisch verloren', text: `So viele LP aus der letzten Gegnerphase kann Entzug noch zurückholen, höchstens ${DRAIN_CAP} je Kampf.` },
  corrode: { name: 'Ätzung', text: 'Am Ende der Spielerphase so viel LP-Verlust durch Block hindurch. Danach sinkt die Ätzung um 1, maximal 5.' },
  seedHeal: { name: 'Notkeim', text: 'Holt nach dem ersten überlebten Angriff mit LP-Verlust höchstens die LP zurück, die dieser Treffer gekostet hat. Verfällt am Rundenende.' },
  renew: { name: 'Keimung', text: 'Heilt zu Beginn der nächsten Runde. Nur der höchste Wert zählt, gefallene Helden stehen nicht auf.' },
  rally: { name: 'Befehl', text: 'Der nächste direkte Treffer erhält so viel Zusatzschaden. Nicht stapelbar, verfällt am Rundenende.' },
  gauge: { name: 'Pegel', text: `Jede Stufe macht seinen nächsten geladenen Schlag um ${GAUGE_DAMAGE} stärker, höchstens ${GAUGE_MAX} Stufen. Danach ist er leer.`, secret: true },
  cracked: { name: 'Riss', text: `Der nächste direkte Treffer in dieser Runde macht +${CRACK_BONUS} Schaden.`, secret: true },
  power: { name: 'Kraftkern', text: 'Mit dem Eisenphönix verschmolzen. Sein Schaden bleibt erhöht.', secret: true },
  shield: { name: 'Schildkern', text: `Mit dem Eisenphönix verschmolzen. Er bekommt vor jedem Angriff ${CORE_BLOCK} Block.`, secret: true },
  held: { name: 'Wunde ruht', text: 'Die Wunde kostet gerade keine LP. Der Wundbruch wird durch sie stärker, Reinigen hilft.', secret: true },
  hypnosis: { name: 'Unter Einfluss', text: 'Handelt in dieser Runde nicht selbst. Reinigen befreit den Helden.', secret: true },
};
export const glossary = () => Object.entries(statusInfo).filter(([, x]) => !x.secret);

/** Regeltext mit den Zahlen, die mit den gesammelten Fundstücken wirklich gelten. */
export function statusText(id: string, relics: readonly string[]): string {
  const text = statusInfo[id]!.text;
  if (id === 'marked' && relics.includes('klingenoel')) return text.replace(`+${MARK_BONUS}`, `+${MARK_BONUS_OIL}`);
  if (id === 'wound' && relics.includes('salzkristall')) return text.replace(`${WOUND_DAMAGE} LP`, `${WOUND_DAMAGE_SALT} LP`);
  return text;
}

/** Die Wunde eines Helden mit den Runden, die ihm noch bleiben. */
export const woundText = (rounds: number, relics: readonly string[]): string => statusText('wound', relics).replace(`${WOUND_TICKS} Runden lang`, `noch ${rounds} ${rounds === 1 ? 'Runde' : 'Runden'}`);

export const flankText: Record<Flank, string> = { left: 'links', right: 'rechts' };
const both = (hp = 0, strength = 0) => [hp ? `+${hp} LP` : '', strength ? `+${strength} Schaden` : ''].filter(Boolean).join(' und ');

export interface Trait { name: string; text: string }

const bonusTrait: Record<Exclude<Bonus['when'], 'partner'>, (n: number) => Trait> = {
  open: (n) => ({ name: 'Sperrspitze', text: `+${n} Schaden, wenn das Ziel am Rundenende weniger als ${OPEN_BLOCK} Block hat.` }),
  wounded: (n) => ({ name: 'Blut im Nebel', text: `+${n} Schaden, wenn das Ziel am Rundenende noch verwundet ist.` }),
  tempo: (n) => ({ name: 'Staubresonanz', text: `Jeder eurer Angriffe gibt dem Schlag +${n} Schaden, höchstens +${n * MAX_TEMPO}. Reiner Schutz nimmt ${n} zurück.` }),
  loud: (n) => ({ name: 'Linsenladung', text: `+${n} Schaden, sobald ihr in der Runde eine Fähigkeit für ${LOUD_COST} oder mehr Energie einsetzt.` }),
};

/** Stand des Zuschlags in wenigen Worten, für die Absicht über dem Gegner. */
export function bonusNote(b: Bonus, now: number): string {
  switch (b.when) {
    case 'open': return now ? `+${now}, kaum Block` : `+${b.amount} abgewehrt`;
    case 'wounded': return now ? `+${now} auf die Wunde` : `+${b.amount} nur bei Wunde`;
    case 'tempo': return now ? `+${now} durch Beben` : `+${b.amount} je Angriff`;
    case 'loud': return now ? `+${now} Licht` : `+${b.amount} ab ${LOUD_COST} Energie`;
    case 'partner': return now ? `+${now} im Verbund` : 'Partner fehlt';
  }
}

/** Reagiert ein Gegner auf Treffer, dann so. */
export function reactionTrait(r: Reaction): Trait {
  switch (r.kind) {
    case 'phase': return { name: 'Phasenpanzer', text: `Nimmt ihm derselbe Held zweimal nacheinander LP, erhält er ${r.block} Block. Einmal je Runde.` };
    case 'plate': return { name: 'Spröde Platte', text: `Der erste Treffer ab ${r.from} Schaden verliert ${r.less}. Dann ist sie bis zur nächsten Runde gebrochen.` };
    case 'parry': return { name: 'Parade', text: `Trifft derselbe Held zweimal nacheinander, verliert der zweite Treffer ${r.less} Schaden. Einmal je Runde.` };
  }
}

/** Steht der Partner aus dem Eid überhaupt mit im Feld? */
export const hasPartner = (d: EnemyDef, defs: EnemyDef[]): boolean => !!d.oath && defs.filter((o) => o.id === d.oath!.when).length > (d.id === d.oath.when ? 1 : 0);

/** Besonderheiten eines Gegners in ganzen Sätzen, für Infofeld und Handbuch. */
export function traits(d: EnemyDef): Trait[] {
  const out: Trait[] = [];
  if (d.flight) out.push({name:'Flug',text:'Fliegt in ungeraden Runden. Einzelangriffe verfehlen; Flächenschaden holt sie herunter. In geraden Runden und beim Aufladen ist sie am Boden.'});
  const attacks = d.script.filter((m) => m.kind === 'attack');
  if (d.flank) out.push({ name: 'Flanke', text: `Greift immer von ${flankText[d.flank]} an. Schaut ihr nach ${flankText[d.flank]}, trifft jeden ${FACING_GUARD} Schaden weniger.` });
  if (d.reacts) out.push(reactionTrait(d.reacts));
  const bonus = attacks.find((m) => m.bonus)?.bonus;
  if (bonus) out.push(bonus.when === 'partner' ? { name: 'Verbund', text: `+${bonus.amount} Schaden, solange ${enemyById[bonus.partnerId]?.name ?? 'der Partner'} noch lebt. Nicht stapelbar.` } : bonusTrait[bonus.when](bonus.amount));
  const tracked = attacks.find((m) => m.pick === 'busiest');
  if (tracked) out.push({ name: 'Messwerk', text: `${tracked.heavy ? 'Der schwere Schlag' : `Der Angriff mit ${tracked.damage}`} trifft den Helden, der in der Runde am meisten Energie eingesetzt hat.` });
  if (attacks.some((m) => m.order)) out.push({ name: 'Taktbefehl', text: 'Verbietet einmal eure meistgenutzte Fähigkeit. Setzt ihr sie trotzdem ein, braucht sie 1 Runde länger.' });
  const call = d.script.find((m, i) => m.kind === 'charge' && d.script[i + 1]?.kind === 'buff');
  if (call?.kind === 'charge') out.push({ name: 'Rufcode', text: `Kündigt eine Verstärkung für alle an. ${call.threshold} LP-Verlust in dieser Runde brechen sie ab.` });
  const seed = d.script.find((m, i) => m.kind === 'charge' && d.script[i + 1]?.kind === 'mend'), mend = d.script.find((m) => m.kind === 'mend');
  if (seed?.kind === 'charge' && mend?.kind === 'mend') out.push({ name: mend.self ? 'Selbstheilung' : 'Samenkorn', text: `Kündigt eine Heilung an: bis zu ${mend.amount} LP ${mend.self ? 'für sich selbst' : 'für den am stärksten verletzten Verbündeten'}, einmal im Kampf. ${seed.threshold} LP-Verlust in dieser Runde brechen sie ab.` });
  if (d.bounty) out.push({ name: 'Wasserpfand', text: `Zieht nach zwei Angriffen ab. Besiegt ihr ihn vorher, gibt es ${d.bounty} Wasser extra.` });
  if (d.sluice) out.push({ name: 'Schleuse', text: `Lädt er die Flut, könnt ihr einmal für ${d.sluice.cost} Energie Wasser ableiten: Welle −${d.sluice.less} für jeden. Oder ihr brecht sie mit Schaden.` });
  if (d.shifts) out.push({ name: 'Wechselschicht', text: 'Mehrere arbeiten versetzt: Einer schlägt, einer stört, einer ruht.' });
  if (d.summon) out.push({ name: 'Verstärkung', text: `Ruft bei ${d.summon.at.map((x) => `${Math.round(x * 100)} %`).join(' und ')} LP je einmal: ${d.summon.unit.name}, ${d.summon.unit.maxHp} LP. Der Ruf kostet einen Angriff.` });
  if (d.oath) {
    const who = d.oath.when === d.id ? 'der andere' : enemyById[d.oath.when]?.name ?? 'der Partner';
    out.push(d.oath.call ? { name: 'Ersatz', text: `Fällt ${who}, kommt in der nächsten Runde einmal ${d.oath.call.name}, ${d.oath.call.maxHp} LP.` } : { name: 'Letzte Pflicht', text: `Fällt ${who}, gibt es in der nächsten Runde einmalig ${both(d.oath.hp, d.oath.strength)}.` });
  }
  if (d.script2) out.push({ name: 'Zweite Haltung', text: `Ab ${Math.round((d.phaseAt ?? 0.5) * 100)} % LP ändert sich das Muster.` });
  if (d.scriptAlone) out.push({ name: 'Allein', text: 'Steht niemand mehr neben ihm, gilt ein anderes Muster.' });
  return out;
}

/** Der eine Satz zu Beginn eines Kampfs, in dem Verstärkung droht. Bosse verraten nichts: Man lernt sie im Kampf kennen. */
export function openingHint(defs: EnemyDef[]): string {
  const caller = defs.find((d) => d.summon && d.tier !== 'boss');
  return caller ? `Bei ${caller.summon!.at.map((x) => `${Math.round(x * 100)} %`).join(' und ')} LP kommt Verstärkung. Der Ruf kostet einen Angriff.` : '';
}

/** Was das Handbuch über einen Gegner sagt. Bei Bossen nichts außer Name, Bild und LP. */
export const bookEntry = (d: EnemyDef): { line: string; script: EnemyDef['script']; traits: Trait[] } | null => (d.tier === 'boss' ? null : { line: d.line, script: d.script, traits: traits(d) });

/** Was Gegner der Expedition je Welt zusätzlich haben. */
export function pushText(): string[] {
  const more = (p: Push) => (p.hp === 1 && !p.damage ? 'ohne Zuschlag' : `+${Math.round((p.hp - 1) * 100)} % LP, +${p.damage} Schaden`);
  return worlds.map((w, i) => `${w.name}: Gegner ${more(expeditionFoes[i]!.foe)}, Boss ${more(expeditionFoes[i]!.boss)}.`);
}

/** Der erste Gegner, dessen Eigenart noch niemand erklärt hat. Bosse bleiben unerklärt. */
export function introduce(defs: EnemyDef[], met: readonly string[]): { id: string; text: string } | null {
  for (const d of defs) {
    const own = d.tier === 'boss' || met.includes(d.id) ? undefined : traits({ ...d, oath: hasPartner(d, defs) ? d.oath : undefined, scriptAlone: undefined })[0];
    if (own) return { id: d.id, text: `${d.name}, ${own.name}: ${own.text}` };
  }
  return null;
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
