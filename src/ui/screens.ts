/** Alle Bildschirme außer dem Kampf. Jeder baut aus dem Run-Zustand ein Element. */
import * as R from '../core/run';
import { coopText } from './draft-screen';
import { resolveSkill } from '../core/battle';
import type { RunState } from '../core/run';
import type { MasterId, SkillDef } from '../core/types';
import type { MapNode } from '../core/map';
import { heroById, heroes, ownerOf, unlockOrder } from '../content/heroes';
import { upgradeById } from '../content/upgrades';
import { relicById, relics } from '../content/relics';
import { enemies, enemyById } from '../content/enemies';
import { altById } from '../content/alternatives';
import { contractById, contracts, thanksFrom, type ContractDef } from '../content/contracts';
import { BAG_SIZE, itemById, items } from '../content/items';
import { findOrder, findWin, lastUnlock, type Find } from '../content/unlocks';
import { masterName } from '../content/masteries';
import { modById, mods } from '../content/mods';
import { questById } from '../content/quests';
import { factionBadge } from './faction';
import { bargain, guideEl, heroLarge, portraitScreen } from './guide';
import { heroPage, heroTabs, slotOptions } from './hero-view';
import { openHeroes } from '../core/unlocks';
import { welcomeLines } from '../content/newcomers';
import { factionId, factions } from '../content/factions';
import { eventById } from '../content/events';
import { bossTitle, worlds } from '../content/worlds';
import { assetUrl, figureEl, portraitEl } from './art';
import { icon } from './art/icons';
import { stationArtId, worldVisuals } from './art/world-visuals';
import { h } from './dom';
import { help, nodeHelp } from './context-help';
import { sfx } from './sound';
import { openSwapComparison, swapComparison, swapHelp, swapLoss, swapMini } from './skill-compare';
import { firstShelf, shelfOf, shelves, type ShelfId } from './shelves';
import { blessingPrice, bookEntry, describeSkill, glossary, moveText, moveValue, nodeText, outcomeText, pushText, skillChanges, skillMeta, statusText, tell } from './text';
import type { Meta, Volume } from './meta';
import { runRecap } from './run-recap';
import { defeatStory } from '../content/story';

export type Go = (next: RunState) => void;

// ---------- Bausteine ----------

const btn = (label: string, onclick: () => void, cls = '', disabled = false) => h('button.cta', { type: 'button', class: cls, onclick, disabled }, label);

export function relicRow(r: RunState, battle = false): HTMLElement {
  const row = h('div.relics', { class: battle ? 'battle-relics' : '' });
  for (const id of r.relics) row.append(h('button.relic', { type: 'button', ...help(relicById[id]!.name, relicById[id]!.text, true), title: `${relicById[id]!.name}: ${relicById[id]!.text}`, 'aria-label': `${relicById[id]!.name}: ${relicById[id]!.text}`, html: icon(id), onclick: (e: Event) => { sfx.tap(); e.currentTarget!.dispatchEvent(new CustomEvent('tslay:relics', { bubbles: true })); } }));
  if (battle && r.relics.length > 1) {
    const text = r.relics.map((id) => `${relicById[id]!.name}: ${relicById[id]!.text}`).join('\n\n');
    row.classList.add('summarized');
    row.append(h('button.relic-summary', { type: 'button', ...help('Fundstücke', text), 'aria-label': `${r.relics.length} Fundstücke anzeigen`, title: 'Fundstücke anzeigen', onclick: (e: Event) => { sfx.tap(); e.currentTarget!.dispatchEvent(new CustomEvent('tslay:relics', { bubbles: true })); } }, h('span', { html: icon('relic') }), h('b', String(r.relics.length))));
  }
  return row;
}

/** Was im Beutel steckt, nur zum Ansehen. */
function bagRow(r: RunState): HTMLElement | null {
  if (!r.items?.length) return null;
  return h('div.relics.bag', { role: 'group', 'aria-label': 'Beutel' }, ...r.items.map((id) => { const x = itemById[id]!; return h('span.relic', { ...help(x.name, x.text + ' Ein Gegenstand je Runde, ohne Energiekosten; danach verbraucht.', true), title: `${x.name}: ${x.text}`, role: 'button', tabindex: 0, 'aria-label': `${x.name}: ${x.text}`, html: icon(id) }); }));
}

export function teamStrip(r: RunState): HTMLElement {
  const el = h('div.team-strip');
  for (const id of [...r.team].reverse()) {
    const hp = r.hp[id]!, max = r.maxHp[id]!;
    const own = R.skillsOfHero(r, id), n = own.filter((s) => r.upgrades[s.id]).length, m = own.filter((s) => R.isMastered(r, s.id)).length;
    const state = `${n} von 3 Fähigkeiten verbessert${m ? `, ${m} gemeistert` : ''}`;
    el.append(h('div.mate', { ...help(heroById[id]!.displayName, `${heroById[id]!.role}. ${hp} von ${max} Lebenspunkten (LP). ${state}.

${R.skillsOfHero(r, id).map((s) => { const d = resolveSkill(s.id, r.upgrades)!; return d.name + ': ' + describeSkill(d) + ' ' + skillMeta(d); }).join('\n\n')}`, true), role: 'button', tabindex: 0, class: hp / max < 0.35 ? 'low' : '' }, portraitEl(id), h('div', h('b', heroById[id]!.displayName), h('span', `${hp}/${max} LP`, n ? h('i.up', { title: state, 'aria-label': state, role: 'img' }, m ? h('u', '◆'.repeat(m)) : null, '◆'.repeat(n - m)) : null), h('div.bar', h('i.fill', { style: `width:${(100 * hp) / max}%` })))));
  }
  return el;
}

function water(r: RunState): HTMLElement {
  return h('span.water', { html: `${icon('water')}<b>${r.water}</b>`, ...help('Wasser', `${r.water} Wasser im Vorrat. Wasser ist das Zahlungsmittel beim Markt und zum Neuauslegen von Belohnungen. Es ist nicht mit der Kampfenergie identisch.`, true), role: 'button', tabindex: 0, title: 'Wasser', 'aria-label': `${r.water} Wasser` });
}

function shell(cls: string, r: RunState, title: string, sub: string, body: (Node | null)[], foot: (Node | null)[] = []): HTMLElement {
  return h('section.screen', { class: cls },
    h('div.head', h('h1', title), sub ? h('p.sub', sub) : null),
    h('div.content', ...body),
    h('footer.foot', h('div.stock', water(r), bagRow(r), relicRow(r)), h('div.actions', ...foot)));
}

const GONE = 'Fähigkeit ist nicht mehr dabei', HAVE = 'Schon ausgerüstet';
const comparisonHelp = (now: SkillDef, next: SkillDef) => [
  'Jetzt: ' + now.name + '. ' + describeSkill(now) + ' ' + skillMeta(now) + '.',
  'Danach: ' + next.name + '. ' + describeSkill(next) + ' ' + skillMeta(next) + '.',
  skillChanges(now, next).map(c => c.text).join(' · '),
].join('\n\n');

const side = (cls: string, label: string, text: string, meta: string) => h('span.vs', { class: cls }, h('b', label), h('span', text), meta ? h('small', meta) : null);

/** Jetzt und Danach, beide vollständig. Nachteile tragen Minus oder „Entfällt“, nie nur eine andere Farbe. */
const versus = (now: SkillDef, next: SkillDef): HTMLElement => h('span.versus',
  side('now', `Jetzt: ${now.name}`, describeSkill(now), skillMeta(now)),
  side('next', `Danach: ${next.name}`, describeSkill(next), skillMeta(next)),
  h('span.changes', ...skillChanges(now, next).map((c) => h('i', { class: c.good ? 'gain' : 'loss' }, c.text))));

