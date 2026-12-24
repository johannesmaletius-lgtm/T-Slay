/**
 * Prüft, dass kein Bildschirm die Regeln eines Bosses vorwegnimmt: Weltübergang, Karte, Handbuch, Kampfbeginn, Gegnerinfo und Hilfe,
 * sichtbarer Text ebenso wie Titel und Vorlesetexte. Dazu: Drehen ändert die Zahl der Absicht, ein Eid erscheint erst, wenn er greift,
 * gewöhnliche Gegner bleiben erklärt.
 *   npm run build && npm run preview -- --port 5199
 *   PORT=5199 SHOTS=/tmp npx vite-node docs/zusammenarbeit/qa/boss.ts 1440x900 390x664 667x375
 */
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { enemies, enemyById } from '../../../src/content/enemies';
import { bossTitle, worlds } from '../../../src/content/worlds';
import * as R from '../../../src/core/run';
import { loadRun, serializeRun } from '../../../src/core/save';
import { moveText, traits } from '../../../src/ui/text';
const { chromium } = createRequire(import.meta.url)('playwright');
const S = process.env.SHOTS ?? tmpdir(), sizes = process.argv.slice(2).map((x) => x.split('x').map(Number) as [number, number]);
const b = await chromium.launch(), problems: string[] = [];

const groups = worlds.flatMap((w, act) => w.encounters.boss.map((ids) => ({ act, ids })));
/** Alles, was erst der Kampf zeigen soll. */
const secrets = (ids: string[]): string[] => ids.flatMap((id) => { const d = enemyById[id]!; return [d.line, ...(d.brood ? ['verdoppel'] : []), ...(d.rebirth ? ['teht wieder auf'] : []), ...(d.script.some((m) => m.kind === 'hypnosis') ? ['Einfluss', 'Hypnose', 'Lenkt einen Helden'] : []), ...traits(d).flatMap((t) => [`${t.name}:`, t.text]), d.summon?.unit.name ?? ''].filter(Boolean); });
const hints = /von zwei Seiten|im Rücken|im Blick|Schaden weniger|Wohin ihr schaut|bekommt der andere|wird der andere stärker|kommt Verstärkung|Ruft Verstärkung|Lädt (er|eine) (die )?Flut|ändert sich das Muster/i;

function run(act: number, ids: string[], more: Partial<R.RunState> = {}): R.RunState {
  const r = R.newRun({ seed: 'boss-qa', mode: 'expedition' });
  return { ...r, act, map: R.expeditionMap(r.seed, act), bossEncounter: ids, screen: 'map', ...more };
}
function fight(act: number, ids: string[], change?: (r: R.RunState) => void): R.RunState {
  const r = run(act, ids), first = r.map.nodes.find((n) => n.layer === 0)!;
  first.type = 'boss';
  const next = structuredClone(R.enterNode(r, first.id));
  change?.(next);
  return next;
}

