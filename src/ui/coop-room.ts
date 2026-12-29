/**
 * Zu zweit: einladen, verbinden, Helden wählen und den Run gemeinsam führen. Die Regeln stehen in `core/coop.ts`, die Bildschirme des Runs zeigt `app.ts`.
 * Zwei Wege zueinander: übers Internet mit einem einzigen Link (`online.ts`), oder direkt im selben WLAN mit Einladung und Antwort (`rtc.ts`), wenn der Dienst fehlt.
 */
import { CoopGame, firstDraft, isOver, type CoopSave, type Link, type Mark } from '../core/coop';
import { progress, type RunState } from '../core/run';
import { heroById, skillById } from '../content/heroes';
import { worlds } from '../content/worlds';
import type { BattleState } from '../core/types';
import type { BattleView, CoopSeat } from './battle-view';
import { h } from './dom';
import { draftScreen } from './draft-screen';
import { OnlineRoom, newRoom, onlineAvailable, roomOf } from './online';
import { invite, join, linkable, rtcAvailable, shareable, unpack, type Card, type HostInvitation } from './rtc';
import { sfx } from './sound';

export interface RoomHost {
  /** Eine Seite außerhalb des Runs. */
  show(el: HTMLElement): void;
  /** Den gemeinsamen Run zeigen, `first` mit der Geschichte der ersten Welt. */
  follow(run: RunState, first: boolean): void;
  view(): BattleView | null;
  /** Wünsche, Verbindung oder Bereitschaft haben sich geändert. */
  mate(): void;
  open(el: HTMLElement): void;
  close(): void;
  title(): void;
  /** Höchster Härtegrad, den dieser Spieler wählen darf. */
  unlocked(): number;
}

