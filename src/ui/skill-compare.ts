/** A Techniktausch is a different tool, not automatically a stronger one.
 * The preview reads the actual equipped slot (including improvement and engraving).
 * It never calls a Run action; only the separate confirm button can do that. */
import * as R from '../core/run';
import type { RunState } from '../core/run';
import type { SkillDef } from '../core/types';
import { resolveSkill } from '../core/battle';
import { altById } from '../content/alternatives';
import { heroById } from '../content/heroes';
import { modById, type ModDef } from '../content/mods';
import { icon } from './art/icons';
import { h } from './dom';
import { describeSkill, skillBrief, skillChanges, skillMeta } from './text';

export interface SwapComparison {
  old: SkillDef;
  next: SkillDef;
  hero: string;
  slot: number;
  back: boolean;
  improved: boolean;
  mastered: boolean;
  engraving?: ModDef;
}

export function swapComparison(r: RunState, id: string): SwapComparison | null {
  const a = altById[id], p = R.swapPreview(r, id);
  if (!a || !p) return null;
  return {
    old: resolveSkill(p.off, r.upgrades)!,
    next: resolveSkill(p.on, {})!,
    hero: a.hero, slot: heroById[a.hero]!.skills.findIndex((s) => s.id === a.replaces) + 1,
    back: p.back, improved: !!r.upgrades[p.off], mastered: R.isMastered(r, p.off), engraving: modById[r.mods?.[p.off] ?? ''],
  };
}

export const comparisonTarget = (s: SkillDef): string => ({
  'self': 'Der handelnde Held selbst',
  'living-enemy': 'Ein lebender Gegner',
  'living-ally': 'Ein lebender Held',
  'all-living-allies': 'Alle lebenden Helden',
  'enemy-with-direct-attack-intent': 'Gegner mit angekündigtem Angriff',
  'enemy-with-single-target-attack-intent': 'Gegner mit angekündigtem Einzelangriff',
})[s.target];

export function comparisonRows(old: SkillDef, next: SkillDef): { label: string; before: string; after: string }[] {
  const price = (s: SkillDef) => `${s.cost} Energie`;
  const pause = (s: SkillDef) => s.cooldown ? `${s.cooldown} ${s.cooldown === 1 ? 'Runde' : 'Runden'} Pause` : 'Keine Pause';
  const uses = (s: SkillDef) => s.maxUsesPerBattle === undefined ? 'Unbegrenzt' : `${s.maxUsesPerBattle}× je Kampf`;
  return [
    { label: 'Kosten', before: price(old), after: price(next) },
    { label: 'Pause', before: pause(old), after: pause(next) },
    { label: 'Limit', before: uses(old), after: uses(next) },
    { label: 'Zielwahl', before: comparisonTarget(old), after: comparisonTarget(next) },
  ];
}

const stateLabel = (x: SwapComparison) => [x.mastered ? 'Gemeistert' : x.improved ? 'Verbessert' : '', x.engraving ? `Gravur: ${x.engraving.name}` : ''].filter(Boolean).join(' · ');
export const swapLoss = (x: SwapComparison): string => [x.improved ? `Verbesserung${x.mastered ? ' samt Meisterung' : ''}` : '', x.engraving ? `Gravur ${x.engraving.name}` : ''].filter(Boolean).join(' und ');

export function swapHelp(x: SwapComparison): string {
  const rows = comparisonRows(x.old, x.next);
  const side = (s: SkillDef, which: 'before' | 'after') => [s.name, describeSkill(s), ...rows.map((row) => `${row.label}: ${row[which]}`)].join('. ');
  return [
    'Techniktausch (nicht automatisch stärker).',
    `Vorher · aktuell ausgerüstet: ${side(x.old, 'before')}.`,
    x.engraving ? `Aktuelle Gravur ${x.engraving.name}: ${x.engraving.text}` : '',
    `Nachher · ersetzt die alte Technik: ${side(x.next, 'after')}.`,
    skillChanges(x.old, x.next).map((c) => c.text).join(' · '),
    swapLoss(x) ? `Entfällt beim Tausch: ${swapLoss(x)}.` : '',
    'Erst die Bestätigung tauscht die Technik.',
  ].filter(Boolean).join('\n\n');
}