await Promise.all(sizes.map(async ([w, h]) => {
  const tag = `${w}x${h}`, touch = w < 900, c = await b.newContext({ viewport: { width: w, height: h }, ...(touch ? { hasTouch: true, isMobile: true } : {}) }), p = await c.newPage();
  const bad = (t: string) => { problems.push(`${tag} ${t}`); }, is = (ok: boolean, t: string) => { if (!ok) bad(t); };
  p.setDefaultTimeout(8000);
  p.on('pageerror', (e: Error) => bad('JS ' + e.message)); p.on('response', (r: any) => r.status() >= 400 && bad(`HTTP ${r.url()}`));
  const press = async (sel: string) => { const l = p.locator(sel).first(); if (touch) await l.tap(); else await l.click(); await p.waitForTimeout(450); };
  const load = async (r: R.RunState) => {
    const text = serializeRun(r);
    if (!loadRun(text)) throw new Error('Prüfstand wird nicht akzeptiert');
    await p.evaluate((s: string) => localStorage.setItem('tslay.run', s), text);
    await p.reload(); await p.waitForTimeout(250); await press('text=Weiterspielen');
  };
  const saved = () => p.evaluate(() => localStorage.getItem('tslay.run'));
  /** Sichtbarer Text und alles, was Hilfe, Titel oder Vorleser sagen. */
  const quiet = async (sel: string, ids: string[], at: string) => {
    const all: string = await p.locator(sel).first().evaluate((el: HTMLElement) => [el, ...el.querySelectorAll<HTMLElement>('*')].flatMap((e) => [e.title, e.dataset.help, e.getAttribute('aria-label')]).concat(el.textContent).filter(Boolean).join('\n'));
    for (const x of secrets(ids)) if (all.includes(x)) bad(`${at} verrät: ${x}`);
    const hint = all.match(hints); if (hint) bad(`${at} verrät: ${hint[0]}`);
  };
  await p.goto(`http://localhost:${process.env.PORT ?? '5199'}/`);
  await p.evaluate(() => localStorage.setItem('tslay.meta', JSON.stringify({ fast: true, motion: false, sound: false, tutorialDone: true, wins: 4 })));

  for (const { act, ids } of groups) {
    const name = bossTitle(ids);
    if (act > 0) {
      await load(run(act, ids, { screen: 'interlude' })); await press('.thanks .cta'); await p.locator('.interlude').waitFor();
      await quiet('.interlude', ids, `${name}, Übergang`);
      is((await p.locator('.boss-line').innerText()).trim() === `Am Ende wartet: ${name}.`, `${name}, Übergang: falsche Zeile`);
    }
    await load(run(act, ids)); await p.locator('.map').waitFor();
    await quiet('.map', ids, `${name}, Karte`);
    is((await p.locator('.aim').first().innerText()).trim() === name, `${name}, Karte: Ziel nennt mehr als den Namen`);

    const start = fight(act, ids);
    await load(start); await p.locator('.battle').waitFor(); const before = await saved();
    await quiet('.battle', ids, `${name}, Kampfbeginn`);
    is(!(await p.locator('.hint').innerText()).trim(), `${name}: Hinweis zu Beginn`);
    for (const u of start.battle!.enemies) {
      await p.locator(`[data-uid=${u.uid}]`).evaluate((e: HTMLElement) => e.click()); await p.waitForTimeout(150);
      await quiet('.info.open', ids, `${name}, Info`);
      const info = await p.locator('.info.open').innerText();
      // Die Brut ist kein Boss: Ihr einziger Angriff darf dastehen.
      is(!!u.caller || (info.includes(`${u.hp}/${u.maxHp} LP`) && !(await p.locator('.info .pattern').count())), `${name}, Info: LP fehlen oder Muster sichtbar`);
      is(!!(await p.locator('.info .now').innerText()).replace('.', '').trim(), `${name}, Info: jetzige Absicht fehlt`);
      if (u === start.battle!.enemies[0]) await p.screenshot({ path: `${S}/boss-${tag}-${ids[0]}.png` });
      await p.locator('.info .x').evaluate((e: HTMLElement) => e.click());
    }
    is((await saved()) === before, `${name}: Ansehen ändert den Spielstand`);

    if (start.battle!.facing) {
      const number = () => p.locator('.unit[data-def$=linke_klaue] .tag .main b').innerText().then(Number), energy = await p.locator('.energy b').innerText();
      await press('.gaze [data-to=right]'); const back = await number(); await press('.gaze [data-to=left]'); const front = await number();
      is(back - front === 4, `${name}: Drehen ändert die Zahl nicht (${back} → ${front})`);
      is((await p.locator('.energy b').innerText()) === energy, `${name}: Drehen kostet Energie`);
      await quiet('.battle', ids, `${name}, nach dem Drehen`);
    }
    if (ids.length === 2 && enemyById[ids[0]!]!.oath) {
      is(!(await p.locator('.st-oath').count()), `${name}: Eid schon zu Beginn sichtbar`);
      // Einer steht kurz vor dem Fall, ein Treffer genügt.
      await load(fight(act, ids, (r) => { const u = r.battle!.enemies[0]!; u.hp = 1; u.block = 0; })); await p.locator('.battle').waitFor();
      await press('[data-key=held-nyra]'); await press('[data-skill=nyra_cut]'); await p.locator('[data-uid=e0]').evaluate((e: HTMLElement) => e.click()); await p.waitForTimeout(700);
      is((await p.locator('.st-oath.st-due').count()) === 1, `${name}: der Eid erscheint nicht, wenn er greift`);
      await quiet('.battle', ids, `${name}, nach dem Fall`);
    }
  }

  // Handbuch: Bosse nur mit Namen und LP, alle anderen wie gehabt.
  await load(run(0, groups[0]!.ids)); await press('[aria-label="Pause und Einstellungen"]'); await press('.sheet >> text=Handbuch'); await press('.book [role=tab] >> text=Gegner');
  for (const e of enemies) {
    const a = p.locator('.foes article').filter({ has: p.getByRole('heading', { name: e.name, exact: true }) });
    is((await a.count()) === 1, `Handbuch: ${e.name} fehlt`);
    is((await a.locator('.pattern li').count()) === (e.tier === 'boss' ? 0 : e.script.length), `Handbuch: ${e.name} mit falschem Muster`);
    if (e.tier === 'boss') await quiet(`.foes article:has(h2:text-is("${e.name}"))`, [e.id], `Handbuch, ${e.name}`);
  }
  await p.locator('.foes article').filter({ hasText: 'Boss' }).first().scrollIntoViewIfNeeded(); await p.screenshot({ path: `${S}/boss-${tag}-handbuch.png` });

  // Der gerufene Wachposten ist kein Boss und bleibt erklärt.
  const caller = groups.find((g) => enemyById[g.ids[0]!]!.summon)!, guard = enemyById[caller.ids[0]!]!.summon!.unit;
  const called = fight(caller.act, caller.ids, (r) => { const u = r.battle!.enemies[0]!; u.hp = Math.floor(u.maxHp * 0.6); });
  await load(called); await p.locator('.battle').waitFor();
  for (let i = 0; i < 4 && !(await p.locator(`.unit[data-def=${guard.id}]`).count()); i++) { await press('[data-key=ende]'); await p.waitForTimeout(1500); }
  const post = p.locator(`.unit[data-def=${guard.id}]`).first();
  if (await post.count()) { await post.evaluate((e: HTMLElement) => e.click()); await p.waitForTimeout(150); is((await p.locator('.info.open').innerText()).includes(moveText(guard.script[0]!)), 'Wachposten wird nicht mehr erklärt'); } else bad('Wachposten kam nicht');
  await c.close();
}));
await b.close();
console.log(`Bosse, ${groups.length} Begegnungen, Probleme:`, problems.length ? `\n  ${[...new Set(problems)].join('\n  ')}` : 'keine');
process.exitCode = problems.length ? 1 : 0;
