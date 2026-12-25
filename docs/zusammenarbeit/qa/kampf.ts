/**
 * Prüft den ruhigen und den ausführlichen Kampfbildschirm in allen drei Welten mit allen Techniken und
 * ihren Verbesserungen, mit und ohne Beutel:
 * nichts läuft über, nichts überdeckt sich, der Schalter ändert den Spielstand nicht, jede Welt lädt ihr Licht.
 * Braucht Playwright (nicht Teil des Projekts) und einen laufenden Server mit dem fertigen Build:
 *   npm run build && npm run preview -- --port 5199
 *   PORT=5199 SHOTS=/tmp npx vite-node docs/zusammenarbeit/qa/kampf.ts 1440x900 390x664 667x375
 */
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { alternatives } from '../../../src/content/alternatives';
import { enemyById } from '../../../src/content/enemies';
import { BAG_SIZE, items } from '../../../src/content/items';
import { heroes, skillById } from '../../../src/content/heroes';
import { worlds } from '../../../src/content/worlds';
import { createBattle } from '../../../src/core/battle';
import * as R from '../../../src/core/run';
import { loadRun, serializeRun } from '../../../src/core/save';
const { chromium } = createRequire(import.meta.url)('playwright');
const URL_ = `http://localhost:${process.env.PORT ?? '5199'}/`, S = process.env.SHOTS ?? tmpdir();
const sizes = process.argv.slice(2).map((x) => x.split('x').map(Number) as [number, number]);
const b = await chromium.launch(), problems: string[] = [];

/** Einige Ausrüstungen je Held decken alle Techniken ab: erst die Starttechniken, dann je Platz die nächste Alternative. */
const learnedFor = (hero: string, n: number): string[] => (n === 0 ? [] : heroes.find((h) => h.id === hero)!.skills.flatMap((s) => { const own = alternatives.filter((a) => a.hero === hero && a.replaces === s.id); return own[n - 1] ? [own[n - 1]!.id] : []; }));
const foes = [['hafenbastion', 'nebelschleuser'], ['wuestenschatten_linke_klaue', 'wuestenschatten_rechte_klaue'], ['druckmeister', 'relaiswaechter']];
const teams = [heroes.slice(0, 4).map((h) => h.id), heroes.slice(4).map((h) => h.id)];
const rounds = Math.max(...heroes.flatMap((h) => h.skills.map((s) => alternatives.filter((a) => a.hero === h.id && a.replaces === s.id).length))) + 1;

function fixture(team: string[], n: number, act: number, variant?: 'a' | 'b'): string {
  let r = R.newRun({ seed: `kampf-${n}`, mode: 'expedition', team });
  r = { ...r, act, map: R.expeditionMap(r.seed, act), learned: team.flatMap((id) => learnedFor(id, n)), relics: ['klingenoel', 'schulterplatte', 'sandanker'] };
  // Der gewürfelte Boss gehört zu Mareen, hier zählt die Welt des Prüfstands.
  r.bossEncounter = worlds[act]!.encounters.boss[0]!;
  if (variant) r.upgrades = Object.fromEntries(team.flatMap((id) => R.skillsOfHero(r, id).map((s) => [s.id, variant])));
  // Mit vollem Beutel bleibt weniger Platz.
  if (variant === 'b') r.items = items.slice(0, BAG_SIZE).map((x) => x.id);
  const first = r.map.nodes.find((x) => x.layer === 0)!;
  first.type = act === 1 ? 'boss' : 'battle';
  r = R.enterNode(r, first.id);
  r = { ...r, battleTier: act === 1 ? 'boss' : 'normal', battle: createBattle({ seed: 321, team, learned: r.learned, upgrades: r.upgrades, items: r.items, enemies: foes[act]!.map((id) => enemyById[id]!), hp: r.hp, maxHp: r.maxHp, relics: r.relics, hazard: worlds[act]!.hazard ?? null }).state };
  const text = serializeRun(r);
  if (!loadRun(text)) throw new Error(`Prüfstand ${team} ${n} ${act} wird nicht akzeptiert`);
  return text;
}

