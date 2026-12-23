import * as R from '../core/run';
import type { RunState } from '../core/run';
import type { BattleState } from '../core/types';
import { scenarios } from '../content/scenarios';
import { worldFoes, worlds } from '../content/worlds';
import { createBackdrop, type Backdrop } from './art/backdrop';
import { arenaUrl, preload, setIllustrated } from './art';
import { stationArtId } from './art/world-visuals';
import { icon } from './art/icons';
import { BattleView } from './battle-view';
import { h } from './dom';
import { ContextHelp } from './context-help';
import { Training, way } from './training-view';
import { introduce } from './text';
import { settle } from '../core/unlocks';
import { teamScreen } from './team-screen';
import { wantsGuide, hasBrokenRun, loadMeta, loadSavedRun, saveMeta, saveRun, type Meta } from './meta';
import * as S from './screens';
import { setMood, setSound, sfx, unlockSound } from './sound';

export class App {
  private meta: Meta = loadMeta();
  private run: RunState | null = loadSavedRun();
  private main = h('main');
  private layer = h('div.layer');
  private back: Backdrop;
  private battle: BattleView | null = null;
  private contextHelp: ContextHelp;
  private training: Training | null = null;
  private returnFocus: Element | null = null;
  private shownAt = 0;
  /** Kampfende, das auf das Schließen des Menüs wartet. */
  private pending: (() => void) | null = null;

  constructor(private root: HTMLElement) {
    const bg = h('div.backdrop');
    root.append(bg, h('div.grain', { 'aria-hidden': 'true' }), this.main, this.layer);
    this.back = createBackdrop(bg);
    this.contextHelp = new ContextHelp(this.main, (el, on, asked) => { this.open(el); if (asked) this.training?.signal('help'); else if (on.closest('.unit.enemy')) this.training?.signal('inspect'); }, this.close);
    this.applySettings();
    // Neu gezeichnet wird nur beim Drehen, sonst spränge die gescrollte Karte.
    addEventListener('resize', () => {
      this.back.resize();
      if (this.main.querySelector<HTMLElement>('.map .plot')?.dataset.portrait !== String(!S.isPortrait())) return;
      if (this.training) this.training.redraw(); else if (this.run?.screen === 'map') this.show(this.withMenu(S.mapScreen(this.run, this.go)), false);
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
    this.root.addEventListener('tslay:relics', () => { if (this.run) this.open(S.bookScreen(this.run, this.close, 3)); });
    const test = /^#szenario-(a[123])$/.exec(location.hash);
    if (test) this.playScenario(scenarios[test[1]!]!());
    // Schloss sich das Spiel genau am Ende, wird der Run jetzt ausgewertet. Gezählt wird er nur einmal.
    else if (this.run && ['won', 'lost'].includes(this.run.screen)) this.finish();
    else this.title();
  }

  private applySettings(): void {
    setIllustrated(this.meta.illustrated);
    setSound(this.meta.sound);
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

  private show(el: HTMLElement, fade = true): void {
    this.contextHelp.reset();
    this.battle?.destroy();
    this.battle = null;
    if (this.training?.el !== el) { this.training?.destroy(); this.training = null; }
    this.main.replaceChildren(el);
    if (fade) el.classList.add('enter');
    this.main.scrollTop = 0;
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
    const hadRun = !!this.run;
    this.close();
    // Endete der Run gerade unter dem offenen Menü, bleibt das Ergebnis stehen.
    if (hadRun && !this.run) return;
    this.run ??= loadSavedRun();
    this.back.setScene('title');
    setMood('title');
    const saved = this.run && !['won', 'lost'].includes(this.run.screen) ? this.run : null;
    const title = S.titleScreen({
      meta: this.meta, saved, broken: hasBrokenRun(),
      onContinue: () => { sfx.select(); this.render(); },
      onNew: (d, mode) => {
        sfx.select();
        // Vor dem ersten Run stellt sich Rovan vor. Wer nicht üben will, geht gleich los.
        const go = () => (wantsGuide(this.meta) ? this.teach({ d, mode }) : this.muster(d, mode));
        if (saved) this.open(S.confirmModal('Der laufende Run geht dabei verloren.', 'Neu beginnen', go, this.close));
        else go();
      },
      onLearn: () => { sfx.select(); this.teach(null); },
      onBook: () => this.open(S.bookScreen(null, this.close)),
      onSettings: () => this.open(S.settingsModal(this.meta, this.change, this.close)),
    });
    title.append(h('div.corner', this.contextHelp.button()));
    this.show(title);
  };

  /** Die Einführung. `first` ist der Run, der danach beginnen soll. Ein laufender Run wartet unberührt, er wird weder gelesen noch gespeichert. */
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
      onLeave: () => { if (!first) return back(); if (!this.meta.guided) this.change({ guided: true }); begin(first.mode); },
      onDone: () => { if (wantsGuide(this.meta)) this.change({ tutorialDone: true, guided: true }); },
    });
    this.training = view;
    setMood('maren');
    this.show(view.el);
  }