/** Eine Verbesserung, verglichen mit der Fähigkeit, wie sie gerade ist. Verkauftes zeigt weiter den Stand vor dem Kauf. */
function upgradeCard(r: RunState, id: string, onclick: () => void, extra?: Node, off = false, sold = false): HTMLElement {
  const { skillId, variant, name } = upgradeById[id]!, mod = sold ? undefined : modById[r.mods?.[skillId] ?? ''];
  const why = sold || R.canUpgrade(r, id) ? null : R.equipped(r, skillId) ? 'Schon verbessert' : GONE;
  return h('button.card', { type: 'button', onclick, disabled: off || !!why, 'data-boon': id, ...help(name, why ?? comparisonHelp(resolveSkill(skillId, sold ? {} : r.upgrades)!, resolveSkill(skillId, { [skillId]: variant })!) + (mod ? '\n\nGravur ' + mod.name + ' bleibt.' : '')) },
    ownerTag(ownerOf[skillId]!), h('span.glyph', { html: icon(skillId) }), h('span.name', name), why ? h('span.lost', why) : null,
    why ? null : versus(resolveSkill(skillId, sold ? {} : r.upgrades)!, resolveSkill(skillId, { [skillId]: variant })!),
    mod && !why ? h('span.was', `Gravur ${mod.name} bleibt`) : null, extra ?? null);
}

/** Bei einer Meisterung kommt nur dazu. Der Unterschied steht zuerst, die ganze Technik darunter. */
const gainOnly = (now: SkillDef, next: SkillDef): HTMLElement => h('span.versus.brief',
  h('span.changes', ...skillChanges(now, next).map((c) => h('i.gain', c.text))),
  h('span.vs', describeSkill(next), h('small', skillMeta(next))));

/** Eine Meisterung, verglichen mit der verbesserten Fassung. */
function masterCard(r: RunState, b: { id: string; master: MasterId }, onclick: () => void, extra?: Node, off = false, sold = false): HTMLElement {
  const g = r.upgrades[b.id], why = sold ? null : R.isMastered(r, b.id) ? 'Schon gemeistert' : !R.canMaster(r, b.id, b.master) ? GONE : null;
  // Nach dem Kauf steht die Meisterung schon im Stand, verglichen wird weiter mit der Fassung davor.
  const variant = (g?.[0] ?? 'a') as 'a' | 'b', name = masterName[b.master], now = resolveSkill(b.id, { [b.id]: variant })!, next = resolveSkill(b.id, { [b.id]: `${variant}+${b.master}` })!, mod = modById[r.mods?.[b.id] ?? ''];
  return h('button.card.master', { type: 'button', onclick, disabled: off || !!why, 'data-master': `${b.id}+${b.master}`, 'data-name': `${name}, ${now.name}`, ...help(`${name}: ${now.name}`, why ?? `Meisterung, die zweite Stufe. Jede Technik lässt sich nur einmal meistern.\n\n${comparisonHelp(now, next)}${mod ? `\n\nGravur ${mod.name} bleibt.` : ''}`) },
    ownerTag(ownerOf[b.id]!), h('span.glyph', { html: icon(b.id) }), h('span.name', name), h('span.was', `Meisterung · ${now.name}`), why ? h('span.lost', why) : gainOnly(now, next),
    mod && !why ? h('span.was', `Gravur ${mod.name} bleibt`) : null, extra ?? null);
}

const ownerTag = (heroId: string) => h('span.owner', portraitEl(heroId), h('span', heroById[heroId]!.displayName));

/** Browse before swapping. Clicking a card opens a dedicated comparison; no action yet. */
function skillCard(r: RunState, id: string, onclick: () => void, extra?: Node, disabled = false, sold = false): HTMLElement {
  const a = altById[id]!, x = swapComparison(r, id);
  // A sold card cannot reconstruct the old slot from today's state. Never show a fictitious comparison.
  const why = sold ? 'Schon gekauft' : !x ? GONE : x.back && r.screen !== 'learn' ? HAVE : '';
  if (why || !x) return h('button.card', { type: 'button', disabled: true, 'data-skill-card': id, ...help(a.name, why) }, ownerTag(a.hero), h('span.glyph', { html: icon(id) }), h('span.name', a.name), h('span.lost', why), extra ?? null);
  const loss = swapLoss(x);
  const price = extra instanceof HTMLElement ? extra.querySelector('b')?.textContent : null;
  const action = r.screen === 'shop' && price ? `Tauschen · ${price} Wasser` : r.screen === 'learn' ? 'Tauschen · 1 Lageraktion' : 'Tausch bestätigen';
  const card = h('button.card.swap-card', { type: 'button', disabled, 'data-skill-card': x.next.id, ...help(x.next.name, swapHelp(x)), onclick: () => {
    const screen = card.closest<HTMLElement>('.screen');
    if (screen) { sfx.tap(); openSwapComparison(screen, card, x, onclick, action); }
  } },
    ownerTag(a.hero), h('span.glyph', { html: icon(x.next.id) }), h('span.name', x.next.name),
    h('span.was', `${x.back ? 'Tausch zurück' : 'Neue Technik im Tausch'} · Platz ${x.slot}`),
    swapMini(x), loss ? h('span.lost', `Entfällt: ${loss}`) : null, h('span.swap-open', 'Vergleich ansehen ›'), extra ?? null);
  return card;
}

function itemCard(id: string, onclick: () => void, extra?: Node, disabled = false, was?: string): HTMLElement {
  const x = itemById[id]!;
  return h('button.card.rel', { type: 'button', onclick, disabled, 'data-item-card': id, ...help(x.name, x.text + ' Ein Gegenstand je Runde, ohne Energiekosten; danach verbraucht.') }, h('span.owner', h('span', 'Beutel')), h('span.glyph', { html: icon(id) }), h('span.name', x.name), was ? h('span.was', was) : null, h('span.text', x.text), extra ?? null);
}

function waterCard(amount: number, onclick: () => void): HTMLElement {
  return h('button.card.rel', { type: 'button', onclick, 'data-boon': 'water', ...help('Wasser', `+${amount} Wasser als Vorrat. Auf dem Markt und zum Neuauslegen von Belohnungen ausgeben.`) }, h('span.owner', h('span', 'Vorrat')), h('span.glyph', { html: icon('water') }), h('span.name', 'Wasser'), h('span.text', `+${amount} Wasser für den nächsten Markt.`));
}

function modCard(r: RunState, m: R.Engraving, onclick: () => void): HTMLElement {
  const x = modById[m.mod]!, gone = !R.canEngrave(r, m), why = r.mods?.[m.skillId] ? 'Schon graviert' : GONE, now = resolveSkill(m.skillId, r.upgrades)!;
  return h('button.card', { type: 'button', onclick, disabled: gone, 'data-mod': m.skillId, ...help(x.name, gone ? why : `Gravur für ${now.name}. ${x.text} Bleibt bis zum Techniktausch oder Run-Ende.`) }, ownerTag(ownerOf[m.skillId]!), h('span.glyph', { html: `${icon(m.skillId)}<i class="engraved">${icon(`mod_${m.mod}`)}</i>` }), h('span.name', x.name), gone ? h('span.lost', why) : null,
    h('span.versus', side('now', `Jetzt: ${now.name}`, describeSkill(now), skillMeta(now)), side('next', 'Dazu', x.text, '')));
}

function relicCard(id: string, onclick: () => void, extra?: Node, disabled = false): HTMLElement {
  const x = relicById[id]!;
  return h('button.card.rel', { type: 'button', onclick, disabled, 'data-relic': id, ...help(x.name, x.text) }, h('span.owner', h('span', 'Fundstück')), h('span.glyph', { html: icon(id) }), h('span.name', x.name), h('span.text', x.text), extra ?? null);
}

// ---------- Titel ----------

