/**
 * Koop-Prototyp: einladen, verbinden, ein Kampf, Ergebnis. Die Regeln stehen in `core/coop.ts`.
 * Zwei Wege zueinander: übers Internet mit einem einzigen Link (`online.ts`), oder direkt im selben WLAN mit Einladung und Antwort (`rtc.ts`), wenn der Dienst fehlt.
 */
import { CoopGame, coopFoe, type CoopSetup, type Link } from '../core/coop';
import { heroById, skillById, startTeam } from '../content/heroes';
import { enemyById } from '../content/enemies';
import { arenaUrl, portraitEl, preload } from './art';
import { BattleView } from './battle-view';
import { h } from './dom';
import { OnlineRoom, newRoom, onlineAvailable, roomOf } from './online';
import { invite, join, linkable, rtcAvailable, shareable, unpack, type Card, type HostInvitation } from './rtc';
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
/** Im Speicher des Browsers: die Antwort aus einem angetippten Link, für das Fenster mit der Einladung. Und der laufende Kampf des Gastgebers. */
const MAIL = 'tslay.koop.antwort', SAVE = 'tslay.koop.kampf', /** Beim Gast: der Raum, in dem er gerade spielt. */ SEAT = 'tslay.koop.raum';
const NO_NET = 'Dieses Gerät ist gerade in keinem Netz. Schalte das WLAN ein und versuch es noch einmal.';
const LOST = 'Es kommt keine Verbindung zustande. Seid ihr beide im selben WLAN, und ist ein VPN ausgeschaltet?';
/** Eingebettet gibt es keinen Link zum Antippen, nur einen Code zum Einfügen. */
const links = linkable();
const NO_SERVICE = 'Der Vermittlungsdienst ist gerade nicht erreichbar. Bist du im Internet?';
const btn = (label: string, onclick: () => void, cls = '') => h('button.cta', { type: 'button', class: cls, onclick }, label) as HTMLButtonElement;
const newSeed = () => Math.floor(Math.random() * 2 ** 31);
const names = (ids: string[]) => ids.map((id) => heroById[id]!.displayName).join(' und ');
/** Privates Surfen kann den Speicher sperren. Dann fehlt nur die Bequemlichkeit. */
const store = {
  get(where: Storage, key: string): string | null { try { return where.getItem(key); } catch { return null; } },
  set(where: Storage, key: string, value: string | null): void { try { if (value === null) where.removeItem(key); else where.setItem(key, value); } catch { /* geht auch ohne */ } },
};

/** Weiterschicken mit einem Tipp: auf dem Handy über das Teilen-Menü, sonst über die Zwischenablage. Gelingt beides nicht, steht der Text zum Kopieren da. */
function sendBox(code: string, what: string): { el: HTMLElement; send(): void } {
  const text = shareable(code), link = text !== code, canShare = link && !!navigator.share && matchMedia('(pointer: coarse)').matches;
  const area = h('input.code', { readonly: true, value: text, 'aria-label': `${what} zum Kopieren` }) as HTMLInputElement, note = h('p.code-note', { role: 'status' });
  area.addEventListener('focus', () => area.select());
  const copy = () => {
    const done = (ok: boolean) => { note.textContent = ok ? `${what} kopiert. Jetzt deinem Mitspieler schicken.` : 'Bitte den Text im Feld selbst kopieren.'; if (!ok) area.select(); };
    // In einem eingebetteten Fenster ist die Zwischenablage oft gesperrt. Der alte Weg über die Auswahl geht dort trotzdem.
    const byHand = () => { area.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* bleibt beim Hinweis */ } done(ok); };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => done(true), byHand); else byHand();
  };
  const share = () => navigator.share({ title: 'T-Slay zu zweit', url: text }).then(() => { note.textContent = `${what} verschickt.`; }, () => {});
  const send = () => { if (canShare) void share(); else copy(); };
  return { send, el: h('div.paste', h('div.actions', btn(canShare ? `${what} teilen` : `${what} kopieren`, () => { sfx.tap(); send(); }, 'main'), canShare ? btn('Kopieren', () => { sfx.tap(); copy(); }, 'quiet') : null), note, area) };
}