const seen = new Set<string>();
await Promise.all(sizes.map(async ([w, h]) => {
  const tag = `${w}x${h}`, touch = w < 900;
  const c = await b.newContext({ viewport: { width: w, height: h }, ...(touch ? { hasTouch: true, isMobile: true } : {}) }), p = await c.newPage();
  const bad = (t: string) => { problems.push(`${tag} ${t}`); };
  p.setDefaultTimeout(8000);
  p.on('pageerror', (e: Error) => bad('JS ' + e.message)); p.on('response', (r: any) => r.status() >= 400 && bad(`HTTP ${r.url()}`));
  const press = async (sel: string) => { const l = p.locator(sel).first(); if (touch) await l.tap(); else await l.click(); await p.waitForTimeout(60); };
  const layout = async (at: string) => { for (const x of await p.evaluate(() => {
    const out: string[] = [], m = document.querySelector('main')!, box = (e: Element) => e.getBoundingClientRect();
    if (m.scrollWidth > m.clientWidth + 1) out.push(`quer ${m.scrollWidth}>${m.clientWidth}`);
    if (m.scrollHeight > m.clientHeight + 1) out.push(`hoch ${m.scrollHeight}>${m.clientHeight}`);
    document.querySelectorAll('.skill[data-skill]').forEach((s) => {
      const S = box(s), id = s.getAttribute('data-skill'), cost = box(s.querySelector('.cost')!);
      s.querySelectorAll('.title, .desc, .brief-effects, .effect, .lock').forEach((e) => { const r = box(e); if (r.width && (r.right > S.right + 1 || r.left < S.left - 1 || r.bottom > S.bottom + 1 || r.top < S.top - 1)) out.push(`${id}: ${e.className} steht über`); });
      const range = document.createRange(); range.selectNodeContents(s.querySelector('.title')!);
      for (const r of range.getClientRects()) if (r.right > cost.left + 1 && r.left < cost.right - 1 && r.bottom > cost.top + 2 && r.top < cost.bottom - 2) out.push(`${id}: Name unter dem Preis`);
    });
    document.querySelectorAll('.unit:not(.down) .plate').forEach((x) => { const P = box(x); x.querySelectorAll('.name, .hp, .block, .st').forEach((y) => { const r = box(y); if (r.width && (r.right > P.right + 1 || r.left < P.left - 1)) out.push(`Schild: ${y.textContent}`); }); });
    return [...new Set(out)];
  })) bad(`${at}: ${x}`); };
  await p.goto(URL_);
  await p.evaluate(() => localStorage.setItem('tslay.meta', JSON.stringify({ fast: true, motion: false, sound: false, tutorialDone: true, wins: 4 })));
  for (const [t, team] of teams.entries()) for (let n = 0; n < rounds; n++) for (const variant of [undefined, 'a', 'b'] as const) {
    const act = n % 3, at = `${worlds[act]!.id} Team ${t + 1} Satz ${n}${variant ?? ''}`;
    await p.evaluate((s: string) => localStorage.setItem('tslay.run', s), fixture(team, n, act, variant));
    await p.reload(); await p.waitForTimeout(250); await press('text=Weiterspielen'); await p.locator('.battle').waitFor(); await p.waitForTimeout(350);
    const saved = () => p.evaluate(() => localStorage.getItem('tslay.run')), before = await saved();
    if (!(await p.locator('.brief-effects').first().isVisible()) || await p.locator('.skill .desc').first().isVisible()) bad(`${at}: startet nicht ruhig`);
    const art = await p.locator('.unit .idle, .unit .pose, .pick .portrait img').evaluateAll((l: HTMLImageElement[]) => l.map((e) => ({ src: e.getAttribute('src')!, loaded: !!e.naturalWidth, filter: getComputedStyle(e).filter })));
    const suffix = act < 2 ? '-day.webp' : '-ink.webp';
    if (art.some((x) => !x.loaded || !x.src.endsWith(suffix))) bad(`${at}: falsches Licht ${art.map((x) => x.src).join(' ')}`);
    if (art.some((x) => act === 1 ? !x.filter.includes('sepia(0.96)') : x.filter !== 'none')) bad(`${at}: falscher Figurenfilter`);
    // Das Licht fällt auf Figuren, nie auf Zeichen und Knöpfe.
    const tinted: string[] = await p.locator('.hud svg, .top svg, .tag svg, .plate svg').evaluateAll((l: Element[]) => l.filter((e) => { for (let x: Element | null = e; x; x = x.parentElement) if (/sepia|hue-rotate|grayscale/.test(getComputedStyle(x).filter)) return true; return false; }).map((e) => e.closest('button, .tag, .plate')?.className ?? '?'));
    if (tinted.length) bad(`${at}: Zeichen eingefärbt: ${[...new Set(tinted)].join(', ')}`);
    for (const mode of ['ruhig', 'ausführlich']) {
      for (const id of team) {
        await press(`[data-key=held-${id}]`);
        for (const s of await p.locator('.skill[data-skill]').evaluateAll((l: Element[]) => l.map((e) => e.getAttribute('data-skill')!))) seen.add(s + (variant ?? ''));
        await layout(`${at} ${mode} ${id}`);
        if (id === team[1] && n < 3 && variant !== 'a') await p.screenshot({ path: `${S}/kampf-${tag}-${t + 1}-${worlds[act]!.id}-${mode}${variant ?? ''}.png` });
      }
      await press('[aria-label="Pause und Einstellungen"]'); await press('role=switch[name=/Ausführliche Kampfdetails/]'); await press('[aria-label="Schließen"]');
    }
    if (await saved() !== before) bad(`${at}: der Schalter ändert den Spielstand`);
  }
  await c.close();
}));
await b.close();
const every = Object.keys(skillById).length * 3;
if (seen.size !== every) problems.push(`nur ${seen.size} von ${every} Fassungen gesehen`);
console.log(problems.length ? [...new Set(problems)].join('\n') : `Keine Probleme, ${seen.size} Fassungen in ${sizes.length} Größen.`);
process.exit(problems.length ? 1 : 0);