export function titleScreen(o: { meta: Meta; saved: RunState | null; broken: boolean; onContinue(): void; onNew(difficulty: number, mode: R.RunMode): void; onLearn(): void; onCoop(): void; onBook(): void; onSettings(): void }): HTMLElement {
  // `wish` bleibt beim Wechsel der Länge erhalten, auch wenn der kurze Run nur bis 5 geht.
  let wish = o.meta.unlocked;
  let mode: R.RunMode = 'expedition';
  const top = () => Math.min(o.meta.unlocked, R.maxDifficulty[mode]), diff = () => Math.min(wish, top());
  const label = h('span.diff-text'), grades = h('div.grades', { role: 'group', 'aria-label': 'Härtegrad' });
  const show = () => {
    grades.replaceChildren(...Array.from({ length: top() + 1 }, (_, i) => h('button', { type: 'button', class: i === diff() ? 'on' : '', 'aria-label': `Härtegrad ${i}`, 'aria-pressed': i === diff(), onclick: () => { wish = i; show(); grades.querySelectorAll('button')[i]!.focus(); sfx.tap(); } }, String(i))));
    // Die neue Regel dieses Grades zuerst, was von den unteren weiter gilt, klein darunter.
    const rules = R.difficultyRules(mode, diff()).map((x) => `${x}.`.replaceAll(' %', '\u00a0%').replaceAll(' LP', '\u00a0LP')), rest = rules.slice(0, -1);
    label.replaceChildren(h('b', `Härtegrad ${diff()}. ${rules.at(-1)!}`), ...(rest.length ? [h('small', `Dazu: ${rest.join(' ')}`)] : []));
  };
  show();
  const pickDiff = o.meta.unlocked > 0 ? h('div.diff', grades, label) : null;
  const modes: [R.RunMode, string, string][] = [['expedition', 'Expedition', '39 Orte'], ['kurz', 'Kurz', '23 Orte']];
  const modeText: Record<R.RunMode, string> = { expedition: 'Auf der langen Reise wachsen die Herausforderungen mit jeder Welt. Ihr habt mehr Gelegenheiten, eure Gruppe zu entwickeln.', kurz: 'Für eine kürzere Reise durch dieselben drei Welten. Ihr besucht weniger Orte und begegnet leichteren Gegnern.' };
  const modeLabel = h('span.diff-text', modeText[mode]);
  const pickMode = h('div.diff.modes', { role: 'group', 'aria-label': 'Länge des Runs' }, ...modes.map(([id, name, text]) => h('button', { type: 'button', class: id === mode ? 'on' : '', 'data-mode': id, 'aria-pressed': id === mode, onclick: () => {
    mode = id;
    pickMode.querySelectorAll('button').forEach((b) => { const on = b.dataset.mode === id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    modeLabel.textContent = modeText[id];
    show();
    sfx.tap();
  } }, name, h('small', text))), modeLabel);
  return h('section.title-screen',
    h('h1.logo', { 'aria-label': 'T-Slay' }, 'T‑Slay'),
    h('p.lead', 'Führt vier Helden durch drei Welten und bringt das Wasser zu den Menschen zurück.'),
    h('nav',
      o.saved ? btn(`Weiterspielen: ${worlds[o.saved.act]!.name}`, o.onContinue, 'main') : null,
      btn(o.saved ? 'Neuer Run' : 'Aufbrechen', () => o.onNew(diff(), mode), o.saved ? 'quiet' : 'main'),
      btn('Einführung', o.onLearn, 'quiet'), btn('Zu zweit', o.onCoop, 'quiet'), btn('Handbuch', o.onBook, 'text'), btn('Einstellungen', o.onSettings, 'text')),
    o.broken ? h('p.tiny', 'Der letzte Spielstand passt nicht mehr zu dieser Version. Bitte beginne einen neuen Run.') : null,
    pickMode,
    pickDiff,
    o.meta.runs > 0 ? h('p.tiny', `${o.meta.runs} ${o.meta.runs === 1 ? 'Run' : 'Runs'}, ${o.meta.wins} ${o.meta.wins === 1 ? 'Sieg' : 'Siege'}, ${openHeroes(o.meta.wins).length} von ${heroes.length} Helden`) : null);
}

/** Bild hinter dem Text. Fehlt es, bleibt der gezeichnete Hintergrund sichtbar. */
function artEl(id: string): HTMLElement | null {
  const src = assetUrl(id);
  return src ? h('img.art', { src, alt: '', onerror: (e: Event) => (e.currentTarget as Element).remove() }) : null;
}

function withArt(id: string, el: HTMLElement): HTMLElement {
  const art = artEl(id);
  if (art) { el.prepend(art); el.classList.add('has-art'); }
  return el;
}

// ---------- Weltentitel ----------

export function interludeScreen(r: RunState, first: boolean, done: () => void): HTMLElement {
  const w = worlds[r.act]!, before = first ? null : worlds[r.act - 1];
  return h('section.interlude', artEl(`biome/${w.id}/map-header`),
    h('p.tiny', `Welt ${r.act + 1} von ${worlds.length}. ${worldVisuals[w.id].terrain}`),
    h('h1.huge', w.name), h('p.sub', w.subtitle),
    h('div.story', { tabindex: 0, 'aria-label': 'Geschichte der Welt' }, before ? h('p', tell(before.outro, r.team)) : null, ...tell(w.intro, r.team).split('\n\n').map((paragraph) => h('p', paragraph))),
    h('div.world-story-meta', w.rule ? h('p.rule', w.rule) : null, h('p.boss-line', h('b', `Am Ende wartet: ${bossTitle(R.bossOf(r))}.`))),
    btn('Weiter', done, 'main'));
}

// ---------- Karte ----------

export function mapScreen(r: RunState, go: Go): HTMLElement {
  const w = worlds[r.act]!, open = R.availableNodes(r);
  const portrait = isPortrait(), trip = R.progress(r);
  const plot = h('div.plot', { style: `--steps:${r.map.layers + 1}`, 'data-portrait': String(portrait), 'data-at': (r.map.nodes.find((n) => n.id === r.pos)?.layer ?? 0) / (r.map.layers + 1) });
  const pos = (n: MapNode) => {
    const main = (n.layer + 0.5) / (r.map.layers + 1), wob = !Number.isInteger(n.col) ? 0 : ((n.layer * 37 + n.col * 61) % 11 - 5) / 190;
    const cross = (n.col + 0.5) / r.map.cols + wob;
    return portrait ? { x: 100 * cross, y: 100 * (1 - main) } : { x: 100 * main, y: 100 * cross };
  };
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  const path = r.path ?? [];
  for (const n of r.map.nodes) for (const to of n.next) {
    const m = r.map.nodes.find((x) => x.id === to)!, a = pos(n), b = pos(m);
    const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    for (const [k, v] of Object.entries({ x1: a.x, y1: a.y, x2: b.x, y2: b.y })) l.setAttribute(k, String(v));
    const walked = path.includes(n.id) && path[path.indexOf(n.id) + 1] === to;
    l.setAttribute('class', walked ? 'walked' : n.id === r.pos ? 'open' : '');
    svg.append(l);
  }
  plot.append(svg);
  for (const n of r.map.nodes) {
    const p = pos(n), can = open.includes(n.id);
    const boss = n.type === 'boss' ? bossTitle(R.bossOf(r)) : null;
    const locality = n.type === 'rest' || n.type === 'shop' ? worldVisuals[w.id][n.type].title : boss;
    plot.append(h('button.node', { type: 'button', class: [`t-${n.type}`, can ? 'open' : '', path.includes(n.id) ? 'done' : '', n.id === r.pos ? 'here' : ''].join(' '), style: `left:${p.x}%;top:${p.y}%`, disabled: !can, 'data-node': n.id, ...help(nodeText[n.type], [locality, nodeHelp[n.type], can ? 'Diesen Ort kannst du als Nächstes besuchen.' : 'Dieser Ort ist derzeit nicht erreichbar.'].filter(Boolean).join('\n\n')), title: locality ?? nodeText[n.type], 'aria-label': `${nodeText[n.type]}${locality ? ': ' + locality : ''}${can ? '' : ', nicht erreichbar'}`, onclick: () => { sfx.select(); sfx.step(w.id); go(R.enterNode(r, n.id)); } }, h('span', { html: icon(`node_${n.type}`) }), h('small', boss ?? nodeText[n.type])));
  }
  return h('section.screen.map', { class: trip ? 'long' : '' }, h('div.head', h('h1', w.name), h('p.sub', w.rule ?? w.subtitle), aims(r), trip && trek(trip)), h('div.content', plot), h('footer.foot', h('div.stock', water(r), bagRow(r), relicRow(r)), teamStrip(r)));
}

export const isPortrait = (): boolean => matchMedia('(orientation: portrait)').matches;

/** Rollt eine lange Karte dorthin, wo die Gruppe steht. Der größere Teil des Bildes zeigt den Weg voraus. */
export function centerMap(el: HTMLElement): void {
  const box = el.matches('.map.long') ? el.querySelector<HTMLElement>('.content') : null, plot = box?.querySelector<HTMLElement>('.plot');
  if (!box || !plot) return;
  const at = Number(plot.dataset.at);
  if (plot.dataset.portrait === 'true') box.scrollTop = (1 - at) * plot.offsetHeight - 0.8 * box.clientHeight;
  else box.scrollLeft = at * plot.offsetWidth - 0.2 * box.clientWidth;
}

/** Drei Abschnitte als Linie, gefüllt bis zum letzten besuchten Ort. */
function trek(p: R.Progress): HTMLElement {
  const where = p.done ? `Ort ${p.done} von ${p.total}` : `${p.total} Orte`;
  return h('div.trek', { role: 'img', 'aria-label': `${p.sections[p.section]!.name}, ${where}` }, ...p.sections.map((s, i) => {
    const size = s.to - s.from, full = Math.max(0, Math.min(1, (p.done - s.from) / size));
    return h('span', { class: i === p.section ? 'on' : '', style: `flex:${size}` }, h('i', h('i', { style: `width:${100 * full}%` })), h('b', s.name));
  }), h('small', where));
}

/** Eine Zeile: wer am Ende wartet, laufende Nebenaufgabe und Segnung. */
function aims(r: RunState): HTMLElement {
  const q = questById[r.quest?.id ?? ''], c = contractById[r.contract ?? ''];
  return h('p.aims',
    h('span.aim', { ...help(bossTitle(R.bossOf(r)), nodeHelp.boss, true), role: 'button', tabindex: 0 }, h('i', { html: icon('node_boss'), 'aria-hidden': true }), h('span', h('b', bossTitle(R.bossOf(r))))),
    R.isMaster(r, 8) ? h('span.aim', h('i', { html: icon('node_battle'), 'aria-hidden': true }), h('span', h('b', 'Festung. '), 'Schwerere Gruppen.')) : null,
    q ? h('span.aim', { class: r.quest!.done ? 'done' : '', ...help('Nebenaufgabe', `${q.text}. ${r.quest!.n}/${q.goal}. Optional: Bei Erfüllung kannst du eine ausgerüstete Fähigkeit gravieren.`, true), role: 'button', tabindex: 0, title: 'Nebenaufgabe, optional. Erfüllt sie, um eine ausgerüstete Fähigkeit zu gravieren.' }, h('i', { html: icon('quest'), 'aria-hidden': true }), h('span', `${q.text}. `, h('b', r.quest!.done ? 'Erledigt' : `${r.quest!.n}/${q.goal}`))) : null,
    c ? h('span.aim', { ...blessingHelp(c, r, true), role: 'button', tabindex: 0, title: `${c.gain} ${blessingPrice(c, r)}` }, guideEl(c.guide, 'guide-face'), h('span', h('b', `${c.name}. `), `${c.gain} ${blessingPrice(c, r)}`)) : null);
}

// ---------- Segnung ----------

const blessingHelp = (c: ContractDef, r: RunState, direct = false) => help(`${c.name}, ${c.title}`, `${c.line}\n\n${c.gain}\n\nPreis: ${blessingPrice(c, r)}\n\nDie Segnung ist freiwillig und gilt eine Welt lang.`, direct);

/** Zwei Hüter bieten ihre Segnung an. Die Figur trägt die Karte, darunter stehen Vorteil und Preis. */
export function contractScreen(r: RunState, go: Go): HTMLElement {
  const deal = (c: ContractDef) => h('button.deal', { type: 'button', 'data-contract': c.id, ...blessingHelp(c, r), onclick: () => { sfx.select(); go(R.chooseContract(r, c.id)); } },
    guideEl(c.guide, 'deal-figure'),
    h('span.deal-words', h('small', c.title), h('b.deal-name', c.name), h('span.deal-line', `„${c.line}“`), bargain(c, blessingPrice(c, r))));
  return shell('contract', r, 'Wer geht mit euch?', `Eine Segnung gilt für ganz ${worlds[r.act]!.name}. Sie ist freiwillig und hat ihren Preis.`, [
    h('div.deals', ...(r.offers ?? []).map((id) => deal(contractById[id]!)))], [btn('Ohne Segnung weiter', () => { sfx.tap(); go(R.chooseContract(r, null)); }, 'quiet')]);
}

/** Nach dem Weltboss: Dank und Abschied. Ändert nichts am Run, auch nicht beim Neuladen. */
export function thanksScreen(act: number, contract: string | null | undefined, done: () => void): HTMLElement {
  const w = worlds[act]!, { guardian, text } = thanksFrom(w, contract);
  const el = portraitScreen(guideEl(guardian.guide, 'figure-large'), guardian.name, `${w.name} ist frei · ${guardian.title}`, `„${text}“`, [btn('Weiter', done, 'main')]);
  el.classList.add('thanks');
  return el;
}

// ---------- Beute ----------

function boonTitle(w: R.Reward): string {
  const lies = (...kinds: R.Boon['kind'][]) => w.boons.some((b) => kinds.includes(b.kind));
  if (w.practiceSwap) return 'Neue Technik? (freiwillig)';
  if (lies('item', 'water')) return w.extra ? 'Nehmt zwei davon mit' : 'Nehmt eins davon mit';
  if (lies('skill', 'master')) {
    const ways = [lies('upgrade') && 'verbessern', lies('master') && 'meistern', lies('skill') && 'tauschen'].filter(Boolean) as string[];
    return `${w.extra ? 'Zwei Techniken' : 'Eine Technik'}: ${ways.length > 1 ? `${ways.slice(0, -1).join(', ')} oder ` : ''}${ways.at(-1)}`;
  }
  return w.extra ? 'Zwei Verbesserungen für den Rest des Runs' : 'Eine Verbesserung für den Rest des Runs';
}

export function rewardScreen(r: RunState, go: Go): HTMLElement {
  const w = r.reward!;
  const body: HTMLElement[] = [];
  const relicOpen = w.relics.length > 0 && !w.relicTaken, boonOpen = w.boons.length > 0 && !w.boonTaken;
  const step = relicOpen ? 'relic' : w.item ? 'item' : w.mods ? 'mods' : boonOpen ? 'boons' : 'done';
  const full = R.bagFull(r);
  if (step === 'relic') body.push(h('div.group', h('h2', w.relics.length > 1 ? 'Nehmt ein Fundstück mit' : 'Ihr findet etwas'), h('div.cards', ...w.relics.map((id, i) => relicCard(id, () => { sfx.gain(); go(R.takeRelic(r, i)); })))));
  else if (step === 'item') body.push(h('div.group', h('h2', full ? `Der Beutel ist voll. Gegen ${itemById[w.item!]!.name} tauschen?` : 'Für den Beutel'), h('div.cards', ...(full
    ? r.items!.map((id, i) => itemCard(id, () => { sfx.gain(); go(R.takeItem(r, i)); }, undefined, false, `gebt ihr für ${itemById[w.item!]!.name}`))
    : [itemCard(w.item!, () => { sfx.gain(); go(R.takeItem(r)); })]))));
  else if (step === 'mods') body.push(h('div.group', h('h2', 'Nebenaufgabe erledigt: eine Gravur'), h('p.sub', 'Eine Gravur verstärkt genau eine Fähigkeit bis zum Tausch oder Run-Ende.'), h('div.cards', ...w.mods!.map((m, i) => modCard(r, m, () => { sfx.gain(); go(R.takeMod(r, i)); })))));
  else if (step === 'boons') body.push(h('div.group', h('h2', boonTitle(w)), h('div.cards', ...w.boons.map((b, i) => {
    const take = () => { sfx.gain(); go(R.takeBoon(r, i)); };
    return b.kind === 'upgrade' ? upgradeCard(r, b.id, take) : b.kind === 'master' ? masterCard(r, b, take) : b.kind === 'skill' ? skillCard(r, b.id, take) : b.kind === 'item' ? itemCard(b.id, take, undefined, full, full ? 'Der Beutel ist voll' : undefined) : b.kind === 'mod' ? modCard(r, b, take) : b.kind === 'water' ? waterCard(b.amount, take) : h('button.card', { type: 'button', onclick: take }, h('span.owner', portraitEl(b.heroId), h('span', heroById[b.heroId]!.displayName)), h('span.glyph', { html: icon('heart') }), h('span.name', 'Zäher werden'), h('span.text', `Höchste LP ${r.maxHp[b.heroId]} → ${r.maxHp[b.heroId]! + b.amount}. Die aktuellen LP steigen mit.`));
  }))));
  if (step === 'done' && (w.practiceSwap || !w.boons.length) && !w.camp && !w.boss && r.wins && R.upgradeNext(r)) body.push(h('p.story', 'Nach dem nächsten Kampf gibt es wieder eine Verbesserung.'));
  const skipWater = R.skipBoonWater(w);
  const label = { relic: 'Liegen lassen', item: 'Liegen lassen', mods: 'Ohne Gravur weiter', boons: w.practiceSwap ? 'Beibehalten' : skipWater ? `Ablehnen, +${skipWater} Wasser` : 'Ohne zweite Verbesserung weiter', done: 'Weiter' }[step];
  const more = boonOpen || !!w.item || !!w.mods;
  const leave = () => go(step === 'relic' && more ? { ...r, reward: { ...w, relicTaken: true } } : step === 'item' && (boonOpen || w.mods) ? R.skipItem(r) : step === 'mods' && boonOpen ? R.takeMod(r) : R.leaveReward(r));
  const cost = R.rerollCost(r), canRoll = step === 'boons' && R.canReroll(w);
  return shell('reward', r, R.rewardTitle(r), w.water ? `+${w.water} Wasser` : '', body, [
    ...(canRoll ? [btn(`Neu auslegen, −${cost} Wasser`, () => { sfx.select(); go(R.reroll(r)); }, 'quiet', r.water < cost)] : []),
    btn(label, leave, step === 'done' ? 'main' : 'quiet')]);
}

// ---------- Umlernen ----------

/** Aufgeschlagener Held und Platz, gilt nur für den Besuch an diesem einen Lager. */
let lesson: { at: string; hero: string; slot: number } | null = null;

export function learnScreen(r: RunState, go: Go): HTMLElement {
  const at = `${r.seed}/${r.act}/${r.pos}`;
  if (lesson?.at !== at) lesson = { at, hero: r.team[0]!, slot: 0 };
  const here = lesson, body = h('div.lesson');
  // Erst der Held, dann der Platz, dann höchstens drei Karten: 28 auf einmal vergleicht niemand.
  const draw = (focus?: string) => {
    const now = heroById[here.hero]!.skills.map((base) => slotOptions(base.id).find((id) => R.equipped(r, id))!), on = now[here.slot]!, base = heroById[here.hero]!.skills[here.slot]!.id;
    // Die Starttechnik hat keine eigene Karte: Zurück führt der Tausch über die gelernte.
    const rest = slotOptions(base).filter((id) => id !== base && id !== on), cards = on === base ? rest : [on, ...rest];
    body.replaceChildren(
      h('div.choice-row', heroTabs([...r.team].reverse(), here.hero, (id) => { here.hero = id; sfx.tap(); draw('.face-tab.on'); }),
        h('div.slot-tabs', { role: 'tablist', 'aria-label': 'Platz' }, ...now.map((id, i) => h('button', { type: 'button', role: 'tab', class: i === here.slot ? 'on' : '', 'aria-selected': i === here.slot, 'data-slot': i, onclick: () => { here.slot = i; sfx.tap(); draw('.slot-tabs .on'); } }, h('span.glyph', { html: icon(id) }), h('span', h('small', `Platz ${i + 1}`), resolveSkill(id, r.upgrades)!.name))))),
      h('div.cards', ...cards.map((id) => skillCard(r, id, () => { sfx.gain(); go(R.relearn(r, id)); }))));
    if (focus) body.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
  };
  draw();
  return shell('learn', r, 'Umlernen', 'Je Platz bleibt eine Technik. Tauschen geht an jedem Lager auch zurück.', [body], [btn('Zurück', () => go(R.cancelLearn(r)), 'quiet')]);
}

// ---------- Lager ----------

export function restScreen(r: RunState, go: Go): HTMLElement {
  const world = R.world(r), place = worldVisuals[world.id].rest;
  const p = R.restPercent(r), used = r.restUsed;
  const heals = r.team.map((id) => [id, Math.min(r.maxHp[id]! - r.hp[id]!, Math.ceil(r.maxHp[id]! * p))] as const).filter(([, n]) => n > 0).map(([id, n]) => `${heroById[id]!.displayName} +${n}`).join(', ') || 'Alle sind bei vollen LP';
  const actionsLeft = r.relics.includes('kursbuch') ? 2 - used.length : 1 - used.length;
  const screen = withArt(stationArtId('rest', world.id), shell('rest', r, place.title, place.subtitle, [
    h('div.station-panel',
      h('div.station-heading', h('h2', 'Zeit für die Gruppe'), h('span.station-count', `${Math.max(0, actionsLeft)} ${actionsLeft === 1 ? 'Aktion' : 'Aktionen'} frei`)),
      h('div.cards.station-rest',
        h('button.card.wide', { type: 'button', disabled: used.includes('heal'), ...help('Ruhen', `Alle heilen ${Math.round(p * 100)} % ihrer LP. ${heals}. Verbraucht eine Lageraktion.`), onclick: () => { sfx.heal(); go(R.restHeal(r)); } }, h('span.glyph', { html: icon('heart') }), h('span.name', 'Ruhen'), h('span.text', `Alle heilen ${Math.round(p * 100)} % ihrer LP.`), h('span.meta', heals)),
        h('button.card.wide', { type: 'button', disabled: used.includes('train'), ...help('Üben', 'Wählt eine von drei Verbesserungen. Die Karte zeigt die aktuelle und die neue Wirkung und Kosten an. Verbraucht eine Lageraktion.'), onclick: () => { sfx.select(); go(R.restTrain(r)); } }, h('span.glyph', { html: icon('strength') }), h('span.name', 'Üben'), h('span.text', 'Wählt eine von drei Verbesserungen.')),
        h('button.card.wide', { type: 'button', disabled: used.includes('learn'), ...help('Umlernen', 'Tauscht eine Technik gegen eine andere, kann auch bestehende Verbesserungen und Gravuren verwerfen. Verbraucht eine Lageraktion.'), onclick: () => { sfx.select(); go(R.restRelearn(r)); } }, h('span.glyph', { html: icon('rest_swap') }), h('span.name', 'Umlernen'), h('span.text', 'Tauscht eine Fähigkeit gegen eine andere.'))),
      teamStrip(r))], [btn('Weiterziehen', () => go(R.leaveRest(r)), 'quiet')]));
  screen.dataset.world = world.id;
  return screen;
}

// ---------- Karawane ----------

/** Offener Reiter und ausgeklappter Verkauf gelten nur für den Besuch an diesem einen Ort. */
let visit: { at: string; shelf: ShelfId; selling: boolean } | null = null;

export function shopScreen(r: RunState, go: Go): HTMLElement {
  const world = R.world(r), place = worldVisuals[world.id].shop;
  const stock = r.shop!, at = `${r.seed}/${r.act}/${r.pos}`;
  if (visit?.at !== at) visit = { at, shelf: firstShelf(stock, r.water), selling: false };
  const here = visit;
  const cards = stock.map((it, i) => {
    const price = h('span.price', { class: r.water < it.price ? 'poor' : '', html: it.sold ? 'verkauft' : `${icon('water')}<b>${it.price}</b>`, title: it.sold ? 'Verkauft' : `${it.price} Wasser` });
    const off = it.sold || r.water < it.price || (it.kind === 'item' && R.bagFull(r));
    const buy = () => { sfx.gain(); go(R.buy(r, i)); };
    if (it.kind === 'relic') return relicCard(it.id, buy, price, off);
    if (it.kind === 'upgrade') return upgradeCard(r, it.id, buy, price, off, it.sold);
    if (it.kind === 'master') return masterCard(r, it, buy, price, off, it.sold);
    // Verkauftes bleibt liegen, wie es angeboten war, auch wenn ihr es inzwischen könnt.
    if (it.kind === 'skill') return skillCard(r, it.id, buy, price, off, it.sold);
    if (it.kind === 'item') return itemCard(it.id, buy, price, off, !it.sold && R.bagFull(r) ? 'Der Beutel ist voll' : undefined);
    return h('button.card.rel', { type: 'button', onclick: buy, disabled: off, 'data-shop-kind': 'heal', ...help(place.meal, `Alle heilen ${it.amount} LP. Preis: ${it.price} Wasser.`) }, h('span.owner', h('span', 'Versorgung')), h('span.glyph', { html: icon('sera_reserve') }), h('span.name', place.meal), h('span.text', `Alle heilen ${it.amount} LP.`), price);
  });
  const mine = (id: ShelfId) => stock.map((x, i) => ({ x, i })).filter(({ x }) => shelfOf(x).id === id);
  const goods = shelves.map((s) => h('div.market-goods', { role: 'tabpanel', id: `regal-${s.id}`, 'aria-label': s.name }, ...mine(s.id).map(({ i }) => cards[i]!)));
  const tabs = shelves.map((s) => {
    const left = mine(s.id).filter(({ x }) => !x.sold).length;
    return h('button', { type: 'button', role: 'tab', 'data-shelf': s.id, 'aria-controls': `regal-${s.id}`, 'aria-label': `${s.name}, ${left} verfügbar`, onclick: () => { sfx.tap(); open(s.id); } }, s.name, h('small', String(left)));
  });
  const open = (id: ShelfId) => {
    here.shelf = id;
    shelves.forEach((s, i) => { tabs[i]!.classList.toggle('on', s.id === id); tabs[i]!.setAttribute('aria-selected', String(s.id === id)); goods[i]!.hidden = s.id !== id; });
  };
  open(here.shelf);
  const strip = teamStrip(r);
  strip.classList.add('small');
  const screen = withArt(stationArtId('shop', world.id), shell('shop', r, place.title, place.subtitle, [
    h('div.station-panel.market-panel', h('div.tabs', { role: 'tablist', 'aria-label': 'Regale' }, ...tabs), ...goods, sellShelf(r, go, here), strip)], [btn('Weiterziehen', () => go(R.leaveShop(r)), 'main')]));
  screen.dataset.world = world.id;
  return screen;
}

/** Verkaufen braucht zwei Tipps auf denselben Knopf. */
function sellShelf(r: RunState, go: Go, here: { selling: boolean }): HTMLElement | null {
  const chip = (id: string, name: string, price: number, sell: () => RunState) => {
    const label = h('span', name), b = h('button.sell', { type: 'button', 'data-sell': id, 'aria-label': `${name} für ${price} Wasser verkaufen`, onclick: () => {
      if (b.classList.contains('sure')) { sfx.gain(); return go(sell()); }
      b.parentElement!.querySelectorAll('.sure').forEach((x) => { x.classList.remove('sure'); x.querySelector('span')!.textContent = x.getAttribute('data-name'); });
      b.classList.add('sure');
      label.textContent = 'Wirklich?';
      sfx.tap();
    }, 'data-name': name }, h('i', { html: icon(id) }), label, h('b', `+${price}`));
    return b;
  };
  const chips = [...(r.items ?? []).map((id, i) => chip(id, itemById[id]!.name, R.SELL_ITEM, () => R.sellItem(r, i))), ...r.relics.filter((id) => R.canSell(r, id)).map((id) => chip(id, relicById[id]!.name, R.SELL_RELIC, () => R.sellRelic(r, id)))];
  if (!chips.length) return null;
  const box = h('details.sell-box', { open: here.selling, ontoggle: () => { here.selling = (box as HTMLDetailsElement).open; } }, h('summary', h('b', 'Verkaufen'), h('small', `${chips.length} Stück, zweimal tippen`)), h('div.sells', ...chips));
  return box;
}

// ---------- Ereignis ----------

export function eventScreen(r: RunState, go: Go): HTMLElement {
  const el = withArt(`event/${r.eventId}/art`, eventBody(r, go));
  el.dataset.world = R.world(r).id;
  const tag = h('span.world-event-tag', R.world(r).name);
  el.querySelector('.head')?.prepend(tag);
  return el;
}

function eventBody(r: RunState, go: Go): HTMLElement {
  const e = eventById[r.eventId!]!;
  if (r.eventChoice !== null) {
    const c = e.choices[r.eventChoice]!;
    return shell('event', r, e.title, '', [h('p.story', tell(c.after, r.team)), h('p.result', outcomeText(c.outcome)), teamStrip(r)], [btn(c.outcome.fight ? 'In den Kampf' : 'Weiter', () => go(R.leaveEvent(r)), 'main')]);
  }
  return shell('event', r, e.title, '', [h('p.story', tell(e.text, r.team)), h('div.choices', ...e.choices.map((c, i) => h('button.choice', { type: 'button', disabled: !R.canChoose(r, i), ...help(c.label, outcomeText(c.outcome) + (R.canChoose(r, i) ? '' : ' Zurzeit nicht verfügbar.')), onclick: () => { sfx.select(); go(R.chooseEvent(r, i)); } }, h('b', c.label), h('span', outcomeText(c.outcome))))), teamStrip(r)]);
}

// ---------- Ende ----------

/** Nach einem gewonnenen Run kommt jemand dazu. */
export function newcomerScreen(id: string, done: () => void): HTMLElement {
  const x = heroById[id]!, el = portraitScreen(heroLarge(id), x.displayName, `Neu in eurer Auswahl · ${x.role} · ${x.maxHp} LP`, `„${welcomeLines[id]}“`, [btn('Weiter', done, 'main')]);
  el.classList.add('thanks', 'newcomer');
  el.querySelector('.story')!.after(factionBadge(id, true)!);
  return el;
}

const found = (f: Find) => (f.kind === 'relic' ? relicById : f.kind === 'mod' ? modById : itemById)[f.id]!;
const foundText = (f: Find): string => found(f).text;
const foundName = (f: Find): string => `${{ relic: 'Fundstück', mod: 'Gravur', item: 'Gegenstand' }[f.kind]} ${found(f).name}`;

export function endScreen(r: RunState, unlocked: number | null, hero: string | null, find: Find | null, again: () => void, home: () => void, /** Zu zweit beginnt nur der Gastgeber neu, und nur, solange der andere da ist. */ duo?: { again: boolean } | null): HTMLElement {
  const won = r.screen === 'won', st = r.stats;
  const row = (k: string, v: string) => h('div', h('dt', k), h('dd', v));
  const recap = runRecap(r);
  const fmt = (n: number) => n.toLocaleString('de-DE');
  return h('section.end-screen', { class: won ? 'won' : 'lost' },
    h('h1.huge', won ? 'Befreit' : 'Niederlage'),
    h('p.story', won ? tell(worlds[2]!.outro, r.team) : defeatStory[r.act]!),
    hero || unlocked || find ? h('div.end-unlocks',
      hero ? h('p.rule', `${heroById[hero]!.displayName} ist frei und steht vor dem nächsten Aufbruch zur Wahl.`) : null,
      find ? h('p.rule.find', h('i', { html: icon((find.kind === 'mod' ? 'mod_' : '') + find.id), 'aria-hidden': true }), h('span', `${foundName(find)} ist jetzt zu finden: ${foundText(find)}`)) : null,
      unlocked ? h('p.rule', `Härtegrad ${unlocked} ist frei: ${R.difficultyText(r.mode ?? 'kurz')[unlocked]}.`) : null) : null,
    h('dl.stats', row('Kämpfe', String(st.battles)), row('Runden', String(st.rounds)), row('Verlorene LP', String(st.hpLost)), row('Verbesserungen', `${Object.keys(r.upgrades).length} von 12`), row('Meisterungen', String(Object.keys(r.upgrades).filter((id) => R.isMastered(r, id)).length)), row('Fundstücke', String(r.relics.length))),
    h('section.run-recap', { 'aria-labelledby': 'recap-title' },
      h('h2', { id: 'recap-title' }, 'Euer Run im Rückblick'),
      h('div.recap-grid', ...recap.map(({id, damage, energyPercent, leader, favorite}) =>
        h('article.recap-hero', { 'data-recap-hero': id },
          h('div.recap-head', portraitEl(id), h('div', h('h3', heroById[id]!.displayName),
            h('p.recap-damage', { class: leader ? 'leader' : '', title: leader ? 'Meiste LP durch Techniken im Team (Gleichstand möglich)' : 'Tatsächlicher LP-Schaden durch Techniken' }, h('b', fmt(damage)), ' LP Schaden'),
            h('span.recap-energy', energyPercent === null ? 'Kein Energieeinsatz' : `${energyPercent} % Energie`))),
          h('div.recap-technique', h('small', 'Am häufigsten genutzt'),
            favorite ? h('div.recap-favorite', h('i', { html: icon(favorite.id), 'aria-hidden': true }), h('div', h('b', `${favorite.name} · ${fmt(favorite.uses)}×`), favorite.tied ? h('small', `${favorite.tied} weitere gleich oft`) : null)) :
              h('b', 'Keine Einsätze'))))),
      h('p.tiny.recap-note', 'LP-Schaden zählt nur Techniken, nicht Heilung oder Schutz. Häufig genutzte Techniken sind einen Blick bei der nächsten Verbesserung wert.')),
    duo && !duo.again ? h('p.sub', 'Ein neuer Run beginnt beim Gastgeber, solange ihr beide da seid. Du kommst dann von selbst mit.') : null,
    h('div.actions', duo && !duo.again ? null : btn('Noch ein Run', again, 'main'), btn('Zum Titel', home, 'quiet')), h('p.tiny', `Seed ${r.seed}`));
}

// ---------- Handbuch ----------

/** Zeile, Muster und Eigenschaften eines Gegners im Handbuch. Bosse behalten sie für sich. */
function about(d: (typeof enemies)[number]): HTMLElement[] {
  const b = bookEntry(d);
  return b ? [h('p', b.line), h('ol.pattern', ...b.script.map((m) => h('li', { title: moveText(m), html: `${icon(m.kind)}<b>${moveValue(m)}</b>` }))), ...b.traits.map((t) => h('p.trait', h('b', t.name), ` ${t.text}`))] : [];
}

export function bookScreen(r: RunState | null, own: number, close: () => void, start = 0): HTMLElement {
  // Zu zweit sind alle Funde offen.
  const wins = r?.coop ? Math.max(own, lastUnlock) : own;
  const tabs: [string, () => HTMLElement][] = [
    ['Regeln', () => h('div.rules',
      h('p', h('b', 'Vier Energie, ein Team. '), 'Jede Runde habt ihr vier Energie zusammen. Wer handelt und in welcher Reihenfolge, ist frei. Jede Fähigkeit geht normalerweise einmal pro Runde. Nachhall ist eine Ausnahme.'),
      h('p', h('b', 'Zusammenspiel. '), 'Verbraucht eine fremde Marke, nutzt eine Kette oder einen Kampfbefehl eines anderen Helden: +1 Energie auf einen bezahlten Treffer. Danach zwei Runden Pause. Die Schadensboni funktionieren weiterhin.'),
      h('p', h('b', 'Alles liegt offen. '), 'Gegner zeigen, was sie tun und wen es trifft. Nichts wird verdeckt gewürfelt. Die Zahl über euren Helden ist der Verlust, wenn ihr jetzt beendet.'),
      h('p', h('b', 'Block '), 'fängt Schaden ab und verfällt zu Beginn der nächsten Runde. Wunden und Störung wirken nur, wenn der Treffer LP kostet.'),
      h('p', h('b', 'Schwere Schläge '), 'laden eine Runde auf. Verliert der Gegner in dieser Zeit genug LP, bricht der Schlag ab.'),
      h('p', h('b', 'Blick '), 'lässt sich in manchen Kämpfen mit den Pfeilen drehen. Beobachtet dabei die Zahlen über euren Helden.'),
      h('p', h('b', 'Ausgefallen '), 'heißt nicht verloren. Gewinnt der Rest, kommt der Held mit 15 % seiner maximalen LP zurück (aufgerundet).'),
      h('p', h('b', 'Umlernen '), 'tauscht eine Fähigkeit gegen eine andere vom selben Platz. Es bleiben immer drei. Eliten, Markt und Lager bieten neue an.'),
      h('p', h('b', 'Meisterungen '), 'sind die zweite Stufe einer schon verbesserten Fähigkeit. Es gibt sie ab der zweiten Welt bei Eliten, beim Boss und auf dem Markt. Zwei liegen aus, eine davon nehmt ihr, und jede Fähigkeit lässt sich nur einmal meistern.'),
      h('p', h('b', 'Neue Helden '), `kommen mit jedem ganz gewonnenen Run dazu, in dieser Reihenfolge: ${unlockOrder.map((id) => heroById[id]!.displayName).join(', ')}. Vor dem Aufbruch wählt ihr vier und stellt sie auf. Danach öffnet jeder Sieg bis zum ${lastUnlock}. einen neuen Fund.`),
      h('p', h('b', 'Expedition '), 'heißt: jede Welt hat drei Abschnitte. Hinter dem ersten liegt immer ein Markt, hinter dem zweiten und vor dem Boss ein Lager. Eliten könnt ihr immer umgehen. Normale Kämpfe bringen nur jedes zweite Mal eine Verbesserung, Eliten und Bosse immer.'),
      h('p', h('b', 'Stärkere Gegner '), `gibt es in der Expedition mit jeder Welt. ${pushText().join(' ')} Dafür sind die Schritte der Härtegrade kleiner.`.replaceAll(' %', '\u00a0%')),
      h('p', h('b', 'Meistergrade '), 'sind die Härtegrade 6 bis 10. Es gibt sie nur in der Expedition, und Grad 6 öffnet ein Sieg dort auf Grad 5. Jeder bringt eine eigene Regel statt mehr LP oder Schaden.'),
      h('p', h('b', 'Zu zweit '), `spielt ihr den ganzen Run auf zwei Geräten. Jeder führt zwei Helden, alle zwölf stehen von Anfang an zur Wahl, und alle Funde sind offen. Energie, Beutel und Wasser gehören euch beiden, und außerhalb der Kämpfe geht es weiter, wenn ihr dasselbe wollt. Expedition: ${coopText('expedition')} Kurzer Run: ${coopText('kurz')}`.replaceAll(' %', '\u00a0%')),
      h('p', h('b', 'Beutel '), `fasst ${r ? R.bagSize(r) : BAG_SIZE} Gegenstände für das ganze Team. Im Kampf könnt ihr pro Runde einen benutzen. Er kostet keine Energie und ist danach verbraucht.`),
      h('p', h('b', 'Segnungen '), 'geben euch vier Hüter. Vor jeder Welt bieten zwei von ihnen eine an. Sie gilt diese Welt lang, ist freiwillig und hat immer einen Preis.'),
      h('p', h('b', 'Nebenaufgaben '), 'sind optional. Erfüllt sie, um eine ausgerüstete Fähigkeit zu gravieren. Eine Gravur verstärkt genau eine Fähigkeit bis zum Tausch oder Run-Ende.'),
      h('dl.glossary', ...glossary().map(([id, s]) => h('div', h('dt', { html: icon(id) }, s.name), h('dd', statusText(id, r?.relics ?? []))))),
      h('p.small', 'Tasten: 1 bis 4 Held, Q W E Fähigkeit, Leertaste Runde beenden, Pfeile links und rechts Blick, B Beutel, S Schleuse, Esc abbrechen.'))],
    ['Helden', () => {
      const el = h('div.heroes'), draw = (id: string, focus = false) => { el.replaceChildren(heroTabs(heroes.map((x) => x.id), id, (to) => { sfx.tap(); draw(to, true); }), heroPage(id, r)); if (focus) el.querySelector<HTMLElement>('.face-tab.on')!.focus({ preventScroll: true }); };
      draw(r?.team[0] ?? heroes[0]!.id);
      return el;
    }],
    ['Gegner', () => h('div', h('p.small', 'Grundwerte. Härtegrad und Expedition kommen im Kampf dazu.'), h('div.roster.foes', ...[...enemies].sort((a, b) => Object.keys(factions).indexOf(factionId(a.id) ?? 'wildnis') - Object.keys(factions).indexOf(factionId(b.id) ?? 'wildnis')).map((e) => h('article', figureEl(e.id), h('div', h('h2', e.name), factionBadge(e.id, true), h('p.sub', `${enemyById[e.id]!.maxHp} LP${e.tier === 'elite' ? ' · Elite' : e.tier === 'boss' ? ' · Boss' : ''}`), ...about(e))))))],
    ['Fundstücke', () => {
      const own = r?.relics ?? [];
      const rest = relics.filter((x) => !own.includes(x.id));
      // Was noch zu ist, steht hinten und sagt, mit welchem Sieg es kommt.
      const plain = (l: { id: string; name: string; text: string }[], sign = '') => h('dl.finds', ...[...l].sort((a, b) => Math.max(0, findWin(a.id) - wins) - Math.max(0, findWin(b.id) - wins)).map((x) => {
        const win = findWin(x.id), shut = win > wins;
        return h('div', { class: shut ? 'shut' : '' }, h('dt', { html: icon(shut ? 'lock' : sign + x.id) }), h('dd', h('b', x.name), h('span', x.text), shut ? h('small', `Öffnet sich mit Sieg ${win}`) : null));
      }));
      const missing = findOrder.filter((x) => findWin(x.id) > wins).length;
      return h('div', missing ? h('p.small', `${wins} ${wins === 1 ? 'Sieg' : 'Siege'} bisher, noch ${missing} Funde verschlossen. Bis Sieg ${lastUnlock} bringt jeder gewonnene Run etwas Neues, erst Helden, dann Funde.`) : null,
        ...(own.length ? [h('h2', 'Eure Fundstücke'), h('dl.finds', ...own.map((id) => relicById[id]!).map((x) => h('div', h('dt', { html: icon(x.id) }), h('dd', h('b', x.name), h('span', x.text))))), h('h2', 'Noch zu finden')] : []), h('div', { class: own.length ? 'dim' : '' }, plain(rest)), h('h2', 'Beutel'), plain(items), h('h2', 'Gravuren'), plain(mods, 'mod_'), h('h2', 'Segnungen'), h('dl.finds.guides', ...contracts.map((c) => h('div', h('dt', guideEl(c.guide, 'guide-face')), h('dd', h('b', `${c.name}, ${c.title}`), bargain(c, blessingPrice(c, r)))))));
    }],
  ];
  const body = h('div.book-body');
  const bar = h('div.tabs', { role: 'tablist' });
  const open = (i: number) => { body.replaceChildren(tabs[i]![1]()); body.scrollTop = 0; bar.querySelectorAll('button').forEach((b, j) => { b.classList.toggle('on', i === j); b.setAttribute('aria-selected', String(i === j)); }); };
  tabs.forEach(([name], i) => bar.append(h('button', { type: 'button', role: 'tab', onclick: () => open(i) }, name)));
  open(start);
  return h('div.modal.book', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Handbuch' }, h('header', bar, h('button.x', { type: 'button', 'aria-label': 'Schließen', html: icon('close'), onclick: close })), body);
}

// ---------- Einstellungen und Pause ----------

export function settingsModal(meta: Meta, change: (m: Partial<Meta>) => void, close: () => void, extra: { label: string; run(): void }[] = []): HTMLElement {
  const sw = (key: 'sound' | 'fast' | 'motion' | 'illustrated' | 'combatDetails', name: string, text: string) => {
    const b = h('button.switch', { type: 'button', role: 'switch', 'aria-checked': meta[key] === true, onclick: () => { const on = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', String(on)); change({ [key]: on }); if (key === 'sound') mute(!on); sfx.tap(); } }, h('span', h('b', name), h('small', text)), h('i'));
    return b;
  };
  const volume = { ...meta.volume };
  const slider = (key: keyof Volume, name: string) => {
    const value = h('output', `${volume[key]} %`);
    const input = h('input', { type: 'range', min: 0, max: 100, step: 5, value: volume[key], 'aria-label': `Lautstärke ${name}`, 'aria-valuetext': `${volume[key]} Prozent` }) as HTMLInputElement;
    const paint = () => { input.style.setProperty('--at', `${volume[key]}%`); value.textContent = `${volume[key]} %`; input.setAttribute('aria-valuetext', `${volume[key]} Prozent`); };
    input.addEventListener('input', () => { volume[key] = Number(input.value); paint(); change({ volume: { ...volume } }); });
    // Musik und Umgebung hört man beim Ziehen, Geräusche brauchen beim Loslassen eine Probe.
    input.addEventListener('change', () => { if (key === 'master' || key === 'effects') sfx.select(); });
    paint();
    return h('label.volume', h('span', name), input, value);
  };
  const mixer = h('fieldset.mixer', { 'aria-label': 'Lautstärke' }, slider('master', 'Gesamt'), slider('music', 'Musik'), slider('effects', 'Geräusche'), slider('ambience', 'Umgebung')) as HTMLFieldSetElement;
  const mute = (off: boolean) => { mixer.disabled = off; };
  mute(!meta.sound);
  return h('div.modal', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Einstellungen', onclick: (e: Event) => { if (e.target === e.currentTarget) close(); } },
    h('div.sheet', h('header', h('h2', extra.length ? 'Pause' : 'Einstellungen'), h('button.x', { type: 'button', 'aria-label': 'Schließen', html: icon('close'), onclick: close })),
      sw('sound', 'Ton', 'Aus: alles stumm'), mixer, sw('fast', 'Schnelle Kämpfe', 'Animationen laufen doppelt so schnell'), sw('motion', 'Bewegung', 'Hintergrund und Treffer bewegen sich'), sw('illustrated', 'Illustrierte Figuren', 'Aus: Figuren als Scherenschnitt'), sw('combatDetails', 'Ausführliche Kampfdetails', 'Aus: ruhige Ansicht. Das Fragezeichen erklärt weiterhin alles.'),
      h('div.actions', ...extra.map((x) => btn(x.label, x.run, 'quiet'))),
      h('p.tiny', 'Musik und Klänge: Eleven Music und ElevenLabs')));
}

export function confirmModal(text: string, yes: string, onYes: () => void, close: () => void): HTMLElement {
  return h('div.modal', { role: 'alertdialog', 'aria-modal': 'true' }, h('div.sheet', h('p.story', text), h('div.actions', btn(yes, onYes, 'main'), btn('Zurück', close, 'quiet'))));
}

/** Der passende Bildschirm zum Stand. Kampf, Weltentitel und Ende haben eigene Wege. */
export function screenFor(r: RunState, go: Go): HTMLElement {
  switch (r.screen) {
    case 'reward': return rewardScreen(r, go);
    case 'contract': return contractScreen(r, go);
    case 'learn': return learnScreen(r, go);
    case 'rest': return restScreen(r, go);
    case 'shop': return shopScreen(r, go);
    case 'event': return eventScreen(r, go);
    default: return mapScreen(r, go);
  }
}
