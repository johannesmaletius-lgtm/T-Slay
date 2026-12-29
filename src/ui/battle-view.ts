import { BURST, COMMAND, CORE_BLOCK, CRACK_BONUS, GAUGE_MAX, WAVE_HEROES, woundsHeld,
  HYPNOSIS, LOST, STAND, TRAIL, NEXT_BLOCK, CORRODE, RENEW, RALLY, SEED_HEAL, cloneSource, alive, bonusOf, chargedDamage, endRound, facedDamage, forecast, has, itemTargets, legalTargets, openSluice, previewAction, previewItem, reasonText, setFacing, shiftIsFire, skillInfo, skillsOf, sluiceInfo, stormIn, unitById, useItem, useSkill, validateAction,
  type Forecast, type Preview, type UseResult,
} from '../core/battle';
import type { Act } from '../core/coop';
import type { BattleEvent, BattleState, EnemyUnit, HeroUnit, Intent, Flank, SkillDef } from '../core/types';
import { ownerOf, skillById } from '../content/heroes';
import { itemById } from '../content/items';
import { modById } from '../content/mods';
import { worlds } from '../content/worlds';
import { factionFor, factionId } from '../content/factions';
import { factionBadge } from './faction';
import { figureEl, figureSize, portraitEl } from './art';
import { icon } from './art/icons';
import { clear, h } from './dom';
import { help, describeBattleSkill } from './context-help';
import { sfx } from './sound';
import { strikeOf } from './sound-scenes';
import { bonusNote, bookEntry, describeSkill, facedSentence, flankText, hasPartner, moveText, moveValue, openingHint, reactionTrait, skillBrief, statusInfo, statusText, traits, woundText } from './text';

/** Zu zweit rechnet nicht die Ansicht: Sie meldet, was gewünscht ist, und zeigt über `receive`, was gilt. */
export interface CoopSeat {
  /** Die Helden dieses Geräts. */
  mine: string[];
  use(act: Act): void;
  toggleReady(): void;
  aim(skillId: string | null): void;
  status(): { ready: boolean; partnerReady: boolean; text: string };
}

export interface BattleViewOptions {
  state: BattleState;
  act: number;
  tier: string;
  speed: () => number;
  motion: () => boolean;
  tutorial: boolean;
  topRight: HTMLElement;
  onChange(state: BattleState): void;
  onEnd(state: BattleState): void;
  /** Die Bewegung nach einer Aktion ist zu Ende. */
  onSettled?(): void;
  /** Ein Gegner wurde zum Ansehen angetippt. */
  onInspect?(): void;
  /** Erklärt beim ersten Treffen die Eigenart eines Gegners. */
  intro?: string | undefined;
  /** Großes Bild eines Bosskampfs. */
  arena: string | null;
  onTutorialDone(): void;
  coop?: CoopSeat;
}

interface UnitEls {
  root: HTMLButtonElement; fig: HTMLElement; tag: HTMLElement; bar: HTMLElement; fill: HTMLElement; loss: HTMLElement; hp: HTMLElement; block: HTMLElement; status: HTMLElement; chip: HTMLElement; floats: HTMLElement;
}

const KEYS = ['Q', 'W', 'E'];
/** Warum ein Gegenstand gerade nichts bewirken würde. */
const noUse: Record<string, string> = { item_rauchkapsel: 'Gerade greift niemand an', item_klarsalz: 'Niemand hat einen negativen Zustand' };
/** So viele Brutlinge stehen höchstens einzeln da. Auf einem flachen Handy ist neben dem Boss nur für vier Platz. */
const swarm = (): number => (window.matchMedia('(orientation: landscape) and (max-height: 520px)').matches ? 4 : 8);

/** Kurzzeichen statt ganzer Sätze. Vorgelesen wird die volle Beschreibung am Knopf. */
function briefRow(def: SkillDef, mod?: string, uses = Infinity): HTMLElement {
  const item = (glyph: string | null, text: string) => h('span.effect', glyph ? h('i', { html: icon(glyph) }) : null, text);
  return h('span.brief-effects', { 'aria-hidden': true }, ...skillBrief(def).map((x) => item(x.icon, x.text)), mod ? item(`mod_${mod}`, '') : null, Number.isFinite(uses) ? item(null, `${uses}×`) : null);
}

/** Lange Wörter laufen schmaler, damit der Preis daneben frei bleibt. Die Stufe einer Verbesserung zeigt in der ruhigen Ansicht nur die Raute. */
function skillTitle(full: string): HTMLElement {
  const [name, grade] = full.split(' · ') as [string, string?];
  // Für die längsten Wörter reicht auch das nicht, sie dürfen an der Fuge umbrechen.
  const fold = name.replace(/(\p{L}{9,})(schlag)$/u, '$1\u00AD$2');
  return h('span.title', { class: Math.max(...name.split(' ').map((x) => x.length)) >= 11 ? 'long' : '' }, fold, grade ? h('span.grade', ` · ${grade}`) : null);
}

export class BattleView {
  readonly el: HTMLElement;
  private s: BattleState;
  private units = new Map<string, UnitEls>();
  private hero: string;
  private skill: string | null = null;
  private inspect: string | null = null;
  private busy = false;
  private skip = false;
  /** Auswahl, die während einer Animation getippt wurde. Läuft danach, in derselben Reihenfolge. */
  private queue: (() => void)[] = [];
  /** Züge, die während einer Animation vom anderen Gerät kamen. */
  private inbox: [BattleState, BattleEvent[]][] = [];
  private mate = h('div.mate-state');
  /** Bewegungen von Heldenzügen, die noch nebenher laufen. */
  private trail: Promise<void> = Promise.resolve();
  /** Ein Finger liegt auf. Neu gezeichnet wird erst danach, sonst träfe der Tipp einen Knopf, den es nicht mehr gibt. */
  private held = false;
  private readyAt = -1000;
  /** Figur, deren Antippen die laufende Aktion ausgelöst hat. Ihr zweiter Tipp wählt niemanden aus. */
  private aimed: string | null = null;
  private dead = false;
  private stage = h('div.stage');
  private foes = h('div.side.foes');
  /** Hier steht die Brut eines Bosses, eng beieinander. Fehlt, solange niemand brütet. */
  private brood: HTMLElement | null = null;
  /** Steht ein Brutling nur noch als Teil einer Karte da, führt seine ID zu ihr. */
  private packs = new Map<string, UnitEls>();
  private gaze: HTMLElement | null = null;
  private plane: HTMLElement | null = null;
  /** Bleibt ein und derselbe Knopf, damit die Tastatur ihn nicht verliert. */
  private sluice = h('button.sluice', { type: 'button', hidden: true, onclick: () => this.drain() });
  private threads = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  private banner = h('div.banner', { 'aria-live': 'polite' });
  private info = h('aside.info');
  private hud = h('footer.hud');
  private roundEl = h('div.round');
  private hint = h('div.hint', { role: 'status' });
  /** Zeigt die Leiste den Beutel statt der Fähigkeiten? */
  private bag = false;
  private item: number | null = null;
  private tutorialStep = 0;
  private abort = new AbortController();
  private observer: ResizeObserver;

  constructor(private o: BattleViewOptions) {
    this.s = o.state;
    this.hero = this.firstHero();
    this.threads.classList.add('threads');
    this.threads.setAttribute('aria-hidden', 'true');
    const team = h('div.side.team');
    // Links nach rechts: hinten bis vorne. Slot 0 steht dem Gegner am nächsten.
    [...this.s.heroes].reverse().forEach((u) => team.append(this.buildUnit(u)));
    if (o.arena) this.plane = h('div.plane', h('img', { src: o.arena, alt: '', onerror: () => this.dropArena() }));
    this.s.enemies.forEach((u) => this.addFoe(u));
    this.stage.append(this.threads, team, this.foes, this.sluice, this.banner, this.info);
    if (this.s.facing) {
      const side = (to: Flank) => h('button', { type: 'button', 'data-to': to, 'aria-label': `Blick nach ${flankText[to]}`, title: `Blick nach ${flankText[to]}`, ...help('Blickrichtung', `Dreht die Gruppe nach ${flankText[to]}. Kostet keine Energie. Die Zahlen über Helden und Gegnern zeigen sofort, was sich ändert.`), onclick: () => this.turn(to) }, h('i', { html: icon('arrow') }), h('span', to === 'left' ? 'Links' : 'Rechts'));
      this.gaze = h('div.gaze', { role: 'group', 'aria-label': 'Blickrichtung', title: 'Pfeiltasten links und rechts' }, side('left'), h('small', 'Blick'), side('right'));
      this.stage.classList.add('flanks');
      this.stage.append(this.gaze);
    }
    this.el = h('section.battle', { class: `tier-${o.tier}`, 'aria-label': 'Kampf' }, this.plane ? h('div.arena', { 'data-lift': o.act === 2 || o.state.enemies[0]!.defId === 'stimmweberin' ? '' : null }, this.plane) : null, h('header.top', this.roundEl, o.coop ? this.mate : null, o.topRight), this.stage, this.hint, this.hud);
    this.stage.addEventListener('click', (e) => { if (!(e.target as Element).closest('.unit,.info,.sluice')) this.cancel(); });
    this.el.addEventListener('pointerdown', () => { if (this.busy) this.skipMotion(); });
    if (o.coop) {
      const free = () => { if (!this.held) return; this.held = false; if (!this.busy && !this.dead) this.catchUp(); };
      let late = 0;
      // Meldet das Gerät das Loslassen nie, geht es trotzdem bald weiter.
      this.el.addEventListener('pointerdown', () => { this.held = true; window.clearTimeout(late); late = window.setTimeout(free, 1500); }, { capture: true });
      this.el.addEventListener('click', free);
      for (const x of ['pointerup', 'pointercancel']) window.addEventListener(x, () => window.setTimeout(free, 60), { signal: this.abort.signal });
    }
    window.addEventListener('keydown', (e) => this.onKey(e), { signal: this.abort.signal });
    this.observer = new ResizeObserver(() => this.drawThreads());
    this.observer.observe(this.stage);
    this.sync();
    if (this.s.round === 1 && this.s.acted.length === 0) void this.showBanner('Runde 1');
  }

  destroy(): void {
    this.dead = true;
    this.abort.abort();
    this.observer.disconnect();
  }

  private isMine(uid: string): boolean { return !this.o.coop || this.o.coop.mine.includes(uid); }
  private firstHero(): string { const up = alive(this.s.heroes); return (up.find((u) => this.isMine(u.uid)) ?? up[0])?.uid ?? ''; }

  // ---------- Zu zweit ----------

  /**
   * Ein gültiger Zug, der eigene oder der des anderen. Züge der Helden gelten sofort und sperren nichts, ihre Bewegung läuft nebenher:
   * So handelt niemand langsamer, weil der andere gerade zuschlägt. Nur Gegnerphase und Kampfende werden in Ruhe gezeigt.
   */
  receive(state: BattleState, events: BattleEvent[]): void {
    if (this.busy || this.held) return void this.inbox.push([state, events]);
    if (state.phase !== 'player' || events[0]?.type === 'enemyPhase') return void this.commit(state, events);
    this.s = state;
    this.skip = false;
    this.o.onChange(state);
    // Der andere kann inzwischen die Energie oder das Ziel genommen haben.
    if ((this.skill && this.whyNot(this.skill)) || (this.item !== null && this.whyNoItem(this.item))) this.drop();
    this.sync();
    this.trail = Promise.all([this.trail, this.play(events, true)]).then(() => {});
  }

  private catchUp(): void { for (const x of this.inbox.splice(0)) this.receive(...x); }

  /** Der Kampf ist gleich geblieben, aber der andere ist fertig, zielt oder ist weg. Die Leiste bleibt stehen, damit kein Tipp verloren geht. */
  refresh(): void {
    this.renderMate();
    const b = this.hud.querySelector<HTMLElement>('.end .cta');
    if (b) this.paintEnd(b);
  }

