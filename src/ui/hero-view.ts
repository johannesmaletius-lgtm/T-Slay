/** Helden zum Aussuchen und Nachlesen: Gesichterleiste und die drei Plätze eines Helden. */
import { alternatives } from '../content/alternatives';
import { heroById, heroIdentity, skillById } from '../content/heroes';
import { heroLore } from '../content/story';
import { masterName } from '../content/masteries';
import { modById } from '../content/mods';
import { upgrades } from '../content/upgrades';
import { resolveSkill } from '../core/battle';
import * as R from '../core/run';
import type { SkillDef } from '../core/types';
import { figureEl, portraitEl } from './art';
import { icon } from './art/icons';
import { h } from './dom';
import { factionBadge } from './faction';
import { describeSkill, skillMeta } from './text';

/** Alles, was auf einem Platz liegen kann, die Starttechnik zuerst. */
export const slotOptions = (baseId: string): string[] => [baseId, ...alternatives.filter((a) => a.replaces === baseId).map((a) => a.id)];

/** Gesichter in einer Reihe, eins ist gewählt. */
export const heroTabs = (ids: readonly string[], current: string, pick: (id: string) => void): HTMLElement =>
  h('div.faces', { role: 'tablist', 'aria-label': 'Helden' }, ...ids.map((id) => h('button.face-tab', { type: 'button', role: 'tab', class: id === current ? 'on' : '', 'aria-selected': id === current, 'data-hero': id, onclick: () => pick(id) }, portraitEl(id), h('span', heroById[id]!.displayName))));

export function skillRow(s: SkillDef, note: string | null = null, more: (string | null)[] = []): HTMLElement {
  return h('div.sk', h('span.glyph', { html: icon(s.id) }), h('div', h('b', s.name), note ? h('small.note', note) : null, h('span', describeSkill(s)), h('small', skillMeta(s)), ...more.filter(Boolean).map((x) => h('small', x))));
}

/** Handbuchseite eines Helden: je Platz die Starttechnik und alles, was sie ersetzen kann. */
export function heroPage(id: string, r: R.RunState | null): HTMLElement {
  const x = heroById[id]!, run = r?.team.includes(id) ? r : null;
  const detail = (skillId: string, equippedId?: string) => {
    const s = (run && resolveSkill(skillId, run.upgrades)) ?? skillById[skillId]!, on = run && R.equipped(run, skillId), mod = modById[run?.mods?.[skillId] ?? ''];
    const ups = run?.upgrades[skillId] ? [] : upgrades.filter((u) => u.skillId === skillId).map((u) => `${u.name.split(' · ').at(-1)}: ${u.text}`);
    const g = run?.upgrades[skillId], options = on && (g === 'a' || g === 'b') ? R.masterOptions(skillId, g) : [];
    const note = on ? 'VORHER · Ausgerüstet' : equippedId ? `Ersetzt: ${resolveSkill(equippedId, run!.upgrades)!.name}` : null;
    const row = skillRow(s, note, [...ups, options.length ? `Meisterung ab der zweiten Welt: ${options.map((m) => masterName[m]).join(' oder ')}` : null, mod ? `Gravur ${mod.name}: ${mod.text}` : null]);
    if (on) row.classList.add('on');
    return row;
  };
  return h('article.hero-page', { 'data-hero-page': id }, figureEl(id),
    h('div.hero-head', h('h2.huge', x.displayName), h('p.sub', `${x.role} · ${run?.maxHp[id] ?? x.maxHp} LP`), factionBadge(id, true), h('p.sub.identity', heroIdentity[id]), h('details.hero-background', h('summary', 'Herkunft und Geschichte'), h('p', heroLore[id] ?? ''))),
    h('div.slots', ...x.skills.map((base, i) => {
      const ids = slotOptions(base.id), equippedId = run ? ids.find((s) => R.equipped(run, s)) : undefined;
      // The actual equipped version is always the reference at the top, even after repeated swaps.
      const ordered = equippedId ? [equippedId, ...ids.filter((s) => s !== equippedId)] : ids;
      return h('section', h('h3', `Platz ${i + 1}`), ...ordered.map((s) => detail(s, equippedId)));
    })));
}
