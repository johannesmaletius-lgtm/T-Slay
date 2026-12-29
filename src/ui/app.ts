import * as R from '../core/run';
import type { RunState } from '../core/run';
import type { BattleState } from '../core/types';
import { scenarios } from '../content/scenarios';
import { enemyById } from '../content/enemies';
import { worldFoes, worlds } from '../content/worlds';
import { createBackdrop, type Backdrop } from './art/backdrop';
import { arenaUrl, preload, setIllustrated } from './art';
import { stationArtId } from './art/world-visuals';
import { icon } from './art/icons';
import { BattleView } from './battle-view';
import { h } from './dom';
import { CoopRoom } from './coop-room';
import type { Mark } from '../core/coop';
import { unpack } from './rtc';
import { ContextHelp } from './context-help';
import { Training, way } from './training-view';
import { introduce } from './text';
import { settle } from '../core/unlocks';
import { teamScreen } from './team-screen';
import { hasBrokenRun, loadMeta, loadSavedRun, saveMeta, saveRun, type Meta } from './meta';
import * as S from './screens';
import { setScene, setSound, sfx, unlockSound } from './sound';
import { sceneFor, titleScene } from './sound-scenes';

const MARKS = ['data-node', 'data-contract', 'data-boon', 'data-master', 'data-skill-card', 'data-item-card', 'data-relic', 'data-mod', 'data-sell', 'data-shop-kind', 'data-help-title'];
/** Ein Knopf, so benannt, dass ihn der andere auf seinem Bildschirm wiederfindet. */
function tapped(b: HTMLElement): { label: string; mark?: Mark } {
  const by = MARKS.find((x) => b.hasAttribute(x)), name = b.dataset.name ?? (['.name', '.deal-name', 'b', 'small'].map((x) => b.querySelector(x)).find((x) => x) ?? b).textContent ?? '';
  return { label: `${b.dataset.sell ? 'Verkaufen: ' : b.querySelector('.price') ? 'Kaufen: ' : ''}${name}`, ...(by && { mark: { by, value: b.getAttribute(by)! } }) };
}

export class App {
  private meta: Meta = loadMeta();
  private run: RunState | null = loadSavedRun();
  private main = h('main');
  private layer = h('div.layer');
  /** Zu zweit: was der andere möchte. Steht unter dem Bildschirm, solange ihr gemeinsam entscheidet. */
  private mateBar = h('div.mate-bar', { hidden: true });
  /** Zu zweit: der zuletzt angetippte Knopf. Daran erkennt der andere, was gemeint ist. */
  private tap: { label: string; mark?: Mark } = { label: '' };
  /** Der gemeinsame Run, der schon in der Statistik steht. */
  private counted = '';
  private back: Backdrop;
  private battle: BattleView | null = null;
  private contextHelp: ContextHelp;
  private training: Training | null = null;
  private room: CoopRoom | null = null;
  private returnFocus: Element | null = null;
  private shownAt = 0;
  /** Kampfende, das auf das Schließen des Menüs wartet. */
  private pending: (() => void) | null = null;