  private paintEnd(b: HTMLElement): void {
    const s = this.s, coop = this.o.coop?.status();
    const playable = s.phase === 'player' && (openSluice(s).ok || s.heroes.some((u) => u.hp > 0 && skillsOf(s, u.defId).some((k) => !this.whyNot(k.id))));
    b.classList.toggle('quiet', playable || !!coop?.ready);
    b.textContent = !coop || (coop.partnerReady && !coop.ready) ? 'Runde beenden' : coop.ready ? 'Doch noch nicht' : 'Fertig';
  }

  refuse(text: string): void {
    this.aimed = null;
    sfx.deny();
    this.say(text);
  }

  private renderMate(): void {
    const x = this.o.coop?.status();
    if (!x) return;
    this.mate.textContent = x.text;
    this.mate.classList.toggle('ready', x.partnerReady);
  }

  // ---------- Aufbau ----------

  /** Gerufene stehen vorne. Wer schon gefallen ist, macht ihnen Platz. */
  private addFoe(u: EnemyUnit): void {
    if (this.isBrood(u)) {
      this.buildUnit(u).classList.add('tiny');
      if (!this.brood) {
        this.brood = h('div.brood');
        this.foes.classList.add('has-brood');
        this.foes.prepend(this.brood);
      }
      return;
    }
    if (u.caller) {
      if (u.hp <= 0) return void this.buildUnit(u);
      this.foes.querySelectorAll('.unit.down').forEach((x) => x.remove());
      this.foes.prepend(this.buildUnit(u));
    } else this.foes.append(this.buildUnit(u));
    this.foes.dataset.count = String(this.foes.children.length);
  }

  private isBrood(u: EnemyUnit | undefined): boolean { return !!u?.caller && !!this.s.defs[u.caller]?.brood; }

  /**
   * Wenige Brutlinge stehen einzeln da. Werden es zu viele, gibt es je angegriffenem Helden eine Karte mit der genauen Anzahl:
   * So bleibt sichtbar, wie viel wen trifft, und ein Treffer nimmt einen davon weg.
   */
  private renderBrood(): void {
    if (!this.brood) return;
    const young = alive(this.s.enemies).filter((u) => this.isBrood(u)), packed = young.length > swarm();
    const aimed = packed && this.aimTargets().includes(young[0]!.uid);
    const groups = new Map<string, EnemyUnit[]>();
    for (const u of young) {
      const key = packed && u.intent?.kind === 'attack' ? u.intent.targetId : u.uid;
      groups.set(key, [...(groups.get(key) ?? []), u]);
    }
    this.packs.clear();
    const roots = [...groups.values()].map((list) => {
      const u = list[0]!, e = this.units.get(u.uid)!, n = list.length;
      e.root.classList.toggle('pack', packed);
      e.root.dataset.n = String(n);
      if (!packed) return e.root;
      for (const x of list) this.packs.set(x.uid, e);
      const sum = list.reduce((a, x) => a + (x.intent?.kind === 'attack' ? x.intent.damage : 0), 0), to = u.intent?.kind === 'attack' ? unitById(this.s, u.intent.targetId)?.name ?? '' : '';
      e.hp.textContent = `×${n}`;
      // Ein Treffer gilt einem davon, eine Fläche allen: Die Karte zeigt, wie viele danach noch da sind.
      const after = aimed ? this.aimPreview(u.uid).after : undefined;
      if (after) {
        const stay = list.filter((x) => (unitById(after, x.uid)?.hp ?? 0) > 0).length;
        e.chip.innerHTML = `<span><b>${stay === n ? 'ohne Wirkung' : stay ? `×${n} → ×${stay}` : 'alle besiegt'}</b></span>`;
      }
      const main = e.tag.querySelector('.main b');
      if (main) main.textContent = String(sum);
      const text = `${n} × ${u.name}, je 1 LP. Zusammen greifen sie ${to} mit ${n} einzelnen Treffern an, insgesamt ${sum} Schaden. Ein Treffer von euch besiegt einen davon.`;
      e.root.setAttribute('aria-label', text);
      e.root.dataset.help = e.tag.title = e.tag.dataset.help = text;
      return e.root;
    });
    this.brood.classList.toggle('packed', packed);
    this.brood.style.setProperty('--cols', String(packed ? Math.min(2, roots.length) : roots.length <= 2 ? 1 : roots.length <= 4 ? 2 : roots.length <= 6 ? 3 : 4));
    if (roots.length !== this.brood.children.length || roots.some((x, i) => x !== this.brood!.children[i])) this.brood.replaceChildren(...roots);
  }

  /** Ein Brutling aus einer Karte ist fort. Die Karte fällt erst mit dem letzten. */
  private shrink(uid: string): boolean {
    const e = this.packs.get(uid);
    if (!e) return false;
    const n = Number(e.root.dataset.n) - 1;
    e.root.dataset.n = String(n);
    e.hp.textContent = `×${n}`;
    e.root.classList.toggle('down', n <= 0);
    e.fig.classList.toggle('down', n <= 0);
    return true;
  }

  /** Ohne Arenabild bekommen die Klauen gewöhnliche Figuren. */
  private dropArena(): void {
    this.el.querySelector('.arena')?.remove();
    this.plane = null;
    for (const e of this.units.values()) {
      if (!e.root.classList.contains('claw-unit')) continue;
      e.fig.classList.remove('claw');
      e.chip.before(e.fig);
      e.root.classList.remove('claw-unit');
    }
  }

  private buildUnit(u: HeroUnit | EnemyUnit): HTMLElement {
    const size = figureSize(u.defId);
    const e: UnitEls = {
      root: h('button.unit', { class: `${u.side}${this.o.coop && u.side === 'hero' && this.isMine(u.uid) ? ' mine' : ''}`, type: 'button', 'data-uid': u.uid, 'data-def': u.defId, style: `--w:${size.w};--h:${size.h}` }) as HTMLButtonElement,
      fig: figureEl(u.defId), tag: h('div.tag'), bar: h('div.bar'), fill: h('i.fill'), loss: h('i.loss'), hp: h('span.hp'), block: h('span.block'), status: h('span.status'), chip: h('div.chip'), floats: h('div.floats'),
    };
    e.bar.append(e.fill, e.loss);
    const def = u.side === 'enemy' ? this.s.defs[u.uid]! : null;
    if (def?.flank) e.root.dataset.flank = def.flank;
    const faction = factionId(u.defId);
    if (faction) e.root.dataset.faction = faction;
    if (def?.flank && this.plane) {
      // Die Klauen gehören zum Riesen: Sie liegen auf der Arenafläche und nicht im Raster der Bühne.
      e.fig.dataset.flank = def.flank;
      e.fig.classList.add('claw');
      this.plane.append(e.fig);
      e.root.classList.add('claw-unit');
    }
    if (def?.summon) for (const x of def.summon.at) e.bar.append(h('i.notch', { style: `left:${x * 100}%` }));
    // Bei den Klauen sagt die Seite des Bildschirms schon, welche es ist.
    const name = def?.flank ? h('span.name', h('span.full-name', u.name), h('span.compact-name', 'Klaue')) : h('span.name', u.name);
    e.root.append(e.tag, h('div.body', h('i.shadow'), e.root.classList.contains('claw-unit') ? null : e.fig, e.chip, e.floats), h('div.plate', h('div.row', h('span.name-group', factionBadge(u.defId), name), e.status), e.bar, h('div.row', e.hp, e.block)));
    e.root.addEventListener('click', (ev) => { if (ev.detail > 0) e.root.blur(); this.clickUnit(u.uid); });
    e.root.addEventListener('pointerenter', () => { e.root.classList.add('hot'); this.drawThreads(); });
    e.root.addEventListener('pointerleave', () => { e.root.classList.remove('hot'); this.drawThreads(); });
    this.units.set(u.uid, e);
    return e.root;
  }

  // ---------- Eingabe ----------