const PATIENCE = 20_000;
/** Im Speicher des Browsers: die Antwort aus einem angetippten Link, für das Fenster mit der Einladung. Und der laufende Run des Gastgebers. */
const MAIL = 'tslay.koop.antwort', SAVE = 'tslay.koop.run', /** Beim Gast: der Raum, in dem er gerade spielt. */ SEAT = 'tslay.koop.raum';
const NO_NET = 'Dieses Gerät ist gerade in keinem Netz. Schalte das WLAN ein und versuch es noch einmal.';
const LOST = 'Es kommt keine Verbindung zustande. Seid ihr beide im selben WLAN, und ist ein VPN ausgeschaltet?';
/** Eingebettet gibt es keinen Link zum Antippen, nur einen Code zum Einfügen. */
const links = linkable();
const NO_SERVICE = 'Der Vermittlungsdienst ist gerade nicht erreichbar. Bist du im Internet?';
const btn = (label: string, onclick: () => void, cls = '') => h('button.cta', { type: 'button', class: cls, onclick }, label) as HTMLButtonElement;
/** Wo ein gemerkter Run steht. */
const where = (r: RunState) => { const p = progress(r); return `${worlds[r.act]!.name}${p ? `, Ort ${p.done} von ${p.total}` : ''}`; };
const names = (ids: string[]) => ids.map((id) => heroById[id]!.displayName).join(' und ');
/** Privates Surfen kann den Speicher sperren. Dann fehlt nur die Bequemlichkeit. */
const store = {
  get(key: string): string | null { try { return localStorage.getItem(key); } catch { return null; } },
  set(key: string, value: string | null): void { try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); } catch { /* geht auch ohne */ } },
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
  /** Gerade steht eine Seite zum Verbinden da, nicht der Run. */
  private waiting = true;
  private draft: ReturnType<typeof draftScreen> | null = null;
  /** Der letzte Wunsch des anderen, der schon zu hören war. */
  private heard = 0;
  /** Schon vorbereitet, wenn der Knopf gedrückt wird: Das Teilen-Menü öffnet sich nur direkt nach einem Tipp. */
  private next: HostInvitation | null = null;
  /** Der Raum beim Vermittlungsdienst. Er überdauert Aussetzer und auch das Gehen des anderen. */
  private online: OnlineRoom | null = null;
  private code: string | null = null;
  private cancel: (() => void) | null = null;
  private say: HTMLElement = h('p.code-note', { role: 'status' });
  private over = false;
  private abort = new AbortController();
  private awake: WakeLockSentinel | null = null;

  constructor(private o: RoomHost) {
    const { signal } = this.abort;
    window.addEventListener('storage', (e) => { if (e.key === MAIL && e.newValue) this.collect(); }, { signal });
    // Ein Fenster im Hintergrund schläft womöglich und schaut deshalb beim Aufwachen selbst nach.
    document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') return; this.collect(true); if (!this.waiting || this.cancel) this.stayAwake(); }, { signal });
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

  /** Mitten im gemeinsamen Run. Ist die Verbindung weg, darf ein neuer Link übernehmen. */
  get playing(): boolean { return !this.waiting && !!this.game?.connected; }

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
    this.drop();
    if (direct && !rtcAvailable()) return this.page('Zu zweit', 'Dieser Browser kann sich nicht direkt mit einem anderen verbinden.', []);
    if (direct) void this.prepare().catch(() => {});
    const old = this.saved(), seat = direct ? null : roomOf(store.get(SEAT) ?? '');
    const start = (game: CoopGame, code: string | null) => { sfx.select(); this.o.close(); this.game = game; if (direct) void this.host(true); else this.openRoom(code ?? newRoom(), true); };
    const fresh = () => start(new CoopGame(this.events, { draft: firstDraft('expedition', 0) }), null);
    const run = old?.game.run;
    this.page('Zu zweit', `Der ganze Run zu zweit: Jeder führt zwei Helden, die Energie teilt ihr euch, und jeden Weg wählt ihr gemeinsam. ${direct ? 'Beide Geräte müssen im selben WLAN sein.' : 'Ihr könnt an verschiedenen Orten sein.'}`, [
      seat ? h('section.group', h('h2', 'Dein Platz ist noch da'), h('p.sub', 'Du warst als Gast dabei. Sobald dein Mitspieler das Spiel offen hat, geht es weiter.'), btn('Zurück zu eurem Run', () => { sfx.select(); this.enter(seat); }, 'main')) : null,
      old ? h('section.group', h('h2', run ? 'Euer Run ist noch da' : 'Eure Einladung ist noch da'), h('p.sub', run ? `${where(run)}. Du führst ${names(old.game.mine)}.` : 'Der Link, den du verschickt hast, gilt weiter.'), btn(run ? 'Weiterspielen' : 'Weiter warten', () => start(old.game, old.room), 'main')) : null,
      h('section.group', h('h2', old ? 'Neu beginnen' : 'Einladen'), h('p.sub', 'Alle zwölf Helden stehen zur Wahl. Ihr wählt, sobald ihr verbunden seid.'), btn('Mitspieler einladen', () => {
        if (run) this.o.open(this.modal('Euer laufender gemeinsamer Run geht dabei verloren.', btn('Neu beginnen', fresh, 'main'), btn('Zurück', this.o.close, 'quiet'))); else fresh();
      }, old || seat ? 'quiet' : 'main')),
      h('section.group', h('h2', 'Beitreten'), h('p.sub', links ? 'Tippe einfach auf den Link, den du bekommen hast. Oder füg ihn hier ein.' : 'Füg hier den Code ein, den du bekommen hast.'), pasteBox('Einladung', 'offer', (card) => void this.accept(card), direct ? undefined : (room) => this.enter(room)), note ? h('p.code-note', { role: 'alert' }, note) : null),
    ]);
  }

  private saved(): { game: CoopGame; room: string | null } | null {
    const text = store.get(SAVE);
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
    const tell = (...x: (string | HTMLElement)[]) => { if (this.online === room && this.waiting) this.say.replaceChildren(...x); };
    const room: OnlineRoom = this.online = new OnlineRoom(code, seat, {
      line: (on) => {
        if (up && !on) tell('Die Verbindung ist kurz weg, sie wird wiederhergestellt …');
        up = on;
        // Der Gast bekommt erst Bescheid, wenn auf sein Klopfen niemand antwortet.
        if (on) window.setTimeout(() => { if (up) tell(waiting); }, seat ? 3000 : 0);
      },
      joined: (link) => {
        if (this.over || this.online !== room) return link.close();
        const game = this.game ??= new CoopGame(this.events), away = !game.connected;
        game.attach(link);
        // Der Gast wartet auf den Stand, der Gastgeber hat ihn schon. Lädt nur der Gast neu, bleibt hier alles stehen.
        if (seat === 0) { if (away || this.waiting) this.resume(); else this.events.info(); }
      },
      full: () => tell('In diesem Run seid ihr schon zu zweit. Lass dir einen eigenen Link schicken.'),
      moved: () => {
        this.game?.leave();
        this.drop();
        this.page('Weiter im anderen Fenster', 'Du hast euren Run in einem neueren Fenster geöffnet. Dieses hier kannst du schließen.', []);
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
    const back = 'Geh zurück zu dem Fenster, in dem du eingeladen hast. Dieses hier kannst du schließen.';
    this.page('Antwort ist da', back, []);
    const late = window.setTimeout(() => {
      if (this.over) return;
      this.page('Antwort ist da', `${back} Geht es dort nicht von selbst los, füg die Antwort dort ein.`, [h('section.group', sendBox(code, 'Antwort').el)]);
    }, 1500);
    window.addEventListener('storage', (e) => { if (e.key === MAIL && !e.newValue) { window.clearTimeout(late); this.page('Verbunden', back, []); } }, { signal: this.abort.signal });
    // Erst leeren: Derselbe Wert noch einmal würde drüben niemanden wecken.
    store.set(MAIL, null);
    store.set(MAIL, code);
  }

  private collect(quiet = false): void {
    const card = this.next && unpack(store.get(MAIL) ?? '');
    if (card) void this.redeem(card, quiet).then((ok) => { if (ok) store.set(MAIL, null); });
  }

  private expect(x: { link: Promise<Link>; cancel(): void }): void {
    if (this.cancel === x.cancel) return;
    this.cancel?.();
    this.cancel = x.cancel;
    void x.link.then((link) => {
      if (this.over || this.cancel !== x.cancel) return link.close();
      this.cancel = this.next = null;
      const game = this.game ??= new CoopGame(this.events);
      game.attach(link);
      // Der Gast wartet auf den Stand, der Gastgeber hat ihn schon.
      if (game.seat === 0) this.resume();
    });
  }

  private page(title: string, text: string, parts: (HTMLElement | null)[]): void {
    this.waiting = true;
    this.draft = null;
    this.o.show(h('section.screen.coop-screen', h('div.head', h('h1', title), h('p.sub', text)), h('div.content', ...parts), h('footer.foot', btn('Zum Titel', () => { sfx.tap(); this.o.title(); }, 'quiet'))));
  }

  // ---------- Gemeinsamer Run ----------

  private events = {
    start: () => { this.keep(); this.resume(); },
    step: (state: BattleState, events: Parameters<BattleView['receive']>[1]) => { this.keep(); this.o.view()?.receive(state, events); },
    info: () => {
      const g = this.game!, theirs = g.picks[g.partner]?.sum ?? 0;
      if (this.waiting) return;
      if (g.draft) { this.keep(); this.draft?.draw(); return; }
      // Ein neuer Wunsch des anderen ist zu hören, falls man gerade woanders hinschaut.
      if (theirs && theirs !== this.heard) sfx.select();
      this.heard = theirs;
      this.o.view()?.refresh();
      this.o.mate();
    },
    refuse: (text: string) => { if (this.game!.draft) sfx.deny(); this.o.view()?.refuse(text); },
    lost: () => {
      const g = this.game!;
      this.events.info();
      // Nach dem Ende hält niemand mehr einen Platz frei.
      if (g.started && !(g.run && isOver(g.run))) this.lost();
    },
    broken: () => { this.drop(); store.set(SEAT, null); this.o.open(this.modal('Die beiden Geräte sind sich nicht einig, vermutlich läuft hier und dort eine andere Version. Ladet das Spiel auf beiden neu.', btn('Zum Titel', this.o.title, 'main'))); },
  };

  /** Ein Run dauert länger als ein Fenster offen ist: Der Gastgeber merkt sich den Stand, der Gast nur den Raum. */
  private keep(): void {
    const g = this.game;
    if (!g) return;
    const over = !!g.run && isOver(g.run);
    if (g.seat === 1) return store.set(SEAT, over ? null : this.code);
    const save: CoopSave | null = g.save();
    store.set(SAVE, save && JSON.stringify({ ...save, room: this.code }));
  }

  /** Ginge der Bildschirm beim Überlegen aus, wäre die Verbindung weg. */
  private stayAwake(): void {
    if (this.awake && !this.awake.released) return;
    void navigator.wakeLock?.request('screen').then((x) => { if (this.over || (this.awake && !this.awake.released)) void x.release(); else this.awake = x; }, () => {});
  }

  /** Zeigt, wo ihr gerade steht: Heldenwahl oder Run. */
  private resume(): void {
    const g = this.game!;
    this.stayAwake();
    this.waiting = false;
    this.heard = 0;
    if (g.draft) {
      this.draft = draftScreen(g, { unlocked: this.o.unlocked(), onBack: () => { sfx.tap(); this.o.title(); } });
      return this.o.show(this.draft.el);
    }
    this.draft = null;
    const r = g.run!;
    this.o.follow(r, r.act === 0 && r.path.length === 0 && r.screen === 'contract');
  }

  /** Der Run, wie er nach dem letzten gemeinsamen Schritt steht. */
  get run(): RunState | null { return this.game?.run ?? null; }
  get battle(): BattleState { return this.game!.state!; }
  get canRepeat(): boolean { return this.game!.seat === 0 && this.game!.connected; }
  again(): void { this.game!.again(); }
  lead(): string { return `Du führst ${names(this.game!.mine)}. Die Energie gehört euch beiden.`; }

  seat(): CoopSeat {
    const g = this.game!;
    return {
      mine: g.mine, use: (act) => this.linked(() => g.use(act)), toggleReady: () => this.linked(() => g.toggleReady()), aim: (skillId) => g.aim(skillId),
      status: () => {
        const ready = g.ready(g.seat), partnerReady = g.ready(g.partner);
        return { ready, partnerReady, text: !g.connected ? 'Keine Verbindung' : g.stalled ? 'Verbindung stockt' : partnerReady ? 'Mitspieler ist fertig' : g.partnerAim ? `Mitspieler wählt ${skillById[g.partnerAim]!.name}` : 'Mitspieler überlegt' };
      },
    };
  }

  /** Was dieser Spieler angetippt hat, wird zum Wunsch. Weiter geht es, wenn der andere dasselbe will. */
  propose(next: RunState, tap: { label: string; mark?: Mark }): void { this.linked(() => this.game!.propose(next, tap.label, tap.mark)); }

  /** Die Leiste unter jedem gemeinsamen Bildschirm. */
  bar(): HTMLElement[] {
    const g = this.game!, own = g.picks[g.seat], theirs = g.picks[g.partner];
    const words = !g.connected ? ['Keine Verbindung'] : g.stalled ? ['Verbindung stockt'] : theirs ? ['Mitspieler möchte ', h('b', theirs.label), ...(own ? (own.label === theirs.label ? [', nur an anderer Stelle als du'] : [', du ', h('b', own.label)]) : [])] : own ? ['Du möchtest ', h('b', own.label), '. Warte auf Zustimmung.'] : ['Ihr entscheidet gemeinsam. Tippe an, was du möchtest.'];
    const act = !g.connected ? null : theirs ? btn('Einverstanden', () => { sfx.select(); this.linked(() => g.agree(theirs.sum)); }, 'main') : own ? btn('Zurücknehmen', () => { sfx.tap(); g.withdraw(); }, 'quiet') : null;
    return [h('p', { role: 'status' }, ...words), ...(act ? [act] : [])];
  }

  /** Hebt hervor, was jeder möchte. */
  highlight(root: HTMLElement): void {
    root.querySelectorAll('.pick-own, .pick-mate').forEach((x) => x.classList.remove('pick-own', 'pick-mate'));
    const g = this.game!;
    for (const [seat, cls] of [[g.seat, 'pick-own'], [g.partner, 'pick-mate']] as const) {
      const mark = g.picks[seat]?.mark;
      if (mark) root.querySelector(`[${mark.by}="${CSS.escape(mark.value)}"]`)?.classList.add(cls);
    }
  }

  private linked(then: () => void): void { if (this.game!.connected) then(); else this.lost(); }

  private lost(): void {
    // Der Raum bleibt offen: Kommt der andere über denselben Link zurück, läuft der Run von selbst weiter.
    if (this.online) {
      const host = this.game!.seat === 0, box = host && this.code ? sendBox(this.code, 'Link').el : null;
      return this.o.open(this.modal(`Dein Mitspieler ist gegangen. ${host ? 'Tippt er wieder auf den Link, geht es hier' : 'Macht er weiter, geht es auch hier'} an derselben Stelle weiter, auch an einem anderen Tag.`, ...(box ? [box] : []), btn('Zum Titel', this.o.title, 'quiet')));
    }
    this.o.open(this.modal('Die Verbindung ist weg. Euer Run ist noch da: Mit einer neuen Einladung geht es an derselben Stelle weiter.', btn('Neu verbinden', () => this.reconnect(), 'main'), btn('Zum Titel', this.o.title, 'quiet')));
  }

  private reconnect(): void {
    sfx.select();
    if (this.game!.seat === 0) return void this.host();
    this.page('Neu verbinden', links ? 'Lass dir von deinem Mitspieler eine neue Einladung schicken und tippe darauf. Oder füg sie hier ein.' : 'Lass dir von deinem Mitspieler eine neue Einladung schicken und füg sie hier ein.', [h('section.group', pasteBox('Einladung', 'offer', (card) => void this.accept(card)))]);
  }

  private modal(text: string, ...actions: HTMLElement[]): HTMLElement {
    return h('div.modal', { role: 'alertdialog', 'aria-modal': 'true', 'aria-label': 'Zu zweit' }, h('div.sheet', h('p.story', text), h('div.actions', ...actions)));
  }
}
