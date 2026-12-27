/** Koop-Prototyp: einladen, verbinden, ein Kampf, Ergebnis. Die Regeln stehen in `core/coop.ts`, die Verbindung in `rtc.ts`. */
import { CoopGame, coopFoe, type Link } from '../core/coop';
import { heroById, skillById, startTeam } from '../content/heroes';
import { enemyById } from '../content/enemies';
import { arenaUrl, portraitEl, preload } from './art';
import { BattleView } from './battle-view';
import { h } from './dom';
import { invite, join, rtcAvailable } from './rtc';
import { sfx } from './sound';

export interface RoomHost {
  show(el: HTMLElement): void;
  fight(view: BattleView): void;
  scene(id: 'title' | 'battle'): void;
  open(el: HTMLElement): void;
  title(): void;
  tools(): HTMLElement;
  speed(): number;
  motion(): boolean;
  /** Führt es aus, sobald kein Menü mehr offen ist. */
  whenClear(then: () => void): void;
}

const PATIENCE = 20_000;
const btn = (label: string, onclick: () => void, cls = '') => h('button.cta', { type: 'button', class: cls, onclick }, label) as HTMLButtonElement;
const newSeed = () => Math.floor(Math.random() * 2 ** 31);
const names = (ids: string[]) => ids.map((id) => heroById[id]!.displayName).join(' und ');

/** Text zum Weiterschicken. Ohne Zugriff auf die Zwischenablage bleibt er markiert stehen. */
function codeBox(code: string, label: string): HTMLElement {
  const area = h('textarea.code', { readonly: true, rows: 3, 'aria-label': label }) as HTMLTextAreaElement;
  area.value = code;
  area.addEventListener('focus', () => area.select());
  const copy = btn('Kopieren', () => {
    sfx.tap();
    area.select();
    const done = (ok: boolean) => { copy.textContent = ok ? 'Kopiert' : 'Bitte selbst kopieren'; };
    if (navigator.clipboard) navigator.clipboard.writeText(code).then(() => done(true), () => done(false)); else done(false);
  }, 'main');
  return h('div.code-row', area, copy);
}

/** Feld für einen fremden Code samt Knopf und Fehlermeldung. `use` gibt eine Meldung zurück oder null. */
function pasteBox(label: string, action: string, use: (text: string) => Promise<string | null>, cls = 'main'): HTMLElement {
  const area = h('textarea.code', { rows: 3, 'aria-label': label, placeholder: 'Hier einfügen', spellcheck: 'false', autocomplete: 'off' }) as HTMLTextAreaElement, say = h('p.code-note', { role: 'status' });
  const go = btn(action, () => {
    if (!area.value.trim()) { say.textContent = 'Das Feld ist noch leer.'; area.focus(); return; }
    go.disabled = true;
    say.textContent = 'Einen Moment …';
    void use(area.value).then((text) => { go.disabled = false; say.textContent = text ?? ''; });
  }, cls);
  return h('div.paste', h('div.code-row', area, go), say);
}

export class CoopRoom {
  private game: CoopGame | null = null;
  private view: BattleView | null = null;
  private pick: string[] = startTeam.slice(0, 2);
  private cancel: (() => void) | null = null;
  private over = false;
  private finished = false;

  constructor(private o: RoomHost) {}

  leave(): void {
    this.over = true;
    this.cancel?.();
    this.game?.leave();
  }

  // ---------- Verbinden ----------