  private onKey(e: KeyboardEvent): void {
    if (document.querySelector('.modal') || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    const k = e.key.toLowerCase();
    if (this.busy) {
      this.skipMotion();
      if (/^([1-5qwebs]|arrowleft|arrowright)$/.test(k)) this.queue.push(() => { this.skill = null; this.onKey(e); });
      return;
    }
    const row = [...this.s.heroes].reverse();
    if ('1234'.includes(k)) { const u = row[Number(k) - 1]; if (u) this.selectHero(u.uid); }
    else if (KEYS.map((x) => x.toLowerCase()).includes(k)) { const i = KEYS.indexOf(k.toUpperCase()), sk = this.bag ? undefined : unitById(this.s, this.hero) && skillsOf(this.s, this.hero)[i]; if (this.bag) { if (this.s.items?.[i]) this.clickItem(i); } else if (sk) this.clickSkill(sk.id); }
    else if (k === 'b' || k === '5') this.openBag();
    else if (k === 'arrowleft' || k === 'arrowright') { if (this.gaze) { e.preventDefault(); this.turn(k === 'arrowleft' ? 'left' : 'right'); } }
    else if (k === 's') this.drain();
    else if (k === 'escape') this.cancel();
    // Wer mit Tab auf einem Knopf steht, löst mit der Leertaste diesen Knopf aus. Sonst endet die Runde.
    else if (k === ' ' && !document.activeElement?.matches('button:focus-visible')) { e.preventDefault(); void this.finishRound(); }
    else return;
  }

  private selectHero(uid: string): void {
    if (this.busy) return void this.queue.push(() => this.selectHero(uid));
    const u = unitById(this.s, uid);
    if (!u || u.side !== 'hero' || u.hp <= 0) return;
    if (this.hero !== uid || this.bag) sfx.tap();
    this.hero = uid;
    this.bag = false;
    this.drop();
    this.inspect = null;
    this.sync();
  }

  // ---------- Beutel ----------

  private openBag(): void {
    if (this.busy) return void this.queue.push(() => this.openBag());
    if (!this.s.items?.length || this.bag) return;
    sfx.tap();
    this.bag = true;
    this.drop();
    this.inspect = null;
    this.sync();
  }

  private clickItem(i: number): void {
    if (this.busy) return;
    const why = this.whyNoItem(i);
    if (why) { sfx.deny(); this.say(why); return; }
    if (this.item === i) {
      const t = itemTargets(this.s, i);
      return this.aimGroup() ? void this.act() : t.length === 1 ? void this.act(t[0]) : this.cancel();
    }
    sfx.select();
    this.item = i;
    this.inspect = null;
    this.sync();
  }

  private whyNoItem(i: number): string | null {
    if (this.s.itemRound === this.s.round) return reasonText.item;
    return itemTargets(this.s, i).length ? null : noUse[this.s.items![i]!] ?? 'Alle sind bei vollen LP';
  }

  // ---------- Zielen: Fähigkeit oder Gegenstand ----------

  private drop(): void { this.skill = null; this.item = null; }
  private aimTargets(): string[] { return this.skill ? legalTargets(this.s, this.skill) : this.item !== null ? itemTargets(this.s, this.item) : []; }
  private aimGroup(): boolean { return this.skill ? skillInfo(this.s, this.skill).def.target === 'all-living-allies' : this.item !== null && itemById[this.s.items![this.item]!]!.target === 'team'; }
  private aimPreview(uid: string): Preview {
    const targetId = this.aimGroup() ? undefined : uid;
    return this.skill ? previewAction(this.s, { actorId: skillInfo(this.s, this.skill).owner, skillId: this.skill, targetId }) : previewItem(this.s, this.item!, targetId);
  }

  private clickSkill(skillId: string): void {
    if (this.busy) return void this.queue.push(() => { this.selectHero(skillInfo(this.s, skillId).owner); this.clickSkill(skillId); });
    const v = this.whyNot(skillId);
    if (v) {
      sfx.deny();
      this.say(v);
      return;
    }
    if (this.skill === skillId) {
      const info = skillInfo(this.s, skillId);
      const t = legalTargets(this.s, skillId);
      // Nochmal tippen führt aus, wenn es nichts zu wählen gibt.
      if (info.def.target === 'all-living-allies') return void this.act();
      if (t.length === 1) return void this.act(t[0]);
      return this.cancel();
    }
    sfx.select();
    this.skill = skillId;
    this.inspect = null;
    if (this.tutorialStep === 0) this.tutorialStep = 1;
    this.sync();
  }

  /** Grund für eine Sperre oder null. */
  private whyNot(skillId: string): string | null {
    return this.isMine(ownerOf[skillId]!) ? this.blocked(skillId) : 'Diesen Helden führt dein Mitspieler';
  }

  /** Dasselbe allein nach den Kampfregeln, egal wer den Helden führt. */
  private blocked(skillId: string): string | null {
    const info = skillInfo(this.s, skillId);
    const targets = legalTargets(this.s, skillId);
    const v = validateAction(this.s, { actorId: info.owner, skillId, targetId: targets[0] });
    if (v.ok) return null;
    if (v.reason === 'control') return `${unitById(this.s, info.owner)!.name} setzt diese Runde aus. Reinigen weckt.`;
    if (v.reason === 'hypnosis') return `${unitById(this.s, info.owner)!.name} steht unter Einfluss. Reinigen befreit.`;
    if (v.reason === 'cooldown') return info.usedNow ? 'In dieser Runde schon eingesetzt' : `Wieder bereit in ${info.lockedRounds} ${info.lockedRounds === 1 ? 'Runde' : 'Runden'}`;
    if (v.reason === 'target') {
      const does = new Set(info.def.effects.map((fx) => fx.type));
      if (does.has('cloneHit')) return 'Erst muss ein anderer Held in dieser Runde gezielt angreifen';
      if (does.has('shareLife')) return 'Braucht einen verletzten anderen Helden und mehr als 1 eigene LP';
      if (does.has('intercept')) return this.s.flags['guard'] ? 'Fängt in dieser Runde schon einen Angriff ab' : 'Braucht einen anderen lebenden Helden';
      if (does.has('sleep')) return 'Alle Gegner fliegen oder sind kurz geschützt';
      return 'Gerade gibt es dafür kein Ziel';
    }
    return reasonText[v.reason!];
  }

  private clickUnit(uid: string): void {
    const u = unitById(this.s, uid);
    if (this.busy) { if (u?.side === 'hero' && uid !== this.aimed) this.selectHero(uid); return; }
    if (!u || u.hp <= 0) return;
    // Der zweite Tipp eines Doppeltipps wählt niemanden aus. Im Solospiel fängt das die laufende Bewegung ab.
    if (this.o.coop && this.aimed === uid && !this.skill) return;
    if (this.o.coop && this.aimTargets().includes(uid)) window.setTimeout(() => { if (this.aimed === uid) this.aimed = null; }, 350);
    if (this.aimTargets().includes(uid)) { this.aimed = uid; return void this.act(this.aimGroup() ? undefined : uid); }
    if (u.side === 'hero') return this.selectHero(uid);
    this.drop();
    this.inspect = this.inspect === uid ? null : uid;
    sfx.tap();
    this.sync();
    this.o.onInspect?.();
  }

  private turn(to: Flank): void {
    if (this.busy) return void this.queue.push(() => this.turn(to));
    const r = setFacing(this.s, to);
    if (this.o.coop && r.ok && r.state !== this.s) { sfx.tap(); return this.o.coop.use({ k: 'face', to }); }
    if (!r.ok) { sfx.deny(); this.say('Der Blick folgt eurer letzten gezielten Aktion'); return; }
    if (r.state === this.s) return;
    sfx.tap();
    this.s = r.state;
    this.o.onChange(this.s);
    this.sync();
  }

  /** Schleuse öffnen: eine Teamaktion, deshalb ohne Held und ohne Ziel. */
  private drain(): void {
    if (this.busy) return void this.queue.push(() => this.drain());
    if (!sluiceInfo(this.s)) return;
    const r = openSluice(this.s);
    if (!r.ok) { sfx.deny(); this.say(reasonText[r.reason!]); return; }
    this.drop();
    this.inspect = null;
    if (this.o.coop) return this.o.coop.use({ k: 'sluice' });
    void this.commit(r.state, r.events);
  }

  private renderSluice(): void {
    const x = this.s.phase === 'player' ? sluiceInfo(this.s) : null, b = this.sluice;
    b.hidden = !x;
    if (!x) return;
    const can = openSluice(this.s).ok;
    b.classList.toggle('used', x.used);
    b.setAttribute('aria-disabled', String(!can));
    b.setAttribute('aria-label', x.used ? `Schleuse offen. Welle ${x.to} statt ${x.from} je Held` : `Schleuse öffnen für ${x.cost} Energie, Taste S. Welle ${x.from} wird ${x.to} je Held`);
    b.dataset.helpTitle = 'Schleuse';
    b.dataset.help = `Die Schleuse kostet ${x.cost} Energie und senkt den angekündigten Wellenschaden je Held von ${x.from} auf ${x.to}.` + (x.used ? ' Bereits geöffnet.' : '');
    b.innerHTML = x.used ? `${icon('sluice')}<span><b>Abgeleitet</b><small>Welle ${x.to} statt ${x.from}</small></span>`
      : `${icon('sluice')}<span><b>Schleuse öffnen</b><small>Welle ${x.from} → ${x.to} je&nbsp;Held</small></span><i>${icon('energy')}${x.cost}</i>`;
  }

  private showFacing(to: Flank | undefined): void {
    this.stage.classList.toggle('face-left', to === 'left');
    this.gaze?.querySelectorAll<HTMLElement>('button').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.to === to));
      b.setAttribute('aria-disabled', String(!!this.s.turned && b.dataset.to !== to));
    });
  }

  cancel(): void {
    if (this.busy || (!this.skill && this.item === null && !this.inspect)) return;
    this.drop();
    this.inspect = null;
    this.sync();
  }

  private async act(targetId?: string): Promise<void> {
    if (this.busy) return;
    if (this.o.coop) {
      const aim = targetId !== undefined ? { targetId } : {}, act: Act = this.skill ? { k: 'skill', skillId: this.skill, ...aim } : { k: 'item', index: this.item!, ...aim }, before = this.s;
      if (act.k === 'item') this.bag = false;
      this.drop();
      this.o.coop.use(act);
      // Gab es keinen neuen Stand, ist die Auswahl trotzdem weg.
      if (this.s === before && !this.inbox.length) this.sync();
      return;
    }
    const r: UseResult = this.skill ? useSkill(this.s, { actorId: skillInfo(this.s, this.skill).owner, skillId: this.skill, targetId }) : useItem(this.s, this.item!, targetId);
    if (!r.ok) { sfx.deny(); this.say(reasonText[r.reason!]); return; }
    if (this.item !== null) this.bag = false;
    this.drop();
    if (this.tutorialStep === 1) this.tutorialStep = 2;
    await this.commit(r.state, r.events);
  }

  private async finishRound(): Promise<void> {
    if (this.busy || this.s.phase !== 'player') return;
    if (this.o.coop) {
      // Der zweite Tipp eines Doppeltipps nähme „Fertig“ gleich wieder zurück.
      const now = performance.now();
      if (now - this.readyAt < 400) return;
      this.readyAt = now;
      sfx.tap();
      return this.o.coop.toggleReady();
    }
    this.drop();
    this.bag = false;
    this.inspect = null;
    if (this.tutorialStep >= 2) this.tutorialStep = this.s.round >= 2 ? 9 : 3;
    const r = endRound(this.s);
    await this.commit(r.state, r.events);
  }

  /** Der neue Zustand gilt sofort und wird gespeichert, erst danach läuft die Darstellung. */
  private async commit(next: BattleState, events: BattleEvent[]): Promise<void> {
    this.busy = true;
    this.skip = false;
    this.queue = [];
    if (events[0]?.type === 'enemyPhase') this.drop();
    this.s = next;
    this.o.onChange(next);
    this.el.classList.add('busy');
    this.renderHud();
    this.hint.classList.remove('on');
    clear(this.threads);
    this.stage.classList.remove('targeting');
    this.units.forEach((u) => { u.root.classList.remove('legal', 'illegal'); clear(u.chip); u.loss.style.width = '0'; if (u.root.classList.contains('hero')) clear(u.tag); });
    try {
      if (this.o.coop) await this.trail;
      await this.play(events);
    } finally {
      if (!this.dead) {
        this.busy = false;
        this.el.classList.remove('busy');
        if ((unitById(this.s, this.hero)?.hp ?? 0) <= 0) this.hero = this.firstHero();
        this.aimed = null;
        this.sync();
        if (this.inbox.length) {
          const kept = this.queue;
          this.catchUp();
          this.queue = kept;
          if (this.busy) return;
        }
        this.o.onSettled?.();
        if (this.s.phase !== 'player') this.o.onEnd(this.s);
        else for (const run of this.queue.splice(0)) run();
      }
    }
  }

  // ---------- Darstellung ----------

  private sync(): void {
    const s = this.s;
    const fc = s.phase === 'player' ? forecast(s) : {};
    const targets = this.aimTargets(), aiming = !!this.skill || this.item !== null;
    this.stage.classList.toggle('targeting', aiming);
    this.showFacing(s.facing);
    for (const u of s.enemies) if (!this.units.has(u.uid)) this.addFoe(u);
    for (const u of [...s.heroes, ...s.enemies]) {
      const e = this.units.get(u.uid)!;
      this.setHp(e, u.hp, u.maxHp);
      this.setBlock(e, u.block);
      this.setStatus(e, u);
      e.root.classList.toggle('down', u.hp <= 0);
      e.fig.classList.toggle('down', u.hp <= 0);
      e.root.classList.toggle('held', s.hypnosis?.heroUid === u.uid);
      e.root.classList.toggle('reborn', u.side === 'enemy' && !!u.reborn);
      e.root.classList.toggle('selected', u.uid === this.hero && !this.bag && s.phase === 'player');
      e.root.classList.toggle('spent', u.side === 'hero' && u.hp > 0 && !skillsOf(s, u.defId).some((k) => !this.blocked(k.id)));
      e.root.classList.toggle('legal', targets.includes(u.uid));
      e.root.classList.toggle('illegal', aiming && !targets.includes(u.uid));
      e.root.disabled = u.hp <= 0;
      const f = fc[u.uid];
      clear(e.chip);
      if (u.side === 'enemy') this.setIntent(e, u, u.intent);
      else this.setIncoming(e, u, f);
      this.setLoss(e, u, f?.loss ?? 0);
      if (targets.includes(u.uid)) this.setPreview(e, u, fc);
      e.root.setAttribute('aria-label', this.describeUnit(u, f));
      e.root.dataset.helpTitle = u.name;
      e.root.dataset.help = [this.describeUnit(u, f), ...[...e.status.querySelectorAll<HTMLElement>('[title]')].map(x => x.title),
        ...(u.side === 'enemy' ? (bookEntry(this.s.defs[u.uid]!)?.traits ?? []).map(t => t.name + ': ' + t.text) : skillsOf(s, u.defId).map(k => { const i = skillInfo(s, k.id); return i.def.name + ': ' + describeBattleSkill(i, s.energy, this.whyNot(k.id)); }))].join('\n\n');
    }
    this.renderBrood();
    this.renderTop();
    this.renderHud();
    this.renderSluice();
    this.renderInfo();
    this.renderHint();
    this.o.coop?.aim(this.skill);
    requestAnimationFrame(() => this.drawThreads());
  }

  private describeUnit(u: HeroUnit | EnemyUnit, f?: Forecast): string {
    if (u.hp <= 0) return `${u.name}, ausgefallen`;
    const parts = [u.name, `${u.hp} von ${u.maxHp} LP`];
    if (u.block) parts.push(`${u.block} Block`);
    if (u.side === 'enemy') {
      const faction = factionFor(u.defId); if (faction) parts.push(faction.name);
      if (u.marked) parts.push('markiert');
      if (u.strength) parts.push(`verstärkt um ${u.strength}`);
      if (u.intent) parts.push(facedSentence(this.s, u) + this.noteSentence(u, u.intent));
    } else {
      if (u.wound) parts.push(`Wunde für ${u.wound} ${u.wound === 1 ? 'Runde' : 'Runden'}`);
      if (u.jam) parts.push('gestört');
      if (this.s.hypnosis?.heroUid === u.uid) parts.push(this.heldText());
      if (f?.dies) parts.push('fällt am Rundenende');
      else if (f?.loss) parts.push(`verliert am Rundenende ${f.loss} LP`);
    }
    const preview = [...this.units.get(u.uid)!.chip.children].map((x) => x.textContent).join(', ');
    if (preview) parts.push(`Vorschau: ${preview}`);
    return parts.join(', ');
  }

  /** Was der Held unter Einfluss am Ende dieser Runde tut. */
  private heldText(): string {
    const x = this.s.hypnosis!, name = (uid: string) => unitById(this.s, uid)!.name;
    return x.skillId ? `unter Einfluss, trifft am Rundenende ${name(x.victimUid)} mit ${skillInfo(this.s, x.skillId).def.name} für ${x.damage} Schaden` : `unter Einfluss, gibt ${name(x.casterUid)} am Rundenende ${HYPNOSIS.block} Block`;
  }

  /** Was an der Absicht noch von euren Zügen abhängt. */
  private intentNote(u: EnemyUnit, it: Intent): string {
    if (it.kind === 'sweep' && it.burst) return `+${BURST.perWound} je Wunde`;
    if (it.kind === 'charge' && it.next.kind === 'sweep' && it.next.burst) return `+${BURST.perWound} je Wunde`;
    if (it.kind === 'sweep' && it.builds) return `Druck ab ${WAVE_HEROES} Getroffenen`;
    if (it.kind !== 'attack') return '';
    const notes: string[] = [];
    if (it.seal) notes.push('fällt mit dem Block');
    if (it.order) notes.push(`verbietet ${skillInfo(this.s, it.order).def.name}`);
    if (it.tracks) notes.push('folgt der Energie');
    if (it.bonus && !it.targetId.startsWith('e')) notes.push(bonusNote(it.bonus, bonusOf(this.s, u)));
    return notes.join(' · ');
  }

  private noteSentence(u: EnemyUnit, it: Intent): string {
    const note = this.intentNote(u, it);
    return note && `. ${note[0]!.toUpperCase()}${note.slice(1)}`;
  }

  private setHp(e: UnitEls, hp: number, max: number): void {
    e.fill.style.width = `${(100 * hp) / max}%`;
    e.hp.textContent = `${hp}/${max}`;
    e.hp.dataset.helpTitle = 'Lebenspunkte (LP)';
    e.hp.dataset.help = `${hp} von ${max} LP. Schaden, der durch den Block kommt, kostet LP. Bei 0 LP fällt die Figur aus.`;
    e.hp.dataset.helpDirect = '';
    e.root.dataset.hp = String(hp);
    e.root.dataset.max = String(max);
  }

  private setBlock(e: UnitEls, block: number): void {
    e.block.innerHTML = block > 0 ? `${icon('block')}<b>${block}</b>` : '';
    e.root.classList.toggle('shielded', block > 0);
    e.block.dataset.helpTitle = 'Block';
    e.block.dataset.help = `${block} Block fängt so viel eingehenden Schaden ab. Block verfällt zu Beginn der nächsten Runde. Schaden durch bereits bestehende Wunden umgeht Block.`;
    e.block.dataset.helpDirect = '';
  }

  private setLoss(e: UnitEls, u: { hp: number; maxHp: number }, loss: number, active = false): void {
    const n = Math.min(loss, u.hp);
    e.loss.style.width = `${(100 * n) / u.maxHp}%`;
    e.loss.style.left = `${(100 * (u.hp - n)) / u.maxHp}%`;
    e.loss.classList.toggle('active', active);
  }

  private setStatus(e: UnitEls, u: HeroUnit | EnemyUnit): void {
    const list: [cls: string, value: string | number, title?: string][] = [];
    e.root.classList.toggle('airborne', !!u.airborne);
    e.root.classList.toggle('cloaked', u.side === 'hero' && !!u.cloaked);
    if (u.control) list.push([u.control.kind, u.control.round > this.s.round ? 'danach' : '']);
    else if ((u.controlWard ?? 0) >= this.s.round) list.push(['controlWard', '']);
    if (u.side === 'enemy' && u.storedEnergy) list.push(['storedEnergy', u.storedEnergy]);
    if (u.airborne) list.push(['flight', '']);
    if (u.side === 'hero' && u.cloaked) list.push(['cloak', '']);
    if (u.side === 'enemy') {
      if (u.marked) list.push(['marked', '']);
      if (this.s.flags[CORRODE + u.uid]) list.push(['corrode', this.s.flags[CORRODE + u.uid]!]);
      if (this.s.flags[TRAIL + u.uid]) list.push(['trail', `+${this.s.flags[TRAIL + u.uid]}`]);
      if (u.strength > 0) list.push(['strength', `+${u.strength}`]);
      const def = this.s.defs[u.uid]!;
      if (u.hp > 0 && def.gauge && u.gauge) list.push([u.gauge >= GAUGE_MAX ? 'gauge st-due' : 'gauge', `${u.gauge}/${GAUGE_MAX}`, `${def.gauge === 'hold' ? 'Pegel' : 'Druck'} ${u.gauge} von ${GAUGE_MAX}: ${statusInfo['gauge']!.text}`]);
      if (u.hp > 0 && u.cracked === this.s.round) list.push(['cracked st-due', `+${CRACK_BONUS}`]);
      if (u.hp > 0 && u.fused) list.push([u.fused, '']);
      // Bei Bossen fällt der Eid erst auf, wenn er greift.
      const boss = def.tier === 'boss';
      if (u.hp > 0 && (boss ? u.oath === 'due' : u.oath !== 'done') && hasPartner(def, Object.values(this.s.defs))) list.push([u.oath === 'due' ? 'oath st-due' : 'oath', '', boss ? 'Gleich passiert etwas.' : undefined]);
      if (u.hp > 0 && def.bounty) list.push(['bounty', `+${def.bounty}`, `${def.bounty} Wasser extra, wenn ihr ihn vor dem Rückzug besiegt`]);
      if (u.hp > 0 && def.reacts) {
        // Wer jetzt noch einmal trifft, löst die Antwort aus.
        const who = u.lastHitBy && !u.reacted && def.reacts.kind !== 'plate' ? unitById(this.s, u.lastHitBy)?.name ?? '' : '';
        const t = reactionTrait(def.reacts);
        list.push([`${def.reacts.kind === 'plate' ? 'plate' : 'phase'}${u.reacted ? ' st-off' : who ? ' st-due' : ''}`, who, `${t.name}: ${t.text}`]);
      }
    } else {
      if (this.s.hypnosis?.heroUid === u.uid) list.push(['hypnosis', '', `${statusInfo['hypnosis']!.name}: ${u.name} steht ${this.heldText()}. ${statusInfo['hypnosis']!.text}`]);
      if (u.wound > 0 && woundsHeld(this.s)) list.push(['held', u.wound]);
      else if (u.wound > 0) list.push(['wound', u.wound, `${statusInfo['wound']!.name}: ${woundText(u.wound, this.s.relics)}`]);
      if (u.jam) list.push(['jam', '']);
      if (u.brace) list.push(['brace', '']);
      if (u.counter) list.push(['counter st-due', `+${u.counter}`]);
      if (this.s.flags['guard'] === u.slot + 1) list.push(['guarded', '']);
      if (this.s.flags[STAND + u.uid]) list.push(['stand', this.s.flags[STAND + u.uid]!]);
      if (this.s.flags[LOST + u.uid] && u.hp < u.maxHp) list.push(['lost', this.s.flags[LOST + u.uid]!]);
      if (this.s.flags[RALLY + u.uid]) list.push(['rally', `+${this.s.flags[RALLY + u.uid]}`]);
      if (this.s.flags[SEED_HEAL + u.uid]) list.push(['seedHeal', `≤${this.s.flags[SEED_HEAL + u.uid]}`, 'Notkeim: heilt höchstens die LP, die der erste überlebte Treffer mit LP-Verlust kostet']);
      if (this.s.flags[RENEW + u.uid]) list.push(['renew', `+${this.s.flags[RENEW + u.uid]}`]);
      if (this.s.flags[NEXT_BLOCK + u.uid]) list.push(['nextBlock', `+${this.s.flags[NEXT_BLOCK + u.uid]}`]);
      if (u.uid === 'veyr' && this.s.flags['vorahnung']) list.push(['omen st-due', '+1']);
    }
    e.status.innerHTML = list.map(([cls, v, title]) => {
      const id = cls.split(' ')[0]!;
      return `<span data-help-direct class="st st-${cls}" title="${title ?? `${statusInfo[id]!.name}: ${statusText(id, this.s.relics)}`}">${icon(id)}${v}</span>`;
    }).join('');
  }

  private setIntent(e: UnitEls, u: EnemyUnit, it: Intent | null): void {
    clear(e.tag);
    delete e.tag.dataset.help; delete e.tag.dataset.helpDirect; e.tag.removeAttribute('title');
    e.tag.className = 'tag intent';
    if (!it || u.hp <= 0) return;
    e.tag.classList.add(`k-${it.kind}`);
    const parts: string[] = [];
    let n = '', sub = '';
    const hits = it.kind === 'attack' || it.kind === 'sweep', own = it.kind === 'attack' && it.targetId.startsWith('e');
    const faced = hits ? (own ? it.damage : facedDamage(this.s, u, it.damage) + bonusOf(this.s, u)) : 0;
    if (it.kind === 'attack') {
      n = String(faced);
      sub = unitById(this.s, it.targetId)?.name ?? '';
      if (it.targetId === u.uid) sub = 'sich selbst';
      if (it.rider) parts.push(icon(it.rider));
      if (it.store || it.release) parts.push(icon('storedEnergy'));
      if (it.echo) parts.push(icon('cloneHit'));
      if (it.heavy) e.tag.classList.add('heavy');
    } else if (it.kind === 'sweep') {
      n = String(faced);
      sub = 'alle';
      if (it.rider) parts.push(icon(it.rider));
      if (it.heavy) e.tag.classList.add('heavy');
    } else if (it.kind === 'block') n = String(it.amount);
    else if (it.kind === 'guard') { n = String(it.amount); sub = unitById(this.s, it.targetId)?.name ?? ''; }
    else if (it.kind === 'buff') { n = `+${it.amount}`; sub = it.all ? 'alle' : ''; }
    else if (it.kind === 'mend') { if (it.transfer) parts.push(icon('shareLife')); n = `+${it.amount}`; sub = unitById(this.s, it.targetId)?.name ?? ''; }
    else if (it.kind === 'charge') { n = it.next.kind === 'buff' ? `+${it.next.amount}` : it.next.kind === 'mend' ? `+${it.next.amount} LP` : String(chargedDamage(this.s, u)); sub = `bricht bei ${Math.max(0, it.threshold - u.lostThisRound)} LP`; }
    else if (it.kind === 'summon') { n = String(it.hp); sub = `ruft ${it.name}`; }
    else if (it.kind === 'command') { n = skillInfo(this.s, it.skillId).def.name; sub = 'nicht einsetzen'; }
    else if (it.kind === 'multiply') { n = it.count ? `+${it.count}` : ''; sub = it.fresh ? 'neue Brut' : it.count ? 'Brut' : 'keine Brut'; }
    else if (it.kind === 'hypnosis') { n = unitById(this.s, it.targetId)?.name ?? ''; sub = `bricht bei ${Math.max(0, it.threshold - u.lostThisRound)} LP`; }
    else if (it.kind === 'flee') sub = 'zieht ab';
    else if (it.aura) { n = it.aura === 'power' ? `+${this.s.defs[u.caller!]?.rebirth?.strength ?? 0}` : `+${CORE_BLOCK}`; sub = it.aura === 'power' ? 'Schaden' : 'Block'; }
    else sub = u.control?.round === this.s.round ? statusInfo[u.control.kind]!.name : it.broken ? 'aus dem Takt' : it.hidden ? 'kein Ziel' : 'wartet';
    const note = this.intentNote(u, it), flank = this.s.defs[u.uid]!.flank;
    const guarded = hits && !own && !!flank && this.s.facing === flank;
    e.tag.classList.toggle('faced', guarded);
    const marker = guarded ? `<i class="compact-guard">${icon('block')}</i>` : '';
    const variable = note ? `<i class="compact-guard">${icon(it.kind === 'attack' && it.order ? 'order' : it.kind === 'attack' && it.seal ? 'cracked' : it.kind !== 'attack' ? 'gauge' : it.kind === 'attack' && it.bonus?.when === 'partner' ? 'oath' : it.kind === 'attack' && it.tracks ? 'tracks' : 'tempo')}</i>` : '';
    e.tag.innerHTML = `<span class="main">${icon(it.kind === 'rest' && it.aura ? it.aura : it.kind)}${n ? `<b>${n}</b>` : ''}${parts.join('')}${marker}${variable}</span>${sub ? '<small class="intent-target"></small>' : ''}${note ? '<small class="note"></small>' : ''}`;
    const extra = e.tag.querySelector('.note');
    if (extra) extra.textContent = note;
    e.tag.classList.toggle('charged', bonusOf(this.s, u) > 0 || (it.kind === 'attack' && !!it.order));
    const small = e.tag.querySelector('.intent-target');
    if (small) small.textContent = it.kind === 'attack' || it.kind === 'guard' || it.kind === 'mend' ? `→ ${sub}` : sub;
    e.tag.title = `${u.name} ${facedSentence(this.s, u)}${this.noteSentence(u, it)}.`;
    e.tag.dataset.helpTitle = 'Absicht: ' + u.name;
    e.tag.dataset.help = e.tag.title + (hits && n ? ` Angezeigter Schaden jetzt: ${n}.` : '') + (it.kind === 'charge' ? ` Noch ${Math.max(0, it.threshold - u.lostThisRound)} LP Schaden nötig, um die Aufladung abzubrechen.` : it.kind === 'hypnosis' ? ` Noch ${Math.max(0, it.threshold - u.lostThisRound)} LP Schaden nötig, um sie abzubrechen.` : '') + ' Die Absicht wird ausgeführt, wenn ihr die Runde beendet. Schütze das Ziel oder verhindere die Aktion.';
    e.tag.dataset.helpDirect = '';
  }

  private threatened(uid: string): boolean {
    if (this.s.hypnosis?.skillId && this.s.hypnosis.victimUid === uid) return true;
    return alive(this.s.enemies).some((e) => (e.intent?.kind === 'attack' && e.intent.targetId === uid) || e.intent?.kind === 'sweep');
  }

  private setIncoming(e: UnitEls, u: HeroUnit, f?: Forecast): void {
    clear(e.tag);
    e.tag.className = 'tag incoming';
    delete e.tag.dataset.help; delete e.tag.dataset.helpDirect;
    if (f && (f.loss > 0 || this.threatened(u.uid))) {
      e.tag.dataset.helpTitle = 'Schadensvorschau: ' + u.name;
      e.tag.dataset.help = `Wenn du jetzt die Runde beendest, verliert ${u.name} ${f.loss} LP.${f.saved ? ` Der Treffer wäre tödlich. Letzter Atem hält ${u.name} einmal je Kampf bei 1 LP.` : ''} Durch weitere Aktionen kannst du die Vorschau verändern.`;
      e.tag.dataset.helpDirect = '';
    }
    if (!f || u.hp <= 0) return;
    if (f.dies) { e.tag.classList.add('fatal'); e.tag.innerHTML = `<span class="main">${icon('skull_free_ko')}<b>fällt</b></span>`; }
    else if (f.loss > 0) e.tag.innerHTML = `<span class="main"><b>−${f.loss}</b></span>${f.saved ? '<small class="saved">Letzter Atem</small>' : ''}`;
    else if (this.threatened(u.uid)) { e.tag.classList.add('safe'); e.tag.innerHTML = `<span class="main">${icon('check')}<b>gedeckt</b></span>`; }
    const x = this.s.hypnosis;
    if (x?.heroUid === u.uid) e.tag.prepend(h('small.forced', x.skillId ? `${x.damage} → ${unitById(this.s, x.victimUid)!.name}` : `+${HYPNOSIS.block} Block → Boss`));
  }

  /** Vorschau am Ziel: gleiche Regelroutine wie die echte Aktion. */
  private setPreview(e: UnitEls, u: HeroUnit | EnemyUnit, now: Record<string, Forecast>): void {
    const effects = this.skill ? skillInfo(this.s, this.skill).def.effects : [];
    const p = this.aimPreview(u.uid);
    if (!p.ok || !p.after) return;
    const after = unitById(p.after, u.uid)!;
    const lines: string[] = [];
    const bank = p.after.flags['bankEnergy'] ?? 0, banked = bank > (this.s.flags['bankEnergy'] ?? 0) ? `nächste Runde +${bank} Energie` : '';
    /** Preis, Entzug und Beute treffen andere als das Ziel. */
    const aside = (skip: string): string[] => [
      ...this.s.heroes.flatMap((x) => { const d = unitById(p.after!, x.uid)!.hp - x.hp; return x.uid === skip || !d ? [] : [`${x.name} ${d > 0 ? '+' : '−'}${Math.abs(d)} LP`]; }),
      ...((p.after!.flags['salvage'] ?? 0) > (this.s.flags['salvage'] ?? 0) ? [`+${p.after!.flags['salvage']} Wasser nach dem Sieg`] : []),
    ];
    if (u.side === 'enemy') {
      const attacks = p.events!.some((x) => x.type === 'damage' && x.targetId === u.uid);
      // Gezählt wird, was der Treffer nimmt. Steht der Gegner danach wieder auf, erfährt man das erst dann.
      const lost = p.events!.reduce((a, x) => a + (x.type === 'damage' && x.targetId === u.uid ? x.amount : 0), 0);
      if (after.hp <= 0) lines.push('<b>besiegt</b>');
      else if (p.events!.some((x) => x.type === 'damageEvaded' && x.targetId === u.uid)) lines.push('<b>weicht aus</b>');
      else if (attacks) lines.push(lost ? `<b>−${lost} LP</b>` : '<b>geblockt</b>');
      if (after.control && !u.control) lines.push('setzt aus');
      if (!after.control && after.hp > 0 && (u.controlWard ?? 0) >= this.s.round && effects.some((fx) => fx.type === 'stun' || fx.type === 'sleep')) lines.push('kurz geschützt');
      if (banked) lines.push(banked);
      if (p.events!.some((x) => x.type === 'energy' && x.combo)) lines.push('<b>Kombi +1 Energie</b>');
      if (u.airborne && !after.airborne && after.hp > 0) lines.push('landet');
      if (after.hp > 0 && u.block !== after.block) lines.push(`Block ${u.block} → ${after.block}`);
      const a = u.intent, b = (after as EnemyUnit).intent;
      if (after.hp > 0 && a && b) {
        if (a.kind === 'charge' && b.kind === 'rest' && b.broken) lines.push(`${a.next.kind === 'mend' ? 'Heilung' : 'Schlag'} bricht ab`);
        else if (a.kind === 'attack' && b.kind === 'rest' && b.broken) lines.push('Konter fällt aus');
        else if (a.kind === 'hypnosis' && b.kind === 'rest' && b.broken) lines.push('Hypnose bricht ab');
        else if ((a.kind === 'attack' || a.kind === 'sweep') && (b.kind === 'attack' || b.kind === 'sweep')) {
          if (a.damage !== b.damage) lines.push(`Angriff ${a.damage} → ${b.damage}`);
          if (a.kind === 'attack' && b.kind === 'attack' && (a.targetId !== b.targetId || effects.some((x) => x.type === 'redirectIntent'))) {
            const t = unitById(p.after, b.targetId)!;
            const f = forecast(p.after)[t.uid]!;
            lines.push(`trifft <b>${b.targetId === u.uid ? 'sich selbst' : t.name}</b>${t.side === 'hero' ? `, −${f.loss} LP` : ''}`);
          }
        }
      }
      const marks = p.events!.some((x) => x.type === 'statusApplied' && x.statusId === 'marked' && x.targetId === u.uid);
      if (marks && after.hp > 0) lines.push('markiert');
      const acid = p.after.flags[CORRODE + u.uid];
      if (acid && acid !== this.s.flags[CORRODE + u.uid]) lines.push(`Ätzung ${acid}`);
      if (p.after.flags['vorahnung'] && !this.s.flags['vorahnung']) lines.push('nächste Runde +1 Energie');
      if ((this.s.facing || alive(this.s.enemies).some((x) => x.intent?.kind === 'attack' && (x.intent.bonus || x.intent.tracks))) && p.after.phase === 'player') {
        const sum = (f: Record<string, Forecast>) => this.s.heroes.reduce((a, x) => a + f[x.uid]!.loss, 0);
        const before = sum(now), then = sum(forecast(p.after));
        if (p.after.facing !== this.s.facing) lines.push(`Blick nach ${flankText[p.after.facing!]}`);
        if (before !== then) lines.push(`Team −${before} → −${then}`);
      }
      if (p.after.flags[TRAIL + u.uid] && !this.s.flags[TRAIL + u.uid]) lines.push('Beutespur');
      lines.push(...aside(''));
      this.setLoss(e, u, lost, true);
    } else {
      const a = now[u.uid]!, b = p.after.phase === 'player' ? forecast(p.after)[u.uid]! : a;
      if (after.block > u.block) lines.push(`<b>+${after.block - u.block} Block</b>`);
      else if (after.block < u.block) lines.push(`<b>−${u.block - after.block} Block</b>`);
      if (after.hp > u.hp) lines.push(`<b>+${after.hp - u.hp} LP</b>`);
      if (!effects.some((fx) => fx.type === 'shareLife')) lines.push(...aside(u.uid));
      if (p.after.flags['guard'] === u.slot + 1 && !this.s.flags['guard']) lines.push(`${unitById(this.s, ownerOf[this.skill!]!)!.name} fängt ab`);
      if (p.after.flags['debt'] && !this.s.flags['debt']) lines.push(`nächste Runde −${p.after.flags['debt']} Energie`);
      if (this.skill && effects.some((fx) => fx.type === 'shareLife')) {
        const giver = unitById(this.s, ownerOf[this.skill]!)!;
        lines.push(`${giver.name} −${giver.hp - unitById(p.after, giver.uid)!.hp} LP`);
      }
      const h0 = u as HeroUnit, h1 = after as HeroUnit;
      if (h1.airborne && !h0.airborne) lines.push('Flug · Einzelangriffe verfehlen');
      if (h1.cloaked && !h0.cloaked) {
        lines.push('Getarnt · kein Schaden');
        if (p.events!.some((x) => x.type === 'intentChanged' && x.reason === 'retarget')) lines.push('Gegner wählen neue Ziele');
      }
      if (h0.control && !h1.control) lines.push('<b>wieder wach</b>');
      if (h0.wound && !h1.wound) lines.push('ohne Wunde');
      if (h0.jam && !h1.jam) lines.push('ohne Störung');
      if (this.s.hypnosis?.heroUid === u.uid && !p.after.hypnosis) lines.push('<b>wieder frei</b>');
      if (h1.brace && !h0.brace && p.after.phase === 'player') { if ((unitById(endRound(p.after).state, h1.brace.by) as HeroUnit).counter) lines.push(`Konter +${h1.brace.amount}`); }
      const later = p.after.flags[NEXT_BLOCK + u.uid];
      if (later && later !== this.s.flags[NEXT_BLOCK + u.uid]) lines.push(`danach +${later} Block`);
      if (p.after.flags[RENEW + u.uid] && p.after.flags[RENEW + u.uid] !== this.s.flags[RENEW + u.uid]) lines.push(`danach +${p.after.flags[RENEW + u.uid]} LP`);
      if (p.after.flags[RALLY + u.uid] && p.after.flags[RALLY + u.uid] !== this.s.flags[RALLY + u.uid]) lines.push(`nächster Treffer +${p.after.flags[RALLY + u.uid]}`);
      if (p.after.energy > this.s.energy) lines.push(`<b>+${p.after.energy - this.s.energy} Energie</b>`);
      if (a.loss !== b.loss) lines.push(b.loss === 0 ? 'dann gedeckt' : `dann −${b.loss} LP`);
      this.setLoss(e, u, b.loss);
      if (!lines.length) lines.push('ohne Wirkung');
    }
    e.chip.innerHTML = lines.map((l) => `<span>${l}</span>`).join('');
  }

  private renderTop(): void {
    const s = this.s, w = worlds[this.o.act]!;
    let rule = '';
    if (s.hazard?.kind === 'storm') {
      const n = stormIn(s);
      rule = `<span class="rule ${n === 1 ? 'now' : ''}" title="${w.rule}">${icon('storm')}<span class="rule-full">${n === 1 ? `Sturm am Rundenende: ${has(s, 'sandanker') ? 'nur Gegner' : 'alle'} −${s.hazard.damage}` : `Sturm in ${n} Runden`}</span><span class="rule-short">${n === 1 ? `−${s.hazard.damage} ${has(s,'sandanker')?'Gegner':'alle'}` : `${n} R`}</span></span>`;
    } else if (s.hazard?.kind === 'shift') {
      const fire = shiftIsFire(s.round);
      rule = `<span class="rule" title="${w.rule}">${icon(fire ? 'shift_fire' : 'shift_steel')}<span class="rule-full">${fire ? `Drucktakt: Angriffe ${has(s, 'sandanker') ? 'unverändert' : `+${s.hazard.damage}`}` : `Stahltakt: Gegner +${s.hazard.block} Block`}</span><span class="rule-short">${fire ? `Angriff ${has(s,'sandanker')?'±0':'+'+s.hazard.damage}` : `Gegner +${s.hazard.block}`}</span></span>`;
    }
    this.roundEl.innerHTML = `<b>${s.round}</b><span>Runde<br>${w.name}</span>${rule}`;
    const ruleEl = this.roundEl.querySelector<HTMLElement>('.rule');
    if (ruleEl) { ruleEl.dataset.helpDirect = ''; ruleEl.dataset.helpTitle = 'Weltregel: ' + w.name; ruleEl.dataset.help = (ruleEl.title || '') + ' ' + (ruleEl.querySelector('.rule-full')?.textContent ?? ruleEl.textContent); ruleEl.setAttribute('role', 'button'); ruleEl.tabIndex = 0; }
  }

  private renderHud(): void {
    const s = this.s, hero = unitById(s, this.hero) as HeroUnit | undefined;
    const focused = document.activeElement, back = this.hud.contains(focused) && focused!.matches(':focus-visible') ? focused!.getAttribute('data-key') : null;
    clear(this.hud);
    const bag = s.items ?? [];
    if (!bag.length) this.bag = false;
    const row = h('div.portraits', { role: 'group', 'aria-label': 'Helden', style: `--n:${bag.length ? 5 : 4}` });
    [...s.heroes].reverse().forEach((u, i) => {
      const usable = u.hp > 0 && skillsOf(s, u.defId).some((k) => !this.blocked(k.id)), mine = !!this.o.coop && this.isMine(u.uid), on = u.uid === this.hero && !this.bag;
      row.append(h('button.pick', { type: 'button', class: [on ? 'on' : '', u.hp <= 0 ? 'ko' : '', usable ? '' : 'spent', mine ? 'mine' : ''].join(' '), 'data-key': `held-${u.uid}`, 'aria-pressed': on, 'aria-label': `${u.name} ${this.isMine(u.uid) ? 'wählen' : 'ansehen, führt dein Mitspieler'}, Taste ${i + 1}`, disabled: u.hp <= 0, onclick: () => this.selectHero(u.uid) }, portraitEl(u.defId), h('span', u.name)));
    });
    if (bag.length) row.append(h('button.pick.bag', { type: 'button', class: [this.bag ? 'on' : '', s.itemRound === s.round ? 'spent' : ''].join(' '), 'data-key': 'beutel', 'aria-pressed': this.bag, 'aria-label': `Beutel mit ${bag.length} ${bag.length === 1 ? 'Gegenstand' : 'Gegenständen'} öffnen, Taste 5`, onclick: () => this.openBag() }, h('span.portrait', { html: icon('bag') }), h('span', 'Beutel')));
    const skills = h('div.skills', { role: 'group', 'aria-label': this.bag ? 'Beutel' : `Fähigkeiten von ${hero?.name ?? ''}` });
    if (this.bag) bag.forEach((id, i) => {
      const item = itemById[id]!, why = this.whyNoItem(i);
      skills.append(h('button.skill', { type: 'button', class: [this.item === i ? 'on' : '', why ? 'off' : ''].join(' '), 'data-item': i, ...help(item.name, item.text + ' Ein Gegenstand pro Runde; keine Energiekosten.' + (why ? ' Zurzeit: ' + why : '')), 'data-key': `item-${i}`, 'aria-disabled': !!why, 'aria-pressed': this.item === i, onclick: () => this.clickItem(i) },
        h('span.glyph', { html: icon(id) }), h('span.txt', h('span.title', item.name), h('span.desc', item.text)),
        why ? h('span.lock', s.itemRound === s.round ? 'nächste Runde' : 'kein Ziel') : h('kbd', KEYS[i]!)));
    });
    const watched = new Set(alive(s.enemies).map((x) => (x.intent?.kind === 'command' ? x.intent.skillId : undefined)));
    const ordered = new Set(alive(s.enemies).map((x) => (x.intent?.kind === 'attack' ? x.intent.order : undefined)));
    if (hero && !this.bag) skillsOf(s, hero.defId).forEach((sk, i) => {
      const info = skillInfo(s, sk.id), why = this.whyNot(sk.id), mod = modById[s.mods?.[sk.id] ?? ''];
      const copied = info.def.effects.some((fx) => fx.type === 'cloneHit') ? cloneSource(s, hero.uid) : undefined;
      const lock = hero.control?.round === s.round ? 'setzt aus' : s.hypnosis?.heroUid === hero.uid ? 'gelenkt' : info.usesLeft === 0 ? 'verbraucht' : info.usedNow ? 'eingesetzt' : info.lockedRounds > 0 ? `in ${info.lockedRounds} ${info.lockedRounds === 1 ? 'Runde' : 'Runden'}` : this.blocked(sk.id) ? (info.affordable ? 'kein Ziel' : 'zu teuer') : why ? 'Mitspieler' : '';
      skills.append(h('button.skill', { type: 'button', class: [this.skill === sk.id ? 'on' : '', why ? 'off' : '', s.upgrades[sk.id] ? 'up' : '', s.upgrades[sk.id]?.includes('+') ? 'top' : ''].join(' '), 'data-skill': sk.id, title: describeSkill(info.def) + (copied ? ` Aktuell: ${copied.name}.` : ''), 'aria-label': `${info.def.name}. ${describeBattleSkill(info,s.energy,why,mod?.text)}`, ...help(info.def.name, describeBattleSkill(info, s.energy, why, mod?.text)), 'data-key': `skill-${sk.id}`, 'aria-disabled': !!why, 'aria-pressed': this.skill === sk.id, onclick: () => this.clickSkill(sk.id) },
        h('span.glyph', { html: icon(sk.id) }),
        h('span.txt', skillTitle(info.def.name), h('span.desc', describeSkill(info.def), mod ? h('i.mod', { title: mod.text, html: icon(`mod_${mod.id}`) }, mod.name) : null), briefRow(info.def, mod?.id, info.usesLeft)),
        h('span.cost', { class: info.cost > info.def.cost ? 'more' : '', html: `${icon('energy')}<b>${info.cost}</b>`, title: `${info.cost} Energie` }),
        lock ? h('span.lock', lock) : ordered.has(sk.id) ? h('span.lock.order', 'verboten: +1 Runde') : watched.has(sk.id) ? h('span.lock.order', `Gegner +${COMMAND.block} Block, +${COMMAND.strength} Schaden`) : h('kbd', KEYS[i]!)));
    });
    const bank = (s.flags['bankEnergy'] ?? 0) - (s.flags['debt'] ?? 0), later = bank > 0 ? `+${bank}` : bank < 0 ? `−${-bank}` : '';
    const pips = Array.from({ length: Math.max(s.maxEnergy, s.energy) }, (_, i) => `<i class="${i < s.energy ? 'full' : ''}">${icon('energy')}</i>`).join('');
    const over = s.phase !== 'player';
    this.renderMate();
    const endHelp = this.o.coop ? help('Fertig', 'Die Runde endet erst, wenn ihr beide fertig seid. Solange dein Mitspieler noch überlegt, kannst du es zurücknehmen oder weiter handeln.') : help('Runde beenden', 'Beendet eure Aktionen. Die Gegner führen ihre sichtbaren Absichten aus. Danach beginnt die nächste Runde mit neuer Energie.');
    this.hud.append(row, skills, h('div.end',
      h('div.energy', { ...help('Energie', `${s.energy} von ${s.maxEnergy} Energie. Alle vier Helden teilen diesen Vorrat. Fähigkeiten kosten Energie. Zu Beginn einer neuen Runde wird sie wieder aufgefüllt. Eine verbrauchte fremde Marke, eine Kette oder ein fremder Kampfbefehl gibt 1 Energie zurück, danach zwei Runden Pause (keine Kopien).${bank ? ` Nächste Runde ${later} Energie.` : ''} ${s.flags['teamCombo'] === undefined || s.round - s.flags['teamCombo'] >= 3 ? 'Zusammenspiel bereit.' : `Zusammenspiel: noch ${3 - (s.round - s.flags['teamCombo'])} Runde(n).`}`, true), role: 'button', tabindex: 0, html: `<span class="pips">${pips}</span><b>${s.energy}</b>${bank ? `<small class="bank">${later}</small>` : ''}`, 'aria-label': `${s.energy} Energie übrig${bank ? `, nächste Runde ${later}` : ''}` }),
      h('button.cta', { type: 'button', 'data-key': 'ende', ...endHelp, disabled: over, onclick: () => void this.finishRound() })));
    this.paintEnd(this.hud.querySelector<HTMLElement>('.end .cta')!);
    if (back) this.hud.querySelector<HTMLElement>(`[data-key="${back}"]`)?.focus({ preventScroll: true });
  }

  private renderInfo(): void {
    clear(this.info);
    const u = this.inspect ? (unitById(this.s, this.inspect) as EnemyUnit | undefined) : undefined;
    this.info.classList.toggle('open', !!u && u.hp > 0);
    if (!u || u.hp <= 0) return;
    const def = this.s.defs[u.uid]!, now = h('p.now', `${u.intent ? facedSentence(this.s, u) + this.noteSentence(u, u.intent) : ''}.`);
    const head = [h('button.x', { type: 'button', 'aria-label': 'Schließen', html: icon('close'), onclick: () => this.cancel() }), h('h2', u.name), factionBadge(u.defId, true) ?? h('span')];
    // Ein Boss zeigt nur, was gerade zu sehen ist. Muster und Regeln findet man im Kampf heraus.
    if (def.tier === 'boss' || (u.intent?.kind === 'rest' && u.intent.aura)) return void this.info.append(...head, h('p.sub', `${u.hp}/${u.maxHp} LP${u.block ? ` · ${u.block} Block` : ''}`), now);
    const script = u.phase === 2 ? def.scriptAlone! : u.phase === 1 ? def.script2! : def.script;
    const cur = (u.step - 1 + script.length) % script.length;
    this.info.append(
      ...head, h('p.line', def.line), now,
      h('ol.pattern', ...script.map((m, i) => h('li', { class: i === cur ? 'cur' : '', html: `${icon(m.kind)}<b>${moveValue(m)}</b>`, title: moveText(m) }, h('span', moveText(m))))),
    );
    this.info.append(...traits({ ...def, script2: u.phase === 0 ? def.script2 : undefined, scriptAlone: u.phase === 2 ? undefined : def.scriptAlone, oath: u.oath !== 'done' && hasPartner(def, Object.values(this.s.defs)) ? def.oath : undefined }).map((t) => h('p.small', h('b', t.name), ` ${t.text}`)));
  }

  private say(text: string): void {
    this.hint.textContent = text;
    this.hint.classList.remove('ambient','pop');
    void this.hint.offsetWidth;
    this.hint.classList.add('on', 'pop');
    window.setTimeout(() => { if (!this.dead && this.hint.textContent === text) this.renderHint(); }, 1800);
  }

  private renderHint(): void {
    let text = '';
    if (this.skill || this.item !== null) {
      const t = this.aimTargets();
      text = this.aimGroup() ? (this.skill ? 'Tippe auf einen Helden, um alle zu schützen' : 'Tippe noch einmal, um es einzusetzen') : t.length === 1 ? 'Tippe auf das Ziel oder noch einmal auf die Fähigkeit' : 'Wähle das Ziel. Die Zahl zeigt genau, was passiert.';
    } else if (this.o.tutorial && this.tutorialStep < 9 && this.s.phase === 'player') {
      text = this.tutorialStep === 0 ? 'Linien zeigen die Ziele der Gegner. Wähle eine Fähigkeit.'
        : this.tutorialStep <= 2 ? (this.s.energy > 0 ? `Noch ${this.s.energy} Energie für das ganze Team. Jeder Held darf handeln, in jeder Reihenfolge.` : 'Energie verbraucht. Beende die Runde.')
          : 'Tippe einen Gegner an, um sein Muster zu sehen.';
    } else if (this.o.tutorial && this.tutorialStep >= 9) this.o.onTutorialDone();
    if (!text && this.s.round === 1 && !this.s.acted.length && this.s.phase === 'player') text = (!this.o.coop && openingHint(Object.values(this.s.defs))) || (this.o.intro ?? '');
    this.hint.textContent = text;
    this.hint.classList.toggle('ambient', !this.skill && this.item === null && !this.o.tutorial && !this.o.coop);
    this.hint.classList.toggle('on', !!text);
  }

  /** Gepunktete Linie vom Angreifer zum Ziel. */
  private drawThreads(): void {
    clear(this.threads);
    if (this.busy || this.dead || this.s.phase !== 'player') return;
    const box = this.stage.getBoundingClientRect();
    if (!box.width) return;
    this.threads.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    const at = (uid: string, sel: string) => {
      const r = this.units.get(uid)!.root.querySelector(sel)!.getBoundingClientRect();
      return { x: r.left - box.left + r.width / 2, y: r.top - box.top, b: r.bottom - box.top, l: r.left - box.left, r: r.right - box.left };
    };
    const portrait = box.height > box.width * 1.05;
    const x = this.s.hypnosis;
    if (x?.skillId) {
      const a = at(x.heroUid, '.tag'), b = at(x.victimUid, '.tag'), y = Math.min(a.y, b.y) - 16, p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', `M${a.x} ${a.y + 4} C${a.x} ${y} ${b.x} ${y} ${b.x} ${b.y - 4} M${b.x - 5} ${b.y - 10} L${b.x} ${b.y - 3} L${b.x + 5} ${b.y - 10}`);
      p.setAttribute('class', 'forced');
      this.threads.append(p);
    }
    for (const e of alive(this.s.enemies)) {
      if (!this.units.get(e.uid)!.root.isConnected) continue;
      const it = e.intent;
      const goals = it?.kind === 'attack' ? [it.targetId] : it?.kind === 'sweep' ? alive(this.s.heroes).map((x) => x.uid) : [];
      for (const g of goals) {
        if (g === e.uid) continue;
        const hot = this.units.get(e.uid)!.root.classList.contains('hot') || this.units.get(g)!.root.classList.contains('hot') || this.inspect === e.uid;
        const a = at(e.uid, '.tag'), b = at(g, '.tag');
        const foe = g.startsWith('e');
        const x1 = portrait || foe ? a.x : this.s.defs[e.uid]!.flank === 'left' ? a.r + 4 : a.l - 4, y1 = portrait ? a.b : a.y + (a.b - a.y) / 2, x2 = b.x, y2 = b.y - 6;
        const d = portrait ? `M${x1} ${y1} C${x1} ${(y1 + y2) / 2} ${x2} ${(y1 + y2) / 2} ${x2} ${y2}` : `M${x1} ${y1} C${x1 - (x1 - x2) * 0.35} ${Math.min(y1, y2) - 34} ${x2} ${Math.min(y1, y2) - 40} ${x2} ${y2}`;
        const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        p.setAttribute('d', d);
        p.setAttribute('class', `${it?.kind}${hot ? ' hot' : ''}`);
        const tip = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        tip.setAttribute('d', `M${x2 - 5} ${y2 - 6} L${x2} ${y2 + 1} L${x2 + 5} ${y2 - 6}`);
        tip.setAttribute('class', `tip ${it?.kind}${hot ? ' hot' : ''}`);
        this.threads.append(p, tip);
      }
    }
  }

  // ---------- Bewegung ----------

  private skipMotion(): void {
    this.skip = true;
    this.el.querySelectorAll('.combat-fx').forEach(fx => fx.remove());
  }

  private wait(ms: number): Promise<void> {
    const f = this.dead || this.skip ? 0 : ms / this.o.speed();
    return f <= 0 ? Promise.resolve() : new Promise((r) => window.setTimeout(r, f));
  }

  private anim(el: Element, frames: Keyframe[], ms: number, easing = 'cubic-bezier(.2,.8,.2,1)'): void {
    if (!this.o.motion() || this.skip || this.dead) return;
    el.animate(frames, { duration: ms / this.o.speed(), easing });
  }

  private float(uid: string, text: string, cls = ''): void {
    const u = this.units.get(uid);
    if (!u || this.skip) return;
    const f = h('span.float', { class: cls }, text);
    f.style.setProperty('--dx', `${(u.floats.querySelectorAll('.float').length % 3) * 22 - 14}px`);
    // Zu zweit treffen zwei Zahlen oft gleichzeitig ein: Dann stehen sie untereinander.
    if (this.o.coop) f.style.top = `${22 + (u.floats.querySelectorAll('.float').length % 3) * 20}%`;
    u.floats.append(f);
    window.setTimeout(() => f.remove(), 1000);
  }

  /** Sichtbarer Ereignisimpuls, ohne die Aktionsfolge zu verzögern. Pro Figur nur ein Effekt. */
  private combatFx(uid: string, kind: 'hit' | 'heavy' | 'guard' | 'heal' | 'status'): void {
    if (!this.o.motion() || this.skip || this.dead) return;
    const u = this.units.get(uid);
    if (!u) return;
    u.floats.querySelector('.combat-fx')?.remove();
    const ms = (kind === 'heal' ? 440 : kind === 'heavy' ? 380 : 320) / this.o.speed();
    const fx = h('i.combat-fx', { class: 'fx-' + kind, 'aria-hidden': 'true', style: `--fx-time:${ms}ms` });
    // Vor den Zahlen: Der Zahlenwert bleibt auch im Effekt gut lesbar.
    u.floats.prepend(fx);
    fx.addEventListener('animationend', () => fx.remove(), { once: true });
    window.setTimeout(() => fx.remove(), ms + 100);
  }

  private async showBanner(text: string): Promise<void> {
    this.banner.textContent = text;
    this.banner.classList.remove('go');
    void this.banner.offsetWidth;
    this.banner.classList.add('go');
  }

  private lunge(uid: string, heavy = false, inward = false): void {
    const u = this.packs.get(uid) ?? this.units.get(uid);
    if (!u) return;
    const portrait = this.stage.clientHeight > this.stage.clientWidth * 1.05;
    const hero = u.root.classList.contains('hero');
    const dir = inward ? -1 : hero || (!portrait && u.root.dataset.flank === 'left') ? 1 : -1;
    const d = heavy ? 74 : 44;
    const back = portrait ? `translate(0, ${dir * 10}px)` : `translate(${-dir * 14}px, 0)`;
    const fwd = portrait ? `translate(0, ${-dir * d}px)` : `translate(${dir * d}px, 0)`;
    this.anim(u.fig, [{ transform: 'none' }, { transform: back, offset: 0.25 }, { transform: fwd, offset: 0.5 }, { transform: 'none' }], heavy ? 640 : 440);
  }

  /** Kurz in die Aktionspose wechseln, falls es eine gibt. */
  private pose(uid: string): void {
    const f = this.units.get(uid)?.fig;
    if (!f?.classList.contains('has-pose') || this.skip) return;
    f.classList.add('posing');
    window.setTimeout(() => f.classList.remove('posing'), 460 / this.o.speed());
  }

  private raise(uid: string): void {
    const u = this.units.get(uid);
    if (u) this.anim(u.fig, [{ transform: 'none' }, { transform: 'translateY(-10px) scale(1.03)' }, { transform: 'none' }], 380);
  }

  /** `over` heißt: Die Zahlen stehen schon, gezeigt wird nur noch die Bewegung. */
  private async play(events: BattleEvent[], over = false): Promise<void> {
    let sweeping = false;
    /** Eine große Brut schlägt schnell hintereinander zu, sonst dauert ihre Runde ewig. */
    let hurry = 1;
    const pack = events.filter((x) => x.type === 'enemyActed' && this.isBrood(unitById(this.s, x.actorId) as EnemyUnit)).length || 1;
    for (let i = 0; i < events.length; i++) {
      if (this.dead) return;
      const ev = events[i]!;
      const next = events[i + 1];
      const u = 'targetId' in ev && ev.targetId ? this.units.get(ev.targetId) : undefined;
      switch (ev.type) {
        case 'skillUsed': {
          sweeping = false;
          if (skillById[ev.skillId]?.target === 'living-enemy') { this.lunge(ev.actorId); sfx.swing(); }
          else { this.raise(ev.actorId); sfx.cast(); }
          this.pose(ev.actorId);
          await this.wait(170);
          break;
        }
        case 'enemyPhase':
          await this.wait(180);
          break;
        case 'enemyActed': {
          sweeping = ev.kind === 'sweep';
          const a = this.packs.get(ev.actorId) ?? this.units.get(ev.actorId)!;
          hurry = this.isBrood(unitById(this.s, ev.actorId) as EnemyUnit) ? Math.min(1, 5 / pack) : 1;
          a.root.classList.add('acting');
          if (ev.kind === 'attack' || ev.kind === 'sweep') { this.lunge(ev.actorId, ev.heavy); this.pose(ev.actorId); sfx[strikeOf((unitById(this.s, ev.actorId) as EnemyUnit | undefined)?.defId ?? '')](); }
          else this.raise(ev.actorId);
          if (ev.kind === 'charge') sfx.charge();
          if (ev.kind === 'summon' || ev.kind === 'multiply') sfx.summon();
          if (ev.kind === 'buff') sfx.cast();
          if (ev.kind === 'hypnosis') sfx.voice();
          await this.wait((ev.heavy ? 330 : 230) * hurry);
          window.setTimeout(() => a.root.classList.remove('acting'), 350);
          if (ev.kind === 'rest' || ev.kind === 'charge') await this.wait(260);
          break;
        }
        case 'damage': {
          if (!u) break;
          if (!over) { this.setHp(u, ev.hp, Number(u.root.dataset.max)); this.setBlock(u, ev.block); }
          if (ev.cause === 'transfer') {
            // Hier trifft niemand, die LP wandern nur weiter.
            this.float(ev.targetId, `−${ev.amount}`, 'soft');
            await this.wait(160);
            break;
          }
          if (ev.amount > 0) {
            this.float(ev.targetId, `−${ev.amount}`, ev.amount >= 14 ? 'big' : '');
            this.combatFx(ev.targetId, ev.amount >= 14 ? 'heavy' : 'hit');
            this.anim(u.fig, [{ transform: 'none', filter: 'brightness(1)' }, { transform: `translateX(${ev.targetId.startsWith('e') ? 12 : -12}px)`, filter: 'brightness(2.4)' }, { transform: 'translateX(-4px)' }, { transform: 'none', filter: 'brightness(1)' }], 300);
            if (ev.amount >= 14) {
              sfx.heavy();
              this.anim(this.stage, [{ transform: 'none' }, { transform: 'translate(7px,-4px)' }, { transform: 'translate(-6px,3px)' }, { transform: 'translate(3px,2px)' }, { transform: 'none' }], 320, 'linear');
            } else if (ev.cause === 'wound') sfx.acid();
            else sfx[ev.targetId.startsWith('e') ? 'hit' : 'blunt'](0.6 + ev.amount / 20);
          } else {
            this.float(ev.targetId, ev.raw === 0 ? '0' : 'geblockt', 'soft');
            if (ev.blocked > 0) this.combatFx(ev.targetId, 'guard');
            sfx.block();
          }
          const grouped = (sweeping || ev.cause === 'storm') && next?.type !== 'enemyActed';
          await this.wait((grouped ? 60 : ev.cause === 'attack' ? 330 : 230) * hurry);
          break;
        }
        case 'blockRemoved':
          if (u) { if (!over) this.setBlock(u, ev.block); this.float(ev.targetId, `Block −${ev.amount}`, 'soft'); sfx.block(); }
          await this.wait(150);
          break;
        case 'block': {
          if (!u) break;
          if (!over) this.setBlock(u, ev.block);
          this.float(ev.targetId, `+${ev.amount}`, 'shield');
          if (ev.amount > 0) this.combatFx(ev.targetId, 'guard');
          this.anim(u.block, [{ transform: 'scale(1.7)' }, { transform: 'none' }], 260);
          sfx.shield();
          await this.wait(next?.type === 'block' ? 50 : 200);
          break;
        }
        case 'healed':
          if (u) { if (!over) this.setHp(u, ev.hp, Number(u.root.dataset.max)); this.float(ev.targetId, `+${ev.amount} LP`, 'soft'); if (ev.amount > 0) this.combatFx(ev.targetId, 'heal'); sfx.heal(); }
          await this.wait(260);
          break;
        case 'damageEvaded':
          this.float(ev.targetId, ev.reason === 'flight' ? 'Verfehlt' : 'Getarnt', 'soft');
          await this.wait(140);
          break;
        case 'statusApplied':
          if (ev.statusId === 'flight') u?.root.classList.add('airborne');
          if (ev.statusId === 'cloak') u?.root.classList.add('cloaked');
          if (u) { this.float(ev.targetId, statusInfo[ev.statusId]?.name ?? '', 'soft'); if (['marked', 'hypnosis', 'nextBlock', 'wound', 'corrode', 'renew', 'rally', 'stun', 'sleep', 'storedEnergy'].includes(ev.statusId)) this.combatFx(ev.targetId, 'status'); if (ev.statusId === 'marked') sfx.mark(); else if (ev.statusId === 'hypnosis' || ev.statusId === 'sleep') sfx.voice(); else if (ev.statusId === 'storedEnergy') sfx.charge(); else if (ev.statusId === 'wound' || ev.statusId === 'corrode') sfx.acid(); }
          await this.wait(next?.type === 'statusApplied' ? 60 : 200);
          break;
        case 'intentChanged': {
          const e = unitById(this.s, ev.actorId) as EnemyUnit | undefined;
          const a = this.units.get(ev.actorId);
          if (!e || !a) break;
          if (!over) this.setIntent(a, { ...e, hp: ev.reason === 'defeated' ? 0 : Math.max(1, e.hp) }, ev.intent);
          if (ev.reason === 'defeated' || ev.reason === 'planned') break;
          this.anim(a.tag, [{ transform: 'scale(1.25) rotate(-3deg)' }, { transform: 'none' }], 320);
          if (ev.reason === 'broken') { this.float(ev.actorId, 'Abgebrochen', 'big'); this.combatFx(ev.actorId, 'status'); sfx.broken(); } else sfx.bend();
          await this.wait(280);
          break;
        }
        case 'storm':
          sweeping = true;
          this.el.classList.add('storming');
          window.setTimeout(() => this.el.classList.remove('storming'), 900);
          sfx.storm();
          await this.wait(420);
          break;
        case 'defeated':
          if (this.shrink(ev.targetId)) sfx.down();
          else if (u) {
            u.root.classList.add('down');
            u.fig.classList.add('down');
            sfx.down();
          }
          await this.wait(this.isBrood(unitById(this.s, ev.targetId) as EnemyUnit) ? 110 : 320);
          break;
        case 'retreated': {
          const young = this.isBrood(unitById(this.s, ev.targetId) as EnemyUnit);
          if (this.shrink(ev.targetId)) break;
          if (u) { if (!young) this.float(ev.targetId, 'zieht ab', 'soft'); u.root.classList.add('down'); }
          await this.wait(young ? 40 : 300);
          break;
        }
        case 'compelled': {
          sweeping = false;
          hurry = 1;
          this.lunge(ev.actorId, false, true);
          sfx.voice();
          this.pose(ev.actorId);
          this.float(ev.actorId, ev.skillId ? skillInfo(this.s, ev.skillId).def.name : 'schützt sie', 'soft');
          await this.wait(420);
          break;
        }
        case 'reborn':
          if (u) {
            if (!over) { u.root.dataset.max = String(ev.maxHp); this.setHp(u, ev.hp, ev.maxHp); }
            u.root.classList.add('reborn');
            this.setStatus(u, unitById(this.s, ev.targetId)!);
            this.float(ev.targetId, 'Steht wieder auf', 'big');
            this.anim(u.fig, [{ transform: 'translateY(16%) scale(1.04, .74)', filter: 'brightness(.25)' }, { transform: 'translateY(6%) scale(.98, .92)', filter: 'brightness(2.8)', offset: 0.55 }, { transform: 'none', filter: 'brightness(1)' }], 1100);
            sfx.reborn();
          }
          await this.wait(1000);
          break;
        case 'spawned': {
          const e = unitById(this.s, ev.targetId) as EnemyUnit;
          if (this.isBrood(e)) {
            // Ein ganzer Wurf ist ein Ereignis, nicht viele.
            if (events[i - 1]?.type === 'spawned') break;
            this.float(ev.callerId, `+${events.filter((x) => x.type === 'spawned' && x.callerId === ev.callerId).length} Brut`, 'big');
            sfx.beast();
            await this.wait(480);
            break;
          }
          if (!u) this.addFoe(e);
          const n = this.units.get(ev.targetId)!;
          if (!over) this.setHp(n, e.maxHp, e.maxHp);
          this.anim(n.root, [{ transform: 'translateX(120px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 460);
          this.float(ev.targetId, this.s.defs[ev.targetId]!.id.startsWith('glutkern') ? e.name : 'Verstärkung', 'soft');
          await this.wait(420);
          break;
        }
        case 'empowered':
          if (u) {
            if (!over) this.setHp(u, ev.hp, ev.maxHp);
            this.float(ev.targetId, [ev.amount ? `+${ev.amount} LP` : '', ev.strength ? `+${ev.strength} Schaden` : ''].filter(Boolean).join(' · '), 'soft');
            this.anim(u.fig, [{ transform: 'none', filter: 'brightness(1)' }, { transform: 'scale(1.05)', filter: 'brightness(1.9)' }, { transform: 'none', filter: 'brightness(1)' }], 560);
            sfx.charge();
          }
          await this.wait(520);
          break;
        case 'reaction':
          this.float(ev.actorId, ev.kind === 'phase' ? 'Phasenpanzer' : `${ev.kind === 'plate' ? 'Platte' : 'Parade'} −${ev.amount}`, 'soft');
          sfx.parry();
          await this.wait(140);
          break;
        case 'ordered':
          this.float(ownerOf[ev.skillId]!, '+1 Runde Pause', 'soft');
          await this.wait(200);
          break;
        case 'commanded':
          this.float(ev.actorId, 'Befehl', 'big');
          sfx.voice();
          await this.wait(260);
          break;
        case 'gauge':
          if (u) { this.setStatus(u, unitById(this.s, ev.targetId)!); this.float(ev.targetId, `${this.s.defs[ev.targetId]!.gauge === 'hold' ? 'Pegel' : 'Druck'} ${ev.value}/${GAUGE_MAX}`, 'soft'); }
          sfx.wave();
          await this.wait(220);
          break;
        case 'fused': {
          this.float(ev.actorId, `${ev.core === 'power' ? 'Kraftkern' : 'Schildkern'} verschmilzt`, 'big');
          if (u) { u.root.classList.add('down'); this.anim(u.fig, [{ transform: 'none', opacity: 1 }, { transform: 'translateX(60px) scale(.4)', opacity: 0 }], 240); }
          sfx.charge();
          await this.wait(420);
          break;
        }
        case 'guarded':
          this.float(ev.targetId, 'Abgefangen', 'soft');
          this.combatFx(ev.actorId, 'guard');
          sfx.shield();
          await this.wait(200);
          break;
        case 'loot':
          this.float(ev.targetId, `+${ev.amount} Wasser`, 'big');
          sfx.gain();
          await this.wait(200);
          break;
        case 'itemUsed':
          sfx.gain();
          this.say(`${itemById[ev.itemId]!.name} eingesetzt`);
          await this.wait(120);
          break;
        case 'sluice':
          this.float(ev.targetId, `Welle −${ev.less}`, 'soft');
          sfx.wave();
          await this.wait(140);
          break;
        case 'facing':
          this.showFacing(ev.to);
          await this.wait(120);
          break;
        case 'saved':
          this.float(ev.targetId, 'Letzter Atem', 'big');
          sfx.heal();
          await this.wait(350);
          break;
        case 'roundStarted':
          if (ev.round > 1) {
            await this.wait(sweeping ? 260 : 60);
            void this.showBanner(`Runde ${ev.round}`);
            sfx.round();
            await this.wait(320);
          }
          break;
        case 'battleWon':
          await this.wait(500);
          break;
        case 'battleLost':
          await this.wait(700);
          break;
        case 'statusRemoved':
          if (ev.statusId === 'flight') { u?.root.classList.remove('airborne'); this.float(ev.targetId, 'Gelandet', 'soft'); }
          if (ev.statusId === 'cloak') u?.root.classList.remove('cloaked');
          break;
        case 'energy':
          if (ev.combo) { this.float(ev.combo.targetId, 'Kombi +1 Energie', 'combo'); await this.wait(220); }
          break;
        case 'relic':
          break;
      }
    }
  }
}