/** Feld für einen Link oder Code vom anderen. Sobald etwas Brauchbares darin steht, geht es ohne weiteren Knopf los. */
function pasteBox(label: string, kind: Card['kind'], use: (card: Card) => void, enter?: (room: string) => void): HTMLElement {
  const say = h('p.code-note', { role: 'status' });
  const area = h('input.code', { 'aria-label': label, placeholder: 'Hier einfügen', spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', oninput: () => {
    const room = enter && roomOf(area.value);
    if (room) return enter(room);
    const card = unpack(area.value);
    say.textContent = !area.value.trim() ? '' : !card ? 'Das ist kein vollständiger Link oder Code.' : card.kind !== kind ? (kind === 'answer' ? 'Das ist eine Einladung. Hier gehört die Antwort hin.' : 'Das ist eine Antwort. Sie gehört in das Fenster, in dem die Einladung entstand.') : '';
    if (card?.kind === kind) use(card);
  } }) as HTMLInputElement;
  return h('div.paste', area, say);
}

export class CoopRoom {
  private game: CoopGame | null = null;
  private view: BattleView | null = null;
  private pick: string[] = startTeam.slice(0, 2);
  /** Schon vorbereitet, wenn der Knopf gedrückt wird: Das Teilen-Menü öffnet sich nur direkt nach einem Tipp. */
  private next: HostInvitation | null = null;
  /** Der Raum beim Vermittlungsdienst. Er überdauert Aussetzer und auch das Gehen des anderen. */
  private online: OnlineRoom | null = null;
  private code: string | null = null;
  private cancel: (() => void) | null = null;
  private say: HTMLElement = h('p.code-note', { role: 'status' });
  private over = false;
  private finished = false;
  private abort = new AbortController();
  private awake: WakeLockSentinel | null = null;

  constructor(private o: RoomHost) {
    const { signal } = this.abort;
    window.addEventListener('storage', (e) => { if (e.key === MAIL && e.newValue) this.collect(); }, { signal });
    // Ein Fenster im Hintergrund schläft womöglich und schaut deshalb beim Aufwachen selbst nach.
    document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') return; this.collect(true); if (this.view || this.cancel) this.stayAwake(); }, { signal });
  }

  leave(): void {
    this.over = true;
    this.abort.abort();
    this.next?.cancel();
    this.cancel?.();
    this.game?.leave();
    this.online?.close();
    void this.awake?.release();
  }

  /** Mitten im gemeinsamen Kampf. Ist die Verbindung weg, darf ein neuer Link übernehmen. */
  get playing(): boolean { return !!this.view && !!this.game?.connected; }

  // ---------- Verbinden ----------

  /** Der Weg über einen angetippten Link. */
  arrive(card: Card | null, code: string): void {
    const room = roomOf(code);
    if (room) return onlineAvailable() ? this.enter(room) : this.lobby('Diese Einladung geht übers Internet, das kann diese Fassung nicht.');
    if (!rtcAvailable()) return this.lobby();
    if (!card) return this.lobby('Der Link ist unvollständig. Lass ihn dir noch einmal schicken.');
    if (card.kind === 'offer') return void this.accept(card);
    if (this.next) return void this.redeem(card);
    this.deliver(code);
  }