/** Short card for browsing. Full, explicit comparison is one click away. */
export function swapMini(x: SwapComparison): HTMLElement {
  const brief = (s: SkillDef) => h('span.swap-brief', ...skillBrief(s).map((b) => h('span', h('i', { html: icon(b.icon), 'aria-hidden': 'true' }), b.text)));
  return h('span.versus.swap-mini',
    h('span.vs.now', h('b', 'VORHER · Ausgerüstet'), h('strong', x.old.name), brief(x.old), h('small', skillMeta(x.old)), stateLabel(x) ? h('small', stateLabel(x)) : null),
    h('span.vs.next', h('b', 'NACHHER · Neue Technik'), h('strong', x.next.name), brief(x.next), h('small', skillMeta(x.next))));
}

/** Dialog is intentionally not an automatic two-tap action. It is in the top layer,
 * works during the tutorial too, traps focus natively and is removed with its screen. */
export function openSwapComparison(parent: HTMLElement, trigger: HTMLElement, x: SwapComparison, confirm: () => void, cost: string): void {
  if (!parent.isConnected || parent.querySelector('dialog.swap-dialog[open]')) return;
  const dialog = h('dialog.swap-dialog', { 'aria-labelledby': 'swap-heading' }) as HTMLDialogElement;
  const close = () => { dialog.close(); dialog.remove(); if (trigger.isConnected) trigger.focus({ preventScroll: true }); };
  const names = (s: SkillDef, label: string, cls: string, note?: string) =>
    h('div.swap-heading-card', { class: cls }, h('span.swap-kicker', label), h('span.swap-name', h('i', { html: icon(s.id), 'aria-hidden': 'true' }), h('b', s.name)), note ? h('small', note) : null);
  const changes = skillChanges(x.old, x.next);
  const loss = swapLoss(x);
  const opened = performance.now();
  let applied = false;
  const apply = (e: MouseEvent) => {
    // Opening the modal must never turn a pointer double-click into a destructive swap.
    if (applied || !dialog.open || e.detail > 1 || (e.detail && performance.now() - opened < 250)) return;
    applied = true;
    dialog.close(); dialog.remove();
    confirm();
  };
  const action = h('button.cta.swap-confirm', { type: 'button', onclick: apply }, cost);
  const back = h('button.cta.quiet.swap-cancel', { type: 'button', onclick: close, autofocus: true }, 'Abbrechen');
  dialog.append(
    h('header.swap-dialog-head', h('div', h('small', `${heroById[x.hero]!.displayName} · Platz ${x.slot}`), h('h2', { id: 'swap-heading' }, x.back ? 'Zurück zur Starttechnik?' : 'Technik tauschen?')), h('button.x', { type: 'button', 'aria-label': 'Vergleich schließen', html: icon('close'), onclick: close })),
    h('div.swap-dialog-body',
      h('p.swap-intro', 'Der Tausch ersetzt eine Technik. Die anderen zwei bleiben.'),
      h('div.swap-pair', names(x.old, 'VORHER · Ausgerüstet', 'before', stateLabel(x)), names(x.next, 'NACHHER · Neue Technik', 'after', 'Unverbessert · Ohne Gravur')),
      h('h3.swap-section-title', 'Wirkung'),
      h('div.swap-pair.swap-effects', h('div.before', describeSkill(x.old), x.engraving ? h('p.swap-engraving', h('b', `Gravur ${x.engraving.name}: `), x.engraving.text) : null), h('div.after', describeSkill(x.next))),
      h('dl.swap-table', ...comparisonRows(x.old, x.next).map((row) => h('div', h('dt', row.label), h('dd.before', row.before), h('dd.after', row.after)))),
      h('h3.swap-section-title', 'Was sich ändert'),
      changes.length ? h('div.swap-deltas', ...changes.map((c) => h('span', { class: c.good ? 'gain' : 'loss' }, c.text))) : h('p', 'Keine Änderung der Grundwerte.')),
    h('footer.swap-dialog-foot', loss ? h('p.swap-loss', h('b', 'Geht verloren: '), `${loss} der abgelegten Technik.`) : null, back, action));
  dialog.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) { const rect = dialog.getBoundingClientRect(); if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) close(); } });
  parent.append(dialog);
  dialog.showModal();
  back.focus({ preventScroll: true });
}
