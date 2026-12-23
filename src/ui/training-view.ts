/** Rovans Einführung auf dem Bildschirm: seine Leiste oben, darunter der echte Kampf oder der echte Ort. */
import type { RunState } from '../core/run';
import type { BattleState } from '../core/types';
import { begin, goTo, report, steps, type Drill, type Signal } from '../content/training';
import { arenaUrl } from './art';
import { BattleView } from './battle-view';
import { h } from './dom';
import { guideEl, portraitScreen } from './guide';
import { screenFor } from './screens';
import { sfx } from './sound';

export interface TrainingOptions {
  speed: () => number;
  motion: () => boolean;
  /** Hintergrund und Licht der Übung. */
  world?: (scene: 'maren' | 'sahr') => void;
  /** Fragezeichen und Pause. */
  tools: () => HTMLElement;
  /** Zweiter Knopf der Begrüßung: gleich los oder zurück. */
  later: string;
  /** Was nach dem Abschied zur Wahl steht. Der erste Knopf ist der wichtigste. */
  ways: () => HTMLElement[];
  /** Der Inhalt wurde ausgetauscht. */
  onSwap(el: HTMLElement): void;
  onLeave(): void;
  onDone(): void;
}

const GREETING = 'Ich bin Rovan. Früher ging ich alleine. Das war mein größter Fehler. Ihr seid zu viert. Lernt, wie ihr euch gegenseitig den Rücken freihaltet.';
const FAREWELL = 'Mehr braucht ihr nicht. Alles andere erklärt euch das Fragezeichen, jederzeit und ohne Folgen.';

const btn = (label: string, cls: string, onclick: () => void) => h('button', { type: 'button', class: cls, onclick }, label);

export class Training {
  readonly el = h('section.training', { 'aria-label': 'Einführung' });
  private d: Drill | null = null;
  private battle: BattleView | null = null;
  private place = h('div.place');
  private count = h('p.count');
  private title = h('h2');
  private say = h('p.say', { role: 'status' });
  private line = h('i');
  private prev = btn('Zurück', 'prev', () => this.to(this.d!.i - 1));
  private again = btn('Noch einmal', 'again', () => this.to(this.d!.i));
  private next = btn('Weiter', 'next', () => (this.d!.i + 1 < steps.length ? this.to(this.d!.i + 1) : this.farewell()));

  constructor(private o: TrainingOptions) { this.portrait('Rovan', 'Der Pfadwächter', GREETING, [btn('Üben', 'cta', () => { sfx.select(); this.start(); }), btn(o.later, 'cta quiet later', () => { sfx.tap(); o.onLeave(); })]); }

  destroy(): void { this.battle?.destroy(); this.battle = null; }

  /** Was der Erklärmodus oder ein Tipp auf einen Gegner meldet. */
  signal(signal: Signal): void { if (this.d) this.take(report(this.d, { signal })); }

  /** Nach dem Drehen oder einer geänderten Einstellung: gleicher Stand, neu gezeichnet. */
  redraw(): void { if (this.d) this.draw(); }

  private portrait(name: string, sub: string, text: string, ways: HTMLElement[]): void {
    this.destroy();
    this.d = null;
    this.o.world?.('maren');
    const el = portraitScreen(guideEl('rovan', 'figure-large'), name, sub, text, ways);
    this.el.dataset.step = 'rovan';
    this.el.replaceChildren(el);
    this.o.onSwap(el);
  }

  private start(): void {
    this.el.replaceChildren(
      h('header.coach', guideEl('rovan', 'face'), h('div.words', this.count, this.title), this.say,
        h('nav', { 'aria-label': 'Übungen' }, this.prev, this.again, btn('Überspringen', 'skip', () => { sfx.tap(); this.o.onLeave(); }), this.next),
        this.o.tools(), h('div.way', { 'aria-hidden': 'true' }, this.line)),
      this.place);
    this.d = begin();
    this.draw();
  }

  private farewell(): void {
    sfx.win();
    this.o.onDone();
    this.portrait('Bereit', 'Rovan, der Pfadwächter', FAREWELL, this.o.ways());
  }

  private to(i: number): void {
    sfx.select();
    const before = this.d!;
    this.d = goTo(before, i);
    // Derselbe Kampf läuft einfach weiter, nur Rovan sagt etwas Neues.
    if (this.battle && this.d.state === before.state) { this.battle.cancel(); this.coach(); } else this.draw();
  }

  private take(d: Drill): void {
    const before = this.d!;
    this.d = d;
    if (d.over) return this.farewell();
    if (d.done && !before.done) sfx.gain();
    if (d.i !== before.i || (steps[d.i]!.kind === 'run' && d.state !== before.state)) this.draw(); else this.coach();
  }

  private coach(): void {
    const d = this.d!, state = d.done ? 'done' : d.missed ? 'missed' : 'open';
    this.el.dataset.step = steps[d.i]!.id;
    this.el.dataset.state = state;
    this.count.textContent = `Rovan · ${d.i + 1} von ${steps.length}`;
    this.title.textContent = steps[d.i]!.title;
    if (this.say.textContent !== d.say) this.say.textContent = d.say;
    this.line.style.width = `${(100 * (d.i + (d.done ? 1 : 0))) / steps.length}%`;
    (this.prev as HTMLButtonElement).disabled = d.i === 0;
  }

  private draw(): void {
    const d = this.d!, step = steps[d.i]!;
    this.destroy();
    this.coach();
    let el: HTMLElement;
    // Die zwei Klauen gibt es nur in der Wüste, mit eigener Arena.
    const claws = step.kind === 'battle' && step.scene === 'flanke';
    this.o.world?.(claws ? 'sahr' : 'maren');
    if (step.kind === 'battle') {
      // Der Stand zählt sofort, Rovan spricht erst, wenn die Bewegung vorbei ist.
      let told = d;
      this.battle = new BattleView({
        state: d.state as BattleState, act: claws ? 1 : 0, tier: claws ? 'boss' : 'normal', arena: claws ? arenaUrl('sahr', 'wuestenschatten_linke_klaue') : null, tutorial: false, speed: this.o.speed, motion: this.o.motion, topRight: h('div'),
        onChange: (state) => { told = this.d!; this.d = report(told, { state }); },
        onSettled: () => { const now = this.d!; this.d = told; this.take(now); },
        onInspect: () => this.signal('inspect'),
        onEnd: () => {}, onTutorialDone: () => {},
      });
      el = this.battle.el;
    } else el = screenFor(d.state as RunState, (r) => { if (this.d) this.take(report(this.d, { state: r })); });
    this.place.replaceChildren(el);
    this.place.scrollTop = 0;
    this.o.onSwap(el);
  }
}

/** Ein Weg aus dem Abschied heraus. */
export const way = (label: string, run: () => void, main: boolean, start?: string): HTMLElement => h('button.cta', { type: 'button', class: main ? '' : 'quiet', 'data-start': start, onclick: () => { sfx.select(); run(); } }, label);
