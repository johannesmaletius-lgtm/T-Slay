/** Teamwahl vor dem Aufbruch. Es stehen immer vier verschiedene Helden da: Wer dazukommt, nimmt einen Platz ein oder tauscht ihn. */
import { heroById, heroes, heroIdentity, startTeam } from '../content/heroes';
import * as R from '../core/run';
import { openHeroes, placeHero, winsMissing } from '../core/unlocks';
import { figureEl, portraitEl } from './art';
import { icon } from './art/icons';
import { h } from './dom';
import { factionBadge } from './faction';
import { skillRow } from './hero-view';
import { sfx } from './sound';

const missingText = (n: number) => (n === 1 ? 'Kommt mit eurem nächsten Sieg dazu.' : `Kommt nach ${n} weiteren Siegen dazu.`);

export function teamScreen(o: { wins: number; team: readonly string[] | undefined; trip: string; onGo(team: string[]): void; onBack(): void }): HTMLElement {
  const open = openHeroes(o.wins);
  let team = R.isTeam(o.team, open) ? [...o.team] : [...startTeam], slot = 0, shown = team[0]!;
  const line = h('div.lineup', { role: 'group', 'aria-label': 'Aufstellung, rechts steht ihr vorn' }), bench = h('div.bench', { role: 'group', 'aria-label': 'Alle Helden' }), info = h('div.hero-info', { 'aria-live': 'polite' });
  const reset = h('button.cta.text', { type: 'button', onclick: () => { team = [...startTeam]; slot = 0; shown = team[0]!; sfx.tap(); draw(); el.querySelector<HTMLElement>('.stand.on')!.focus(); } }, 'Startteam');

  const stand = (id: string, i: number) => h('button.stand', { type: 'button', class: i === slot ? 'on' : '', 'aria-pressed': i === slot, 'data-slot': i, 'data-hero': id, 'aria-label': `Platz ${i + 1}${i === 0 ? ', ganz vorn' : ''}: ${heroById[id]!.displayName}, ${heroById[id]!.role}, ${heroById[id]!.maxHp} Lebenspunkte`,
    onclick: () => { slot = i; shown = id; sfx.tap(); draw(`[data-slot="${i}"]`); } },
  figureEl(id), h('span.stand-name', h('b', heroById[id]!.displayName), h('small', i === 0 ? 'Vorn' : `Platz ${i + 1}`)));

  const face = (id: string) => {
    const n = winsMissing(id, o.wins), at = team.indexOf(id), name = heroById[id]!.displayName;
    return h('button.face-tab', { type: 'button', class: [n ? 'locked' : '', at >= 0 ? 'in' : '', id === shown ? 'on' : ''].join(' '), 'data-pick': id, 'aria-pressed': at >= 0, 'aria-label': n ? `${name}, noch gesperrt. ${missingText(n)}` : at >= 0 ? `${name}, steht auf Platz ${at + 1}` : `${name} auf Platz ${slot + 1} stellen`,
      onclick: () => { shown = id; if (n) sfx.tap(); else { team = placeHero(team, slot, id); sfx.select(); } draw(`[data-pick="${id}"]`); } },
    portraitEl(id), n ? h('i.lock', { html: icon('lock') }) : null, h('span', name));
  };

  const draw = (focus?: string) => {
    // Wie im Kampf: links hinten, rechts vorn.
    line.replaceChildren(...team.map(stand).reverse());
    bench.replaceChildren(...heroes.map((x) => face(x.id)));
    const x = heroById[shown]!, n = winsMissing(shown, o.wins);
    info.replaceChildren(h('div.hero-head', h('h2', x.displayName), h('p.sub', `${x.role} · ${x.maxHp} LP`), factionBadge(shown, true)),
      h('p.sub.identity', heroIdentity[shown]),
      ...(n ? [h('p.lock-line', h('i', { html: icon('lock') }), missingText(n))] : []),
      ...x.skills.map((s) => skillRow(s)));
    reset.hidden = team.join() === startTeam.join();
    if (focus) el.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
  };
  const el = h('section.screen.team-screen',
    h('div.head', h('h1', 'Wer bricht auf?'), h('p.sub', 'Platz antippen, dann einen Helden. Manche Gegner greifen immer den Vordersten an.')),
    h('div.content', h('div.stage-side', line, bench), info),
    h('footer.foot', h('span.tiny', o.trip), h('div.actions', reset, h('button.cta.quiet', { type: 'button', onclick: o.onBack }, 'Zurück'), h('button.cta.main', { type: 'button', onclick: () => o.onGo([...team]) }, 'Aufbrechen'))));
  draw();
  return el;
}