  constructor(private root: HTMLElement) {
    const bg = h('div.backdrop');
    root.append(bg, h('div.grain', { 'aria-hidden': 'true' }), this.main, this.mateBar, this.layer);
    this.back = createBackdrop(bg);
    this.contextHelp = new ContextHelp(this.main, (el, on, asked) => { this.open(el); if (asked) this.training?.signal('help'); else if (on.closest('.unit.enemy')) this.training?.signal('inspect'); }, this.close);
    this.applySettings();
    // Neu gezeichnet wird nur beim Drehen, sonst spränge die gescrollte Karte.
    addEventListener('resize', () => {
      this.back.resize();
      if (this.main.querySelector<HTMLElement>('.map .plot')?.dataset.portrait !== String(!S.isPortrait())) return;
      if (this.training) this.training.redraw(); else if (this.run?.screen === 'map') this.show(this.withMenu(S.mapScreen(this.run, this.go)), false, true);
    });
    addEventListener('pointerdown', () => unlockSound(), { once: true });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.layer.firstChild) { e.stopImmediatePropagation(); this.close(); } }, { capture: true });
    // Der zweite Klick eines Doppelklicks darf nichts auf dem neuen Bildschirm auslösen.
    let last = { t: -1e4, x: 0, y: 0 };
    this.main.addEventListener('click', (e) => {
      if (e.detail === 0) return;
      const again = e.timeStamp - last.t < 400 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 30;
      if (again && this.shownAt >= last.t) { e.stopPropagation(); e.preventDefault(); } else last = { t: e.timeStamp, x: e.clientX, y: e.clientY };
    }, { capture: true });
    this.main.addEventListener('click', (e) => { const b = this.room && (e.target as Element).closest<HTMLElement>('button'); if (b && !b.closest('dialog')) this.tap = tapped(b); }, { capture: true });
    this.root.addEventListener('tslay:relics', () => { if (this.run) this.open(S.bookScreen(this.run, this.meta.wins, this.close, 3)); });
    addEventListener('hashchange', () => void this.fromLink());
    if (this.fromLink()) return;
    const test = /^#szenario-(a[123])$/.exec(location.hash);
    if (test) this.playScenario(scenarios[test[1]!]!());
    // Schloss sich das Spiel genau am Ende, wird der Run jetzt ausgewertet. Gezählt wird er nur einmal.
    else if (this.run && ['won', 'lost'].includes(this.run.screen)) this.finish();
    else this.title();
  }

  private applySettings(): void {
    setIllustrated(this.meta.illustrated);
    setSound(this.meta.sound, this.meta.volume);
    this.back.setMotion(this.meta.motion);
    this.root.classList.toggle('still', !this.meta.motion);
    this.root.classList.toggle('compact-battle', this.meta.combatDetails !== true);
  }

  private change = (m: Partial<Meta>): void => {
    this.meta = { ...this.meta, ...m };
    saveMeta(this.meta);
    this.applySettings();
    // Figuren sofort austauschen. Der Kampf liegt vollständig im Run und wird einfach neu aufgebaut.
    if ('illustrated' in m && this.training) this.training.redraw();
    else if ('illustrated' in m && this.run && !this.main.querySelector('.title-screen')) this.repaint();
  };

  /** `joint`: Zu zweit geht es von hier nur gemeinsam weiter. */
  private show(el: HTMLElement, fade = true, joint = false): void {
    this.contextHelp.reset();
    this.battle?.destroy();
    this.battle = null;
    if (this.training?.el !== el) { this.training?.destroy(); this.training = null; }
    this.main.replaceChildren(el);
    if (fade) el.classList.add('enter');
    this.main.scrollTop = 0;
    this.mateBar.hidden = !(joint && this.room);
    this.root.classList.toggle('duo', !this.mateBar.hidden);
    this.paintMate();
    S.centerMap(el);
    this.shownAt = performance.now();
    if (this.layer.firstChild) return;
    // Screenreader und Tastatur beginnen beim neuen Bildschirm.
    const start = el.querySelector<HTMLElement>('h1') ?? el;
    start.tabIndex = -1;
    start.focus({ preventScroll: true });
  }

  private repaint(): void {
    if (this.pending) return;
    const open = [...this.layer.childNodes], focus = document.activeElement;
    this.returnFocus = null;
    this.render(false);
    this.layer.replaceChildren(...open);
    this.main.inert = open.length > 0;
    if (focus instanceof HTMLElement) focus.focus({ preventScroll: true });
  }

  // ---------- Titel ----------

  private title = (): void => {
    this.leaveRoom();
    const hadRun = !!this.run;
    this.close();
    // Endete der Run gerade unter dem offenen Menü, bleibt das Ergebnis stehen.
    if (hadRun && !this.run) return;
    this.run ??= loadSavedRun();
    // Kam das Spiel über einen Koop-Link herein, steht die Auswertung eines beendeten Runs noch aus.
    if (!hadRun && this.run && ['won', 'lost'].includes(this.run.screen)) return this.finish();
    this.back.setScene('title');
    setScene(titleScene);
    const saved = this.run && !['won', 'lost'].includes(this.run.screen) ? this.run : null;
    const title = S.titleScreen({
      meta: this.meta, saved, broken: hasBrokenRun(),
      onContinue: () => { sfx.select(); this.render(); },
      onNew: (d, mode) => {
        sfx.select();
        const go = () => this.teach({ d, mode });
        if (saved) this.open(S.confirmModal('Der laufende Run geht dabei verloren.', 'Neu beginnen', go, this.close));
        else go();
      },
      onLearn: () => { sfx.select(); this.teach(null); },
      onCoop: () => { sfx.select(); this.playTogether(); },
      onBook: () => this.open(S.bookScreen(null, this.meta.wins, this.close)),
      onSettings: () => this.open(S.settingsModal(this.meta, this.change, this.close)),
    });
    title.append(h('div.corner', this.contextHelp.button()));
    this.show(title);
  };

  /** Die Einführung. Rovan steht vor jedem neuen Run, wer nicht üben will, geht gleich los. `first` ist der Run, der danach beginnen soll. Ein laufender Run wartet unberührt, er wird weder gelesen noch gespeichert. */
  private teach(first: { d: number; mode: R.RunMode } | null): void {
    const kept = this.run, inside = !this.main.querySelector('.title-screen');
    this.close();
    // Endete der Run gerade unter dem offenen Menü, bleibt das Ergebnis stehen.
    if (kept && !this.run) return;
    const run = this.run;
    this.run = null;
    const back = () => { this.run = run; if (inside && run) { this.back.setScene(worlds[run.act]!.id); this.render(); } else this.title(); };
    const begin = (mode: R.RunMode) => { this.run = run; this.muster(Math.min(first?.d ?? 0, R.maxDifficulty[mode]), mode); };
    this.back.setScene('maren');
    const view = new Training({
      speed: () => (this.meta.fast ? 2.2 : 1), motion: () => this.meta.motion, tools: () => this.menuButton(),
      later: first ? 'Direkt aufbrechen' : 'Zurück',
      ways: () => (first || !run
        ? [way('Expedition', () => begin('expedition'), true, 'expedition'), way('Kurzer Run', () => begin('kurz'), false, 'kurz'), ...(first ? [] : [way('Zum Titel', back, false)])]
        : [way('Zurück zum Run', () => { this.run = run; this.render(); }, true), way('Zum Titel', () => { this.run = run; this.title(); }, false)]),
      onSwap: (el) => { this.contextHelp.reset(); this.shownAt = performance.now(); S.centerMap(el); },
      onLeave: () => (first ? begin(first.mode) : back()),
      onDone: () => { if (!this.meta.tutorialDone) this.change({ tutorialDone: true }); },
    });
    this.training = view;
    setScene(sceneFor('training', 'maren'));
    this.show(view.el);
  }

  /** Teamwahl vor jedem Run. Bis zum Aufbruch bleibt alles, wie es war. */
  private muster(difficulty: number, mode: R.RunMode): void {
    this.close();
    this.back.setScene('title');
    setScene(titleScene);
    const el = teamScreen({
      wins: this.meta.wins, team: this.meta.team, trip: `${mode === 'expedition' ? 'Expedition' : 'Kurzer Run'} · Härtegrad ${difficulty}`,
      onGo: (team) => { sfx.select(); this.start(difficulty, mode, team); }, onBack: () => { sfx.tap(); this.title(); },
    });
    el.append(h('div.corner', this.contextHelp.button()));
    this.show(el);
  }

  private start(difficulty: number, mode: R.RunMode, team: string[]): void {
    this.close();
    const seed = Math.random().toString(36).slice(2, 8);
    // Segnungen kommen erst dazu, wenn jemand die Grundregeln kennt.
    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    this.run = R.newRun({ seed, id, difficulty, mode, team, known: this.meta.wins, contracts: this.meta.tutorialDone });
    this.change({ runs: this.meta.runs + 1, team });
    saveRun(this.run);
    this.enterWorld(true);
  }

  private enterWorld(first: boolean): void {
    const r = this.run!;
    this.back.setScene(worlds[r.act]!.id);
    preload([...r.team, ...worldFoes(r.act, r.mode === 'expedition' ? 'expedition' : 'kurz'), `boss/${worlds[r.act]!.id}/body`, `boss/${worlds[r.act]!.id}/arena`, `boss/${R.bossOf(r)[0]}/arena`, ...R.bossOf(r).flatMap((id) => enemyById[id]!.rebirth?.cores?.map((c) => c.id) ?? []), stationArtId('rest', worlds[r.act]!.id), stationArtId('shop', worlds[r.act]!.id)]);
    setScene(sceneFor('interlude', worlds[r.act]!.id));
    sfx.land(worlds[r.act]!.id);
    this.show(S.interludeScreen(r, first, () => { sfx.select(); this.go(first ? r : R.leaveInterlude(r)); }), true, !first);
  }

  /** Der Dank eines Hüters nach dem Boss. Er steht nur auf dem Bildschirm, im Run ändert sich nichts. */
  private thanks(act: number, contract: string | null | undefined, then: () => void): void {
    this.back.setScene(worlds[act]!.id);
    if (this.run) setScene(sceneFor('interlude', worlds[act]!.id));
    this.show(S.thanksScreen(act, contract, () => { sfx.select(); then(); }));
  }

  // ---------- Run ----------

  private go = (next: RunState): void => {
    if (this.room) { if (next === this.run) this.render(); else this.room.propose(next, this.tap); return; }
    const before = this.run?.screen;
    this.run = next;
    saveRun(next);
    if (next.screen === 'battle' && before !== 'battle') sfx.battle(worlds[next.act]!.id, next.battleTier === 'boss');
    this.render(before !== next.screen);
  };

  private render(fade = true): void {
    const r = this.run!;
    this.close();
    if (r.screen !== 'interlude') {
      this.back.setScene(worlds[r.act]!.id);
      if (r.screen !== 'won' && r.screen !== 'lost') setScene(sceneFor(r.screen, worlds[r.act]!.id, r.battleTier));
    }
    switch (r.screen) {
      case 'battle': return this.playBattle();
      case 'interlude': return this.thanks(r.act - 1, r.contract, () => this.enterWorld(false));
      case 'won':
      case 'lost': return this.finish();
      default: return this.show(this.withMenu(S.screenFor(r, this.go)), fade, true);
    }
  }

  private playBattle(): void {
    const r = this.run!, room = this.room;
    // Der letzte Schlag war noch zu sehen, der Run ist aber schon weiter.
    if (room && room.run !== r) return this.follow(room.run!, false);
    const state = room ? room.battle : r.battle!;
    sfx.arm();
    if (state.phase !== 'player') return this.afterBattle(state);
    const lead = room && r.fights === 1 && state.round === 1 ? room.lead() : undefined;
    const news = !lead && (room || this.meta.tutorialDone) && state.round === 1 ? introduce(Object.values(state.defs), this.meta.met) : null;
    if (news) this.change({ met: [...this.meta.met, news.id] });
    const then = (battle: BattleState) => () => { if (!room) this.afterBattle(battle); else if (this.battle === view) this.follow(room.run!, false); };
    const view: BattleView = new BattleView({
      state, act: r.act, intro: lead ?? news?.text, tier: r.battleTier ?? 'normal', arena: r.battleTier === 'boss' ? arenaUrl(worlds[r.act]!.id, state.enemies[0]!.defId) : null,
      speed: () => (this.meta.fast ? 2.2 : 1), motion: () => this.meta.motion,
      tutorial: !room && !this.meta.tutorialDone, topRight: h('div.right', S.relicRow(r, true), this.menuButton()),
      onChange: (battle) => { if (room) return; this.run = { ...this.run!, battle }; saveRun(this.run); },
      onEnd: (battle) => { if (this.layer.firstChild) this.pending = then(battle); else then(battle)(); },
      onTutorialDone: () => { if (!this.meta.tutorialDone) this.change({ tutorialDone: true }); },
      ...(room && { coop: room.seat() }),
    });
    this.show(view.el);
    this.battle = view;
  }

  private afterBattle(battle: BattleState): void {
    const next = R.finishBattle({ ...this.run!, battle });
    // Nach dem letzten Boss spielt die große Fanfare, nicht der kurze Ruf.
    if (battle.phase === 'won' && next.screen !== 'won') sfx.win();
    this.go(next);
  }

  private finish(): void {
    const r = this.run!;
    const { meta, grade, hero, find } = settle(this.meta, r);
    setScene(titleScene);
    if (r.screen === 'lost') sfx.lost(); else sfx.won();
    // Erst der Sieg samt Kennung, dann der Run: Bricht es dazwischen ab, zählt er trotzdem nur einmal.
    if (meta !== this.meta) this.change(meta);
    const room = this.room;
    if (room) { if (this.counted !== r.id) this.change({ runs: this.meta.runs + 1 }); this.counted = r.id ?? ''; } else saveRun(null);
    this.run = null;
    const end = () => {
      let able = room?.canRepeat ?? true;
      const draw = () => this.show(S.endScreen(r, grade, hero, find, room ? () => { sfx.select(); room.again(); } : () => this.teach({ d: r.difficulty, mode: r.mode ?? 'kurz' }), this.title, room && { again: able }), false);
      this.ending = room ? () => { if (able !== room.canRepeat) { able = room.canRepeat; draw(); } } : null;
      draw();
    };
    const newcomer = () => (hero ? this.show(S.newcomerScreen(hero, () => { sfx.select(); end(); })) : end());
    if (r.screen === 'won') this.thanks(r.act, r.contract, newcomer); else end();
  }

  /** Zeichnet das Ergebnis neu, wenn der andere nach dem Ende geht. */
  private ending: (() => void) | null = null;

  /** Einzelkampf aus der Testmatrix, ohne Run und ohne Speicherstand. */
  private playScenario(state: BattleState): void {
    this.run = null;
    this.back.setScene('maren');
    setScene(sceneFor('battle', 'maren'));
    const view = new BattleView({
      state, act: 0, tier: 'normal', speed: () => (this.meta.fast ? 2.2 : 1), motion: () => this.meta.motion, tutorial: false, arena: null,
      topRight: h('div.right', this.menuButton()), onChange: () => {}, onTutorialDone: () => {},
      onEnd: (s) => { this.open(S.confirmModal(s.phase === 'won' ? 'Szenario gewonnen.' : 'Szenario verloren.', 'Noch einmal', () => location.reload(), this.title)); },
    });
    this.show(view.el);
    this.battle = view;
  }

  // ---------- Zu zweit ----------

  /** Der gemeinsame Run liegt beim Gastgeber. Ein eigener Run bleibt unberührt im Speicher. */
  private playTogether(link?: string): void {
    this.leaveRoom();
    this.run = null;
    this.room = new CoopRoom({
      show: (el) => { this.run = null; this.close(); this.back.setScene('title'); setScene(titleScene); el.append(h('div.corner', this.contextHelp.button())); this.show(el); },
      follow: this.follow, view: () => this.battle, mate: () => { if (this.main.querySelector('.end-screen')) this.ending?.(); else this.paintMate(); },
      open: (el) => this.open(el), close: this.close, title: this.title, unlocked: () => this.meta.unlocked,
    });
    if (link) this.room.arrive(unpack(link), link.replace(/^#koop=/, '')); else this.room.lobby();
  }

  /** Der gemeinsame Run ist einen Schritt weiter, oder ihr seid wieder verbunden. */
  private follow = (run: RunState, first: boolean): void => {
    const before = this.run?.screen;
    this.run = run;
    if (run.screen === 'battle' && before !== 'battle') sfx.battle(worlds[run.act]!.id, run.battleTier === 'boss');
    if (run.screen === 'reward' && before === 'battle') sfx.win();
    if (!first) return this.render(before !== run.screen);
    this.close();
    this.enterWorld(true);
  };

  private paintMate(): void {
    if (this.mateBar.hidden || !this.room) return this.mateBar.replaceChildren();
    this.mateBar.replaceChildren(...this.room.bar());
    this.room.highlight(this.main);
  }

  /** Einladung oder Antwort aus einem Link. Die Adresse wird gleich wieder sauber, sonst käme sie beim Neuladen noch einmal. */
  private fromLink(): boolean {
    const link = location.hash;
    if (!link.startsWith('#koop=')) return false;
    history.replaceState(null, '', location.pathname + location.search);
    if (this.room?.playing) return true;
    if (this.room) this.room.arrive(unpack(link), link.slice(6)); else this.playTogether(link);
    return true;
  }

  private leaveRoom(): void {
    if (!this.room) return;
    this.room.leave();
    this.room = this.run = this.pending = this.ending = null;
  }

  // ---------- Überlagerungen ----------

  private menuButton(): HTMLElement {
    return h('div.help-tools', this.contextHelp.button(), h('button.icon-btn', { type: 'button', 'aria-label': 'Pause und Einstellungen', html: icon('menu'), onclick: () => this.menu() }));
  }

  private withMenu(el: HTMLElement): HTMLElement {
    el.append(h('div.corner', this.menuButton()));
    return el;
  }

  private menu(): void {
    sfx.tap();
    this.open(S.settingsModal(this.meta, this.change, this.close, [
      { label: 'Handbuch', run: () => this.open(S.bookScreen(this.run, this.meta.wins, this.close)) },
      ...(this.training || this.room ? [] : [{ label: 'Einführung', run: () => this.teach(null) }]),
      { label: 'Zum Titel', run: () => { if (location.hash) history.replaceState(null, '', location.pathname); this.title(); } },
    ]));
  }

  private open(el: HTMLElement): void {
    if (!this.layer.firstChild) this.returnFocus = document.activeElement?.matches(':focus-visible') ? document.activeElement : null;
    this.layer.replaceChildren(el);
    this.main.inert = true;
    (el.querySelector<HTMLElement>('[aria-selected="true"]') ?? el.querySelector('button'))?.focus({ preventScroll: true });
  }

  private close = (): void => {
    if (!this.layer.firstChild) return;
    this.layer.replaceChildren();
    this.main.inert = false;
    if (this.returnFocus instanceof HTMLElement && this.returnFocus.isConnected) this.returnFocus.focus({ preventScroll: true });
    this.returnFocus = null;
    const then = this.pending;
    this.pending = null;
    then?.();
  };
}
