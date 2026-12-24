/**
 * Prüft Reiter, Kauf und Verkauf im Markt am Rechner und am Handy. Dazu bei 1440 × 900: Vier Techniken passen ohne Scrollen,
 * auch wenn das Team schon Verbesserungen und Gravuren hat und die Texte dadurch länger sind.
 *   npm run build && npm run preview -- --port 5199
 *   PORT=5199 npx vite-node docs/zusammenarbeit/qa/markt.ts
 */
import { createRequire } from 'node:module';
import { heroes } from '../../../src/content/heroes';
import * as R from '../../../src/core/run';
import { loadRun, serializeRun } from '../../../src/core/save';
const { chromium } = createRequire(import.meta.url)('playwright');
const url = `http://localhost:${process.env.PORT ?? '5199'}/`;

/** Ein echter Markt mit genug Wasser, zwei Fundstücken und einem Gegenstand. */
let start: R.RunState | null = null;
for (let i = 0; !start; i++) {
  let r = R.chooseContract(R.newRun({ seed: `markt-${i}`, contracts: true }), null);
  const shop = r.map.nodes.find((n) => n.type === 'shop'), before = shop && r.map.nodes.find((n) => n.next.includes(shop.id));
  if (!shop || !before) continue;
  r = R.gainRelic(R.gainRelic(r, 'bruchstein'), 'windkompass');
  start = R.enterNode({ ...r, water: 400, items: ['item_kondensat'], screen: 'map', pos: before.id, path: [before.id] }, shop.id);
  if (!start.shop?.some((x) => x.kind === 'skill')) start = null;
}
const problems: string[] = [];
const b = await chromium.launch();
for (const [name, w, h] of [['gross', 1440, 900], ['handy', 390, 844]] as const) {
  const c = await b.newContext({ viewport: { width: w, height: h }, ...(w < 900 ? { hasTouch: true, isMobile: true } : {}) });
  await c.addInitScript((run: string) => { localStorage.setItem('tslay.meta', JSON.stringify({ fast: true, sound: false, motion: false, tutorialDone: true })); localStorage.setItem('tslay.run', run); }, serializeRun(start));
  const p = await c.newPage();
  p.setDefaultTimeout(5000);
  p.on('pageerror', (e: Error) => problems.push(`${name}: JS ${e.message}`));
  const now = async () => loadRun(await p.evaluate(() => localStorage.getItem('tslay.run')!))!;
  const check = (ok: boolean, text: string) => { if (!ok) problems.push(`${name}: ${text}`); };
  const tab = async () => p.locator('[data-shelf][aria-selected=true]').getAttribute('data-shelf');
  await p.goto(url); await p.click('text=Weiterspielen'); await p.waitForSelector('.shop'); await p.waitForTimeout(500);
  check((await tab()) === 'finds', 'mit genug Wasser liegen die Fundstücke offen');
  await p.click('[data-shelf=skills]');
  const goods = await p.locator('.card:visible').count();
  await p.click('.card[data-skill-card]:visible'); await p.waitForTimeout(300); await p.click('.swap-confirm'); await p.waitForTimeout(500);
  check((await now()).learned?.length === 1, 'Fähigkeit nicht gelernt');
  check((await tab()) === 'skills', 'Reiter springt nach dem Kauf');
  check((await p.locator('.card:visible').count()) === goods && (await p.locator('.card[data-skill-card]:visible:disabled').count()) === 1, 'gekaufte Karte bleibt nicht blass liegen');
  check((await p.locator('.sell:visible').count()) === 0, 'Verkauf ist nicht eingeklappt');
  await p.click('.sell-box summary');
  const water = (await now()).water;
  await p.click('[data-sell=bruchstein]');
  check((await now()).water === water, 'ein einziger Tipp verkauft schon');
  await p.waitForTimeout(450); await p.click('[data-sell=bruchstein]'); await p.waitForTimeout(500);
  const sold = await now();
  check(sold.water === water + R.SELL_RELIC && !sold.relics.includes('bruchstein'), 'Verkauf stimmt nicht');
  check((await p.locator('.sell:visible').count()) === 2 && (await tab()) === 'skills', 'nach dem Verkauf klappt etwas um');
  await p.click('.foot .cta'); await p.waitForSelector('.map');
  check((await now()).screen === 'map', 'Weiterziehen führt nicht zur Karte');
  await c.close();
}

/** Märkte fortgeschrittener Teams: die längsten Karten, die das Spiel wirklich auslegt. */
function* stocked(count: number): Generator<R.RunState> {
  for (let i = 0, n = 0; n < count; i++) {
    const team = heroes.map((h, k) => ({ id: h.id, at: (k * 5 + i * 3 + ((i * k) % 7)) % 11 })).sort((a, b) => a.at - b.at).slice(0, 4).map((x) => x.id);
    const r = R.chooseContract(R.newRun({ seed: `lager-${i}`, mode: i % 2 ? 'expedition' : 'kurz', contracts: true, team }), null);
    const shop = r.map.nodes.find((x) => x.type === 'shop'), before = shop && r.map.nodes.find((x) => x.next.includes(shop.id));
    if (!shop || !before) continue;
    const own = r.team.flatMap((h) => R.skillsOfHero(r, h).map((s) => s.id));
    const upgrades = Object.fromEntries(own.filter((_, k) => (k + i) % 3 === 0).map((id) => [id, i % 2 ? 'a' as const : 'b' as const])), mods = Object.fromEntries(own.filter((_, k) => (k + i) % 4 < 2).map((id) => [id, 'leicht' as const]));
    n++;
    yield R.enterNode({ ...r, upgrades, mods, relics: ['bruchstein', 'windkompass'], items: ['item_kondensat'], water: 400, screen: 'map', pos: before.id, path: [before.id] }, shop.id);
  }
}
const wide = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await wide.goto(url);
for (const r of stocked(80)) {
  const text = serializeRun(r);
  if (!loadRun(text)) throw new Error('Prüfstand wird nicht akzeptiert');
  await wide.evaluate((x: string) => { localStorage.setItem('tslay.meta', JSON.stringify({ fast: true, sound: false, motion: false, tutorialDone: true })); localStorage.setItem('tslay.run', x); }, text);
  await wide.reload(); await wide.click('text=Weiterspielen'); await wide.click('[data-shelf=skills]');
  const over = await wide.locator('.shop .content').evaluate((e: HTMLElement) => e.scrollHeight - e.clientHeight), names = await wide.locator('.card:visible .name').allInnerTexts();
  if (over > 0) problems.push(`1440x900: ${over} px zu hoch mit ${names.join(', ')}`);
}
await b.close();
console.log('Markt, Probleme:', problems.length ? `\n  ${problems.join('\n  ')}` : 'keine');
process.exitCode = problems.length ? 1 : 0;