  /** `direct` heißt: im selben WLAN, ohne Dienst. */
  lobby(note = '', direct = !onlineAvailable()): void {
    this.o.scene('title');
    this.drop();
    if (direct && !rtcAvailable()) return this.page('Zu zweit', 'Dieser Browser kann sich nicht direkt mit einem anderen verbinden.', []);
    if (direct) void this.prepare().catch(() => {});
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
    const old = this.saved(), seat = direct ? null : roomOf(store.get(sessionStorage, SEAT) ?? '');
    const start = (game: CoopGame, code: string | null) => { sfx.select(); this.game = game; if (direct) void this.host(true); else this.openRoom(code ?? newRoom(), true); };
    this.page('Zu zweit', `Ein Testkampf gegen einen Boss. Jeder führt zwei Helden, die Energie teilt ihr euch. ${direct ? 'Beide Geräte müssen im selben WLAN sein.' : 'Ihr könnt an verschiedenen Orten sein.'}`, [
      seat ? h('section.group', h('h2', 'Dein Platz ist noch da'), h('p.sub', 'Du warst als Gast in einem Kampf.'), btn('Zurück in den Kampf', () => { sfx.select(); this.enter(seat); }, 'main')) : null,
      old ? h('section.group', h('h2', 'Euer Kampf ist noch da'), h('p.sub', `Runde ${old.game.state.round}. Du führst ${names(old.game.mine)}.`), btn('Kampf fortsetzen', () => start(old.game, old.room), 'main')) : null,
      h('section.group', h('h2', 'Einladen'), picks, rest, btn('Mitspieler einladen', () => start(this.create({ seed: newSeed(), guest: startTeam.filter((id) => !this.pick.includes(id)) }), null), old || seat ? 'quiet' : 'main')),
      h('section.group', h('h2', 'Beitreten'), h('p.sub', links ? 'Tippe einfach auf den Link, den du bekommen hast. Oder füg ihn hier ein.' : 'Füg hier den Code ein, den du bekommen hast.'), pasteBox('Einladung', 'offer', (card) => void this.accept(card), direct ? undefined : (room) => this.enter(room)), note ? h('p.code-note', { role: 'alert' }, note) : null),
    ]);
  }

  private create(setup?: CoopSetup): CoopGame { this.finished = false; return new CoopGame(this.events, setup); }

  private saved(): { game: CoopGame; room: string | null } | null {
    const text = store.get(sessionStorage, SAVE);
    if (!text) return null;
    try {
      const x = JSON.parse(text), game = CoopGame.resume(this.events, x);
      return game && { game, room: typeof x.room === 'string' ? roomOf(x.room) : null };
    } catch { return null; }
  }

  // ---------- Übers Internet ----------

  /** Gastgeber: Der Raum steht sofort fest, der Link lässt sich also gleich mit dem ersten Tipp teilen. */
  private openRoom(code: string, now = false): void {
    this.stayAwake();
    const box = sendBox(code, 'Einladung');
    this.say = h('p.code-note', { role: 'status' });
    this.page('Einladung', 'Sobald dein Mitspieler den Link antippt, geht es los. Lass dieses Fenster so lange offen.', [h('section.group', h('h2', 'Link schicken'), box.el, this.say)]);
    this.connect(code, 0, 'Warte auf deinen Mitspieler …');
    this.keep();
    if (now) box.send();
  }

  /** Gast: Der Link genügt, eine Antwort braucht es nicht. */
  private enter(code: string): void {
    this.o.scene('title');
    this.stayAwake();
    this.next?.cancel();
    this.next = null;
    this.game = null;
    this.say = h('p.code-note', { role: 'status' }, 'Verbindung wird aufgebaut …');
    this.page('Du bist eingeladen', 'Gleich geht es los.', [h('section.group', this.say)]);
    this.connect(code, 1, 'Dein Mitspieler ist gerade nicht da. Sobald er das Spiel wieder offen hat, geht es hier von selbst los.');
  }

  private drop(): void { this.online?.close(); this.online = null; this.code = null; }