  lobby(): void {
    this.o.scene('title');
    if (!rtcAvailable()) return this.page('Zu zweit', 'Dieser Browser kann sich nicht direkt mit einem anderen verbinden.', []);
    const picks = h('div.faces', { role: 'group', 'aria-label': 'Deine zwei Helden' }), rest = h('p.sub');
    const draw = () => {
      picks.replaceChildren(...startTeam.map((id) => h('button.face-tab', { type: 'button', class: this.pick.includes(id) ? 'in on' : '', 'aria-pressed': this.pick.includes(id), 'data-pick': id, onclick: () => {
        // Es bleiben immer genau zwei: Wer dazukommt, löst den älteren ab.
        if (this.pick.includes(id)) return;
        this.pick = [this.pick[1]!, id];
        sfx.tap();
        draw();
        picks.querySelector<HTMLElement>(`[data-pick="${id}"]`)?.focus();
      } }, portraitEl(id), h('span', heroById[id]!.displayName))));
      rest.textContent = `Du führst ${names(this.pick)}, dein Mitspieler ${names(startTeam.filter((id) => !this.pick.includes(id)))}.`;
    };
    draw();
    this.page('Zu zweit', `Ein Testkampf gegen einen Boss. Jeder führt zwei Helden, die Energie teilt ihr euch. Beide Geräte müssen im selben WLAN sein.`, [
      h('section.group', h('h2', 'Einladen'), picks, rest, h('div', btn('Einladung erstellen', () => { sfx.select(); void this.host(); }, 'main'))),
      h('section.group', h('h2', 'Beitreten'), h('p.sub', 'Du hast eine Einladung bekommen? Füg sie hier ein.'), this.joinBox()),
    ]);
  }

  private joinBox(): HTMLElement {
    return pasteBox('Einladung', 'Beitreten', async (text) => {
      const x = await join(text);
      if (this.over) { x?.cancel(); return null; }
      if (!x) return 'Das ist keine vollständige Einladung. Sie beginnt mit TSLAY1.';
      this.expect(x);
      this.page('Fast geschafft', 'Schick diese Antwort zurück. Sobald dein Mitspieler sie eingefügt hat, geht es hier von selbst los.', [h('section.group', h('h2', 'Deine Antwort'), codeBox(x.code, 'Deine Antwort'))]);
      return null;
    }, 'quiet');
  }

  private async host(): Promise<void> {
    this.page('Einladung', 'Einen Moment, die Einladung wird erstellt.', []);
    const x = await invite();
    if (this.over) return x.cancel();
    this.game ??= new CoopGame(this.events, { seed: newSeed(), guest: startTeam.filter((id) => !this.pick.includes(id)) });
    this.expect(x);
    this.page('Einladung', 'Lass diese Seite offen, bis ihr verbunden seid.', [
      h('section.group', h('h2', '1. Einladung verschicken'), codeBox(x.code, 'Deine Einladung')),
      h('section.group', h('h2', '2. Antwort einfügen'), pasteBox('Antwort deines Mitspielers', 'Verbinden', async (text) => {
        if (!(await x.accept(text))) return 'Das ist keine passende Antwort. Sie beginnt mit TSLAY2 und gehört zu genau dieser Einladung.';
        const late = new Promise<'late'>((r) => window.setTimeout(() => r('late'), PATIENCE));
        if ((await Promise.race([x.link, late])) !== 'late') return null;
        return 'Es kommt keine Verbindung zustande. Seid ihr beide im selben WLAN? Geht zurück und beginnt mit einer neuen Einladung.';
      })),
    ]);
  }

  private expect(x: { link: Promise<Link>; cancel(): void }): void {
    this.cancel?.();
    this.cancel = x.cancel;
    void x.link.then((link) => {
      if (this.over || this.cancel !== x.cancel) return link.close();
      this.cancel = null;
      this.game ??= new CoopGame(this.events);
      this.game.attach(link);
      // Der Gast wartet auf den Aufbau, der Gastgeber hat ihn schon.
      if (this.game.seat === 0) this.fight();
    });
  }

  private page(title: string, text: string, parts: HTMLElement[]): void {
    this.o.show(h('section.screen.coop-screen', h('div.head', h('h1', title), h('p.sub', text)), h('div.content', ...parts), h('footer.foot', btn(this.game?.started ? 'Zum Titel' : 'Zurück', () => { sfx.tap(); this.o.title(); }, 'quiet'))));
  }

  // ---------- Kampf ----------

  private events = {
    start: () => { this.finished = false; this.fight(); },
    step: (state: CoopGame['state'], events: Parameters<BattleView['receive']>[1]) => this.view?.receive(state, events),
    info: () => this.view?.refresh(),
    refuse: (text: string) => this.view?.refuse(text),
    lost: () => { if (this.finished) this.result(); else { this.view?.refresh(); this.lost(); } },
    broken: () => this.o.open(this.modal('Die beiden Geräte sind sich über den Kampf nicht einig, vermutlich läuft hier und dort eine andere Version. Ladet das Spiel auf beiden neu.', btn('Zum Titel', this.o.title, 'main'))),
  };