  /** Teamwahl vor jedem Run. Bis zum Aufbruch bleibt alles, wie es war. */
  private muster(difficulty: number, mode: R.RunMode): void {
    this.close();
    this.back.setScene('title');
    setMood('title');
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
    this.run = R.newRun({ seed, id, difficulty, mode, team, contracts: this.meta.tutorialDone });
    this.change({ runs: this.meta.runs + 1, team });
    saveRun(this.run);
    this.enterWorld(true);
  }

  private enterWorld(first: boolean): void {
    const r = this.run!;
    this.back.setScene(worlds[r.act]!.id);
    preload([...r.team, ...worldFoes(r.act, r.mode === 'expedition' ? 'expedition' : 'kurz'), `boss/${worlds[r.act]!.id}/body`, `boss/${worlds[r.act]!.id}/arena`, `boss/${R.bossOf(r)[0]}/arena`, stationArtId('rest', worlds[r.act]!.id), stationArtId('shop', worlds[r.act]!.id)]);
    setMood(worlds[r.act]!.id);
    this.show(S.interludeScreen(r, first, () => { sfx.select(); this.go(first ? r : R.leaveInterlude(r)); }));
  }

  /** Der Dank eines Hüters nach dem Boss. Er steht nur auf dem Bildschirm, im Run ändert sich nichts. */
  private thanks(act: number, contract: string | null | undefined, then: () => void): void {
    this.back.setScene(worlds[act]!.id);
    this.show(S.thanksScreen(act, contract, () => { sfx.select(); then(); }));
  }

  // ---------- Run ----------

  private go = (next: RunState): void => {
    const before = this.run?.screen;
    this.run = next;
    saveRun(next);
    this.render(before !== next.screen);
  };

  private render(fade = true): void {
    const r = this.run!;
    this.close();
    if (r.screen !== 'interlude') {
      this.back.setScene(worlds[r.act]!.id);
      setMood(worlds[r.act]!.id);
    }
    switch (r.screen) {
      case 'battle': return this.playBattle();
      case 'interlude': return this.thanks(r.act - 1, r.contract, () => this.enterWorld(false));
      case 'won':
      case 'lost': return this.finish();
      default: return this.show(this.withMenu(S.screenFor(r, this.go)), fade);
    }
  }

  private playBattle(): void {
    const r = this.run!;
    if (r.battle!.phase !== 'player') return this.afterBattle(r.battle!);
    const news = this.meta.tutorialDone && r.battle!.round === 1 ? introduce(Object.values(r.battle!.defs), this.meta.met) : null;
    if (news) this.change({ met: [...this.meta.met, news.id] });
    const view = new BattleView({
      state: r.battle!, act: r.act, intro: news?.text, tier: r.battleTier ?? 'normal', arena: r.battleTier === 'boss' ? arenaUrl(worlds[r.act]!.id, r.battle!.enemies[0]!.defId) : null,
      speed: () => (this.meta.fast ? 2.2 : 1), motion: () => this.meta.motion,
      tutorial: !this.meta.tutorialDone, topRight: h('div.right', S.relicRow(r, true), this.menuButton()),
      onChange: (battle) => { this.run = { ...this.run!, battle }; saveRun(this.run); },
      onEnd: (battle) => { if (this.layer.firstChild) this.pending = () => this.afterBattle(battle); else this.afterBattle(battle); },
      onTutorialDone: () => { if (!this.meta.tutorialDone) this.change({ tutorialDone: true }); },
    });
    this.show(view.el);
    this.battle = view;
  }

  private afterBattle(battle: BattleState): void {
    if (battle.phase === 'won') sfx.win();
    this.go(R.finishBattle({ ...this.run!, battle }));
  }

  private finish(): void {
    const r = this.run!;
    const { meta, grade, hero } = settle(this.meta, r);
    if (r.screen === 'lost') sfx.lose();
    // Erst der Sieg samt Kennung, dann der Run: Bricht es dazwischen ab, zählt er trotzdem nur einmal.
    if (meta !== this.meta) this.change(meta);
    saveRun(null);
    this.run = null;
    const end = () => this.show(S.endScreen(r, grade, hero, () => this.muster(r.difficulty, r.mode ?? 'kurz'), this.title));
    const newcomer = () => (hero ? this.show(S.newcomerScreen(hero, () => { sfx.select(); end(); })) : end());
    if (r.screen === 'won') this.thanks(r.act, r.contract, newcomer); else end();
  }

  /** Einzelkampf aus der Testmatrix, ohne Run und ohne Speicherstand. */
  private playScenario(state: BattleState): void {
    this.run = null;
    this.back.setScene('maren');
    const view = new BattleView({
      state, act: 0, tier: 'normal', speed: () => (this.meta.fast ? 2.2 : 1), motion: () => this.meta.motion, tutorial: false, arena: null,
      topRight: h('div.right', this.menuButton()), onChange: () => {}, onTutorialDone: () => {},
      onEnd: (s) => { this.open(S.confirmModal(s.phase === 'won' ? 'Szenario gewonnen.' : 'Szenario verloren.', 'Noch einmal', () => location.reload(), this.title)); },
    });
    this.show(view.el);
    this.battle = view;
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
      { label: 'Handbuch', run: () => this.open(S.bookScreen(this.run, this.close)) },
      ...(this.training ? [] : [{ label: 'Einführung', run: () => this.teach(null) }]),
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