  private connect(code: string, seat: 0 | 1, waiting: string): void {
    this.drop();
    this.code = code;
    let up = false;
    const tell = (...x: (string | HTMLElement)[]) => { if (this.online === room && !this.view) this.say.replaceChildren(...x); };
    const room: OnlineRoom = this.online = new OnlineRoom(code, seat, {
      line: (on) => {
        if (up && !on) tell('Die Verbindung ist kurz weg, sie wird wiederhergestellt …');
        up = on;
        // Der Gast bekommt erst Bescheid, wenn auf sein Klopfen niemand antwortet.
        if (on) window.setTimeout(() => { if (up) tell(waiting); }, seat ? 3000 : 0);
      },
      joined: (link) => {
        if (this.over || this.online !== room) return link.close();
        this.game ??= this.create();
        const away = !this.game.connected;
        this.game.attach(link);
        // Der Gast wartet auf den Aufbau, der Gastgeber hat ihn schon. Lädt nur der Gast neu, bleibt hier alles stehen.
        if (seat === 1) return;
        if (away || !this.view) this.fight(); else this.view.refresh();
      },
      full: () => tell('An diesem Kampf sitzen schon zwei. Lass dir einen eigenen Link schicken.'),
      moved: () => {
        this.game?.leave();
        this.drop();
        this.page('Weiter im anderen Fenster', 'Du hast den Kampf in einem neueren Fenster geöffnet. Dieses hier kannst du schließen.', []);
      },
    });
    window.setTimeout(() => { if (!up) tell(NO_SERVICE, ' ', ...(seat ? [] : [btn('Im selben WLAN spielen', () => { sfx.tap(); this.lobby('', true); }, 'quiet')])); }, PATIENCE / 2);
  }

  // ---------- Im selben WLAN ----------

  private async prepare(): Promise<HostInvitation | null> {
    this.next?.cancel();
    this.next = null;
    const x = await invite();
    if (!x) return this.next;
    if (this.over || this.next) { x.cancel(); return this.next; }
    return (this.next = x);
  }

  /** `now` heißt: Der Tipp auf „Einladen“ öffnet gleich das Teilen-Menü. */
  private async host(now = false): Promise<void> {
    const wait = window.setTimeout(() => this.page('Einladung', 'Einen Moment, die Einladung wird erstellt.', []), 150);
    const x = this.next ?? (await this.prepare().catch(() => null));
    window.clearTimeout(wait);
    if (this.over) return;
    if (!x) return this.page('Einladung', NO_NET, [h('section.group', btn('Noch einmal versuchen', () => { sfx.tap(); void this.host(); }, 'main'))]);
    this.expect(x);
    this.stayAwake();
    const box = sendBox(x.code, 'Einladung');
    this.say = h('p.code-note', { role: 'status' });
    this.page('Einladung', 'Lass dieses Fenster offen, bis ihr verbunden seid.', [
      h('section.group', h('h2', '1. Einladung schicken'), box.el),
      h('section.group', h('h2', links ? '2. Antwort antippen' : '2. Antwort einfügen'), h('p.sub', links ? 'Dein Mitspieler schickt dir einen Link zurück. Tippe darauf und komm hierher zurück. Oder füg ihn hier ein.' : 'Dein Mitspieler schickt dir einen Code zurück. Füg ihn hier ein.'), pasteBox('Antwort deines Mitspielers', 'answer', (card) => void this.redeem(card)), this.say),
    ]);
    if (now) box.send();
  }

  private async redeem(card: Card, quiet = false): Promise<boolean> {
    const x = this.next, r = await x?.accept(card);
    if (!x || r === 'used') return false;
    if (r === 'foreign') { if (!quiet) this.say.textContent = 'Diese Antwort gehört zu einer älteren Einladung. Schick deinem Mitspieler die neue.'; return false; }
    this.say.textContent = 'Verbindung wird aufgebaut …';
    const late = new Promise<'late'>((go) => window.setTimeout(() => go('late'), PATIENCE));
    void Promise.race([x.link, late]).then((y) => {
      if (y !== 'late' || this.over || this.next !== x) return;
      this.say.replaceChildren(LOST, ' ', btn('Neue Einladung', () => { sfx.tap(); void this.prepare().catch(() => null).then(() => this.host()); }, 'quiet'));
    });
    return true;
  }