  private fight(): void {
    const g = this.game!;
    this.o.scene('battle');
    if (g.state.phase !== 'player') return this.result();
    preload([...startTeam, coopFoe]);
    sfx.battle('maren', true);
    const view = this.view = new BattleView({
      state: g.state, act: 0, tier: 'boss', arena: arenaUrl('maren', coopFoe), speed: this.o.speed, motion: this.o.motion, tutorial: false, topRight: this.o.tools(),
      intro: `Du führst ${names(g.mine)}. Die Energie gehört euch beiden.`,
      onChange: () => {}, onTutorialDone: () => {}, onEnd: () => this.o.whenClear(() => { if (this.view === view) this.result(); }),
      coop: {
        mine: g.mine, use: (skillId, targetId) => this.online(() => g.use(skillId, targetId)), toggleReady: () => this.online(() => g.toggleReady()), aim: (skillId) => g.aim(skillId),
        status: () => {
          const ready = g.ready(g.seat), partnerReady = g.ready(g.partner);
          return { ready, partnerReady, text: !g.connected ? 'Keine Verbindung' : partnerReady ? 'Mitspieler ist fertig' : g.partnerAim ? `Mitspieler wählt ${skillById[g.partnerAim]!.name}` : 'Mitspieler überlegt' };
        },
      },
    });
    this.o.fight(view);
  }

  private online(then: () => void): void { if (this.game!.connected) then(); else this.lost(); }

  private lost(): void {
    this.o.open(this.modal('Die Verbindung ist weg. Euer Kampf ist noch da: Mit einer neuen Einladung geht es an derselben Stelle weiter.', btn('Neu verbinden', () => this.again(), 'main'), btn('Zum Titel', this.o.title, 'quiet')));
  }

  private again(): void {
    sfx.select();
    this.view = null;
    if (this.game!.seat === 0) return void this.host();
    this.page('Neu verbinden', 'Lass dir von deinem Mitspieler eine neue Einladung schicken.', [h('section.group', h('h2', 'Einladung einfügen'), this.joinBox())]);
  }

  private modal(text: string, ...actions: HTMLElement[]): HTMLElement {
    return h('div.modal', { role: 'alertdialog', 'aria-modal': 'true', 'aria-label': 'Zu zweit' }, h('div.sheet', h('p.story', text), h('div.actions', ...actions)));
  }

  // ---------- Ergebnis ----------

  private result(): void {
    const g = this.game!, s = g.state, won = s.phase === 'won';
    if (!this.finished) { if (won) sfx.win(); else sfx.lost(); }
    this.finished = true;
    this.view = null;
    const sum = (of: Record<string, number>, ids: string[]) => String(ids.reduce((n, id) => n + (of[id] ?? 0), 0));
    const row = (k: string, v: string) => h('div', h('dt', k), h('dd', v));
    const both = (k: string, of: Record<string, number>) => [row(`${k}, du`, sum(of, g.mine)), row(`${k}, Mitspieler`, sum(of, g.heroesOf(g.partner)))];
    this.o.show(h('section.end-screen', { class: won ? 'won' : 'lost' },
      h('h1.huge', won ? 'Gewonnen' : 'Niederlage'),
      h('p.story', won ? `Der ${enemyById[coopFoe]!.name} ist geschlagen.` : `Der ${enemyById[coopFoe]!.name} hat euch aufgehalten.`),
      h('dl.stats', row('Runden', String(s.round)), ...both('Energie', s.stats.energyByHero), ...both('Schaden', s.stats.damageByHero)),
      g.connected ? (g.seat === 0 ? null : h('p.sub', 'Dein Mitspieler kann noch einmal beginnen. Du kommst dann von selbst mit.')) : h('p.sub', 'Dein Mitspieler ist nicht mehr verbunden.'),
      h('div.actions', g.connected && g.seat === 0 ? btn('Noch einmal', () => { sfx.select(); g.again(newSeed()); }, 'main') : null, btn('Zum Titel', this.o.title, 'quiet'))));
  }
}
