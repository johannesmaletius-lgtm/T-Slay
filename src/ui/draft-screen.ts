/** Heldenwahl zu zweit: Beide sehen dieselbe Aufstellung und ändern sie gleichzeitig. Wem ein Held gehört, entscheidet der Gastgeber. */
import { everyone, type CoopGame } from '../core/coop';
import { coopFoes, difficultyRules, maxDifficulty, type RunMode } from '../core/run';
import { heroById, heroIdentity } from '../content/heroes';
import { figureEl, portraitEl } from './art';
import { h } from './dom';
import { factionBadge } from './faction';
import { skillRow } from './hero-view';
import { sfx } from './sound';

export const modeName: Record<RunMode, string> = { expedition: 'Expedition', kurz: 'Kurzer Run' };
/** Wie viel stärker die Gegner zu zweit sind, als ein Satz. */
export function coopText(mode: RunMode): string {
  const foes = coopFoes[mode], span = (list: number[], unit: string) => { const a = Math.min(...list), b = Math.max(...list); return `${a === b ? a : `${a} bis ${b}`}${unit}`; };
  return `Zu zweit haben alle Gegner ${span(foes.map((x) => Math.round((x.hp - 1) * 100)), ' %')} mehr LP und machen je Angriff ${span(foes.map((x) => x.damage), '')} Schaden mehr.`;
}

export function draftScreen(game: CoopGame, o: { unlocked: number; onBack(): void }): { el: HTMLElement; draw(): void } {
  let shown = game.mine[0]!;
  const host = game.seat === 0;
  const line = h('div.lineup', { role: 'group', 'aria-label': 'Aufstellung, rechts steht ihr vorn' }), bench = h('div.bench', { role: 'group', 'aria-label': 'Alle Helden' }), info = h('div.hero-info', { 'aria-live': 'polite' }), trip = h('div.trip'), mate = h('span.mate-state', { role: 'status' });
  const done = h('button.cta', { type: 'button', onclick: () => { sfx.select(); game.toggleReady(); } });

  const draw = () => {
    const d = game.draft;
    if (!d) return;
    const focus = document.activeElement instanceof HTMLElement && el.contains(document.activeElement) ? document.activeElement.dataset.key : undefined;
    line.replaceChildren(...d.line.map(({ id, seat }, i) => {
      const own = seat === game.seat, x = heroById[id]!, place = i === 0 ? 'Vorn' : `Platz ${i + 1}`;
      return h('button.stand', { type: 'button', class: own ? 'on' : '', 'data-hero': id, 'data-key': `platz-${id}`, 'aria-label': `${place}: ${x.displayName}, führt ${own ? 'du' : 'dein Mitspieler'}${own && i ? '. Ganz nach vorn stellen' : ''}`,
        onclick: () => { shown = id; sfx.tap(); if (own) game.cast('front', id); draw(); } }, figureEl(id), h('span.stand-name', h('b', x.displayName), h('small', `${own ? 'Du' : 'Mitspieler'}${i ? '' : ' · Vorn'}`)));
    }).reverse());
    bench.replaceChildren(...everyone.map((id) => {
      const at = d.line.find((x) => x.id === id), own = at?.seat === game.seat, name = heroById[id]!.displayName;
      return h('button.face-tab', { type: 'button', class: [at ? 'in' : '', at && !own ? 'theirs' : '', id === shown ? 'on' : ''].join(' '), 'data-pick': id, 'data-key': `wahl-${id}`, 'aria-pressed': own, 'aria-label': !at ? `${name} nehmen` : own ? `${name}, führst du` : `${name}, führt dein Mitspieler`,
        onclick: () => { shown = id; if (at) sfx.tap(); else { sfx.select(); game.cast('take', id); } draw(); } }, portraitEl(id), h('span', name));
    }));
    const x = heroById[shown]!;
    info.replaceChildren(h('div.hero-head', h('h2', x.displayName), h('p.sub', `${x.role} · ${x.maxHp} LP`), factionBadge(shown, true)), h('p.sub.identity', heroIdentity[shown]!), ...x.skills.map((s) => skillRow(s)));
    const top = Math.min(o.unlocked, maxDifficulty[d.mode]), rule = difficultyRules(d.mode, d.difficulty).at(-1)!;
    trip.replaceChildren(...(host ? [
      h('div.diff.modes', { role: 'group', 'aria-label': 'Länge des Runs' }, ...(['expedition', 'kurz'] as const).map((m) => h('button', { type: 'button', class: m === d.mode ? 'on' : '', 'data-key': `weg-${m}`, 'data-mode': m, 'aria-pressed': m === d.mode, onclick: () => { sfx.tap(); if (m !== d.mode) game.aimFor(m, d.difficulty); } }, modeName[m], h('small', m === 'expedition' ? '39 Orte' : '23 Orte')))),
      top > 0 ? h('div.grades', { role: 'group', 'aria-label': 'Härtegrad' }, ...Array.from({ length: top + 1 }, (_, i) => h('button', { type: 'button', class: i === d.difficulty ? 'on' : '', 'data-key': `grad-${i}`, 'aria-label': `Härtegrad ${i}`, 'aria-pressed': i === d.difficulty, onclick: () => { sfx.tap(); if (i !== d.difficulty) game.aimFor(d.mode, i); } }, String(i)))) : null,
    ].filter((y) => y !== null) : [h('b', modeName[d.mode])]), h('p.tiny', `${d.difficulty > 0 ? `Härtegrad ${d.difficulty}: ${rule}. ` : ''}${coopText(d.mode)}`.replaceAll(' %', '\u00a0%')));
    const ready = game.ready(game.seat), theirs = game.ready(game.partner);
    mate.textContent = !game.connected ? 'Keine Verbindung' : game.stalled ? 'Verbindung stockt' : theirs ? 'Mitspieler ist fertig' : 'Mitspieler wählt noch';
    mate.classList.toggle('ready', theirs);
    done.textContent = ready ? 'Doch noch nicht' : theirs ? 'Aufbrechen' : 'Fertig';
    done.classList.toggle('quiet', ready);
    done.classList.toggle('main', !ready);
    if (focus) el.querySelector<HTMLElement>(`[data-key="${focus}"]`)?.focus({ preventScroll: true });
  };
  const el = h('section.screen.team-screen.draft-screen',
    h('div.head', h('h1', 'Wer bricht auf?'), h('p.sub', 'Jeder führt zwei Helden. Tippe einen freien an, dann ist er deiner. Deine eigenen stellst du in der Aufstellung mit einem Tipp nach vorn.')),
    h('div.content', h('div.stage-side', line, bench, trip), info),
    h('footer.foot', mate, h('div.actions', h('button.cta.quiet', { type: 'button', onclick: o.onBack }, 'Zum Titel'), done)));
  draw();
  return { el, draw };
}