  private async accept(card: Card): Promise<void> {
    this.o.scene('title');
    this.page('Du bist eingeladen', 'Einen Moment, die Antwort wird vorbereitet.', []);
    const x = await join(card).catch(() => null);
    if (this.over) { if (typeof x === 'object') x?.cancel(); return; }
    if (x === 'offline') return this.page('Du bist eingeladen', NO_NET, [h('section.group', btn('Noch einmal versuchen', () => { sfx.tap(); void this.accept(card); }, 'main'))]);
    if (!x) return this.lobby('Diese Einladung funktioniert hier nicht. Lass dir eine neue schicken.');
    this.next?.cancel();
    this.next = null;
    this.expect(x);
    this.stayAwake();
    if (this.game?.seat === 0) this.game = null;
    this.page('Du bist dabei', 'Schick noch die Antwort zurück. Sobald dein Mitspieler sie angetippt oder eingefügt hat, geht es hier von selbst los.', [h('section.group', h('h2', 'Antwort schicken'), sendBox(x.code, 'Antwort').el)]);
  }

  /** Dieses Fenster kam aus einem Antwort-Link. Die Einladung wartet in einem anderen, dorthin geht der Code. */
  private deliver(code: string): void {
    this.o.scene('title');
    const back = 'Geh zurück zu dem Fenster, in dem du eingeladen hast. Dieses hier kannst du schließen.';
    this.page('Antwort ist da', back, []);
    const late = window.setTimeout(() => {
      if (this.over) return;
      this.page('Antwort ist da', `${back} Beginnt der Kampf dort nicht von selbst, füg die Antwort dort ein.`, [h('section.group', sendBox(code, 'Antwort').el)]);
    }, 1500);
    window.addEventListener('storage', (e) => { if (e.key === MAIL && !e.newValue) { window.clearTimeout(late); this.page('Verbunden', back, []); } }, { signal: this.abort.signal });
    // Erst leeren: Derselbe Wert noch einmal würde drüben niemanden wecken.
    store.set(localStorage, MAIL, null);
    store.set(localStorage, MAIL, code);
  }

  private collect(quiet = false): void {
    const card = this.next && unpack(store.get(localStorage, MAIL) ?? '');
    if (card) void this.redeem(card, quiet).then((ok) => { if (ok) store.set(localStorage, MAIL, null); });
  }

  private expect(x: { link: Promise<Link>; cancel(): void }): void {
    if (this.cancel === x.cancel) return;
    this.cancel?.();
    this.cancel = x.cancel;
    void x.link.then((link) => {
      if (this.over || this.cancel !== x.cancel) return link.close();
      this.cancel = this.next = null;
      this.game ??= this.create();
      this.game.attach(link);
      // Der Gast wartet auf den Aufbau, der Gastgeber hat ihn schon.
      if (this.game.seat === 0) this.fight();
    });
  }

  private page(title: string, text: string, parts: (HTMLElement | null)[]): void {
    this.view = null;
    this.o.show(h('section.screen.coop-screen', h('div.head', h('h1', title), h('p.sub', text)), h('div.content', ...parts), h('footer.foot', btn('Zum Titel', () => { sfx.tap(); this.o.title(); }, 'quiet'))));
  }

  // ---------- Kampf ----------

  private events = {
    start: () => { this.finished = false; this.keep(); this.fight(); },
    step: (state: CoopGame['state'], events: Parameters<BattleView['receive']>[1]) => { this.keep(); this.view?.receive(state, events); },
    info: () => this.view?.refresh(),
    refuse: (text: string) => this.view?.refuse(text),
    lost: () => {
      if (this.finished) return this.result();
      this.view?.refresh();
      // Ist der Kampf schon entschieden, folgt gleich das Ergebnis.
      if (this.game!.started && this.game!.state.phase === 'player') this.lost();
    },
    broken: () => { this.drop(); store.set(sessionStorage, SEAT, null); this.o.open(this.modal('Die beiden Geräte sind sich über den Kampf nicht einig, vermutlich läuft hier und dort eine andere Version. Ladet das Spiel auf beiden neu.', btn('Zum Titel', this.o.title, 'main'))); },
  };

  /** Lädt ein Handy die Seite neu, ist der Kampf noch da: Der Gastgeber merkt sich den Verlauf, der Gast nur den Raum. */
  private keep(): void {
    const g = this.game;
    if (g?.seat === 1 && this.code) store.set(sessionStorage, SEAT, this.code);
    if (g?.seat === 0) store.set(sessionStorage, SAVE, g.state.phase === 'player' ? JSON.stringify({ ...g.save(), room: this.code }) : null);
  }

  /** Ginge der Bildschirm beim Überlegen aus, wäre die Verbindung weg. */
  private stayAwake(): void {
    if (this.awake && !this.awake.released) return;
    void navigator.wakeLock?.request('screen').then((x) => { if (this.over || (this.awake && !this.awake.released)) void x.release(); else this.awake = x; }, () => {});
  }

  private fight(): void {
    const g = this.game!;
    this.stayAwake();
    this.o.scene('battle');
    if (g.state.phase !== 'player') return this.result();
    preload([...startTeam, coopFoe]);
    sfx.battle('maren', true);
    const view = this.view = new BattleView({
      state: g.state, act: 0, tier: 'boss', arena: arenaUrl('maren', coopFoe), speed: this.o.speed, motion: this.o.motion, tutorial: false, topRight: this.o.tools(),
      intro: `Du führst ${names(g.mine)}. Die Energie gehört euch beiden.`,
      onChange: () => {}, onTutorialDone: () => {}, onEnd: () => this.o.whenClear(() => { if (this.view === view) this.result(); }),
      coop: {
        mine: g.mine, use: (skillId, targetId) => this.linked(() => g.use(skillId, targetId)), toggleReady: () => this.linked(() => g.toggleReady()), aim: (skillId) => g.aim(skillId),
        status: () => {
          const ready = g.ready(g.seat), partnerReady = g.ready(g.partner);
          return { ready, partnerReady, text: !g.connected ? 'Keine Verbindung' : g.stalled ? 'Verbindung stockt' : partnerReady ? 'Mitspieler ist fertig' : g.partnerAim ? `Mitspieler wählt ${skillById[g.partnerAim]!.name}` : 'Mitspieler überlegt' };
        },
      },
    });
    this.o.fight(view);
  }

  private linked(then: () => void): void { if (this.game!.connected) then(); else this.lost(); }

  private lost(): void {
    // Der Raum bleibt offen: Kommt der andere über denselben Link zurück, läuft der Kampf von selbst weiter.
    if (this.online) {
      const host = this.game!.seat === 0, box = host && this.code ? sendBox(this.code, 'Link').el : null;
      return this.o.open(this.modal(`Dein Mitspieler ist gegangen. ${host ? 'Tippt er wieder auf den Link, geht es hier' : 'Macht er weiter, geht es auch hier'} an derselben Stelle weiter.`, ...(box ? [box] : []), btn('Zum Titel', this.o.title, 'quiet')));
    }
    this.o.open(this.modal('Die Verbindung ist weg. Euer Kampf ist noch da: Mit einer neuen Einladung geht es an derselben Stelle weiter.', btn('Neu verbinden', () => this.again(), 'main'), btn('Zum Titel', this.o.title, 'quiet')));
  }

  private again(): void {
    sfx.select();
    this.view = null;
    if (this.game!.seat === 0) return void this.host();
    this.page('Neu verbinden', links ? 'Lass dir von deinem Mitspieler eine neue Einladung schicken und tippe darauf. Oder füg sie hier ein.' : 'Lass dir von deinem Mitspieler eine neue Einladung schicken und füg sie hier ein.', [h('section.group', pasteBox('Einladung', 'offer', (card) => void this.accept(card)))]);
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
    store.set(sessionStorage, SEAT, null);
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
