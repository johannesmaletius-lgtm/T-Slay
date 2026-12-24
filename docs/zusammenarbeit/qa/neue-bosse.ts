/**
 * Die fünf Bosse aus P20 im Browser: Brut von 0 bis 64, Hypnose angekündigt und aktiv, gestapelte Wunden, Wiederkehr, reine Fläche.
 * Prüft, dass alles ins Bild passt, sich antippen lässt und die Zahlen auf dem Schirm mit den Regeln übereinstimmen.
 *   npm run build && npm run preview -- --port 5199
 *   PORT=5199 SHOTS=/tmp npx vite-node docs/zusammenarbeit/qa/neue-bosse.ts 1440x900 390x664 667x375
 */
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { alive, endRound, forecast } from '../../../src/core/battle';
import type { BattleState } from '../../../src/core/types';
import * as R from '../../../src/core/run';
import { loadRun, serializeRun } from '../../../src/core/save';
const { chromium } = createRequire(import.meta.url)('playwright');
const S = process.env.SHOTS ?? tmpdir(), sizes = process.argv.slice(2).map((x) => x.split('x').map(Number) as [number, number]);
const b = await chromium.launch(), problems: string[] = [];

/** Bosskampf in Runde `round`, die Helden sind bis dahin heil geblieben. */
function at(act: number, id: string, round: number, change?: (s: BattleState) => void): R.RunState {
  const r = { ...R.newRun({ seed: 'neu', mode: 'expedition' as const }), act, bossEncounter: [id] };
  r.map = R.expeditionMap(r.seed, act);
  const first = r.map.nodes.find((n) => n.layer === 0)!;
  first.type = 'boss';
  const next = structuredClone(R.enterNode(r, first.id));
  let s = next.battle!;
  while (s.round < round) { s.stats.energyByHero = { veyr: 6 }; s = endRound(s).state; s.heroes.forEach((h) => { h.hp = h.maxHp; }); }
  change?.(s);
  return { ...next, battle: s };
}
const brood = (s: BattleState) => alive(s.enemies).filter((e) => e.caller);

await Promise.all(sizes.map(async ([w, h]) => {
  const tag = `${w}x${h}`, touch = w < 900, c = await b.newContext({ viewport: { width: w, height: h }, ...(touch ? { hasTouch: true, isMobile: true } : {}) }), p = await c.newPage();
  const bad = (t: string) => { problems.push(`${tag} ${t}`); }, is = (ok: boolean, t: string) => { if (!ok) bad(t); };
  p.setDefaultTimeout(8000);
  p.on('pageerror', (e: Error) => bad('JS ' + e.message)); p.on('response', (r: any) => r.status() >= 400 && bad(`HTTP ${r.url()}`));
  const press = async (sel: string) => { const l = p.locator(sel).first(); if (touch) await l.tap(); else await l.click(); await p.waitForTimeout(350); };
  const now = async (): Promise<BattleState> => JSON.parse(await p.evaluate(() => localStorage.getItem('tslay.run')!)).battle;
  const load = async (r: R.RunState) => {
    const text = serializeRun(r);
    if (!loadRun(text)) throw new Error('Prüfstand wird nicht akzeptiert');
    await p.evaluate((s: string) => localStorage.setItem('tslay.run', s), text);
    await p.reload(); await p.waitForTimeout(250); await press('text=Weiterspielen'); await p.locator('.battle').waitFor(); await p.waitForTimeout(400);
  };
  const shot = (name: string) => p.screenshot({ path: `${S}/neu-${tag}-${name}.png` });
  /** Nichts ragt aus dem Bild, kein Schild liegt auf einem anderen, jeder Gegner ist an seiner Mitte antippbar. */
  const fits = async (at: string) => {
    for (const t of await p.evaluate(() => {
      const out: string[] = [], box = (e: Element) => e.getBoundingClientRect(), name = (e: Element) => (e.closest('.unit') as HTMLElement)?.dataset.uid ?? e.className;
      const seen = [...document.querySelectorAll<HTMLElement>('.stage .tag .main, .stage .tag small, .stage .plate .hp, .brood .unit')].filter((e) => box(e).width > 0 && getComputedStyle(e).visibility !== 'hidden');
      for (const e of seen) { const r = box(e); if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1) out.push(`${name(e)} ${e.className} ragt hinaus`); }
      const tags = [...document.querySelectorAll('.foes .tag .main')].filter((e) => box(e).width > 0);
      tags.forEach((a, i) => tags.slice(i + 1).forEach((c) => { const x = box(a), y = box(c); if (Math.min(x.right, y.right) - Math.max(x.left, y.left) > 2 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 2) out.push(`Absichten von ${name(a)} und ${name(c)} überlappen`); }));
      for (const e of document.querySelectorAll<HTMLElement>('.foes .unit:not(.down)')) { const r = box(e), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('.unit'); if (hit !== e) out.push(`${e.dataset.uid} ist nicht antippbar`); if (r.width < 32 || r.height < 40) out.push(`${e.dataset.uid} ist nur ${Math.round(r.width)}×${Math.round(r.height)} groß`); }
      if (document.documentElement.scrollWidth > innerWidth + 1) out.push('Seite scrollt seitlich');
      return [...new Set(out)];
    })) bad(`${at}: ${t}`);
  };
  /** Die Zahl über jedem Helden ist genau das, was die Regeln vorhersagen. */
  const honest = async (at: string) => {
    const s = await now(), f = forecast(s);
    for (const x of alive(s.heroes)) {
      const text = (await p.locator(`.unit.hero[data-uid=${x.uid}] .tag .main`).allInnerTexts()).join('').trim();
      const want = f[x.uid]!.dies ? 'fällt' : f[x.uid]!.loss ? `−${f[x.uid]!.loss}` : '';
      is(want ? text === want : !text.startsWith('−'), `${at}: ${x.name} zeigt „${text}“, die Regeln sagen „${want}“`);
    }
  };
  await p.goto(`http://localhost:${process.env.PORT ?? '5199'}/`);
  await p.evaluate(() => localStorage.setItem('tslay.meta', JSON.stringify({ fast: true, motion: false, sound: false, tutorialDone: true, wins: 4 })));

  // ---------- Gezeitenbrüter ----------
  for (const [round, n] of [[1, 2], [2, 2], [3, 4], [5, 8], [7, 16], [11, 64]] as const) {
    const r = at(0, 'brutmeister', round);
    if (brood(r.battle!).length !== n) throw new Error(`Runde ${round}: ${brood(r.battle!).length} statt ${n}`);
    await load(r); await fits(`Brut ${n}`); await honest(`Brut ${n}`); await shot(`brut-${round}-${n}`);
    const cards = p.locator('.brood .unit'), total = (await p.locator('.brood .pack').count()) ? (await p.locator('.brood .hp').allInnerTexts()).reduce((a: number, x: string) => a + Number(x.slice(1)), 0) : await cards.count();
    is(total === n, `Brut ${n}: der Schirm zeigt ${total}`);
    is((await p.locator('.unit[data-uid=e0] .tag .main b').count()) === 1, `Brut ${n}: Absicht des Bosses fehlt`);
    // Ein Treffer nimmt genau einen, egal ob einzeln oder in einer Karte.
    await press('[data-key=held-nyra]'); await press('[data-skill=nyra_cut]');
    if (n === 16) { await shot('brut-zielen'); is(/×\d+ → ×\d+/.test(await cards.first().locator('.chip').innerText()), 'die Karte zeigt nicht, wie viele nach dem Treffer bleiben'); }
    const target = await cards.first().getAttribute('data-uid');
    await press(`.brood [data-uid=${target}]`); await p.waitForTimeout(600);
    is(brood(await now()).length === n - 1, `Brut ${n}: nach einem Treffer sind es ${brood(await now()).length}`);
    await fits(`Brut ${n - 1}`);
  }
  await load(at(0, 'brutmeister', 6));
  await press('[data-key=ende]'); await p.waitForTimeout(900); await p.locator('.battle:not(.busy)').waitFor({ timeout: 15000 });
  is(brood(await now()).length === 16, 'die Verdopplung am Rundenende ergibt nicht 16'); await fits('nach der Verdopplung'); await honest('nach der Verdopplung');
  await load(at(0, 'brutmeister', 2, (s) => brood(s).forEach((e) => { e.hp = 0; e.intent = null; }))); await shot('brut-0'); await fits('ohne Brut');

  // ---------- Stimmweberin ----------
  await load(at(1, 'stimmweberin', 2)); await fits('Hypnose angekündigt'); await honest('Hypnose angekündigt'); await shot('hypnose-ansage');
  const tagText = await p.locator('.unit[data-uid=e0] .tag').innerText();
  is(/Veyr/.test(tagText) && /bricht bei 12 LP/.test(tagText), `Hypnose nennt Ziel oder Schwelle nicht: ${tagText}`);
  await load(at(1, 'stimmweberin', 3)); await fits('Hypnose aktiv'); await honest('Hypnose aktiv');
  const x = (await now()).hypnosis!;
  await press('[data-key=held-veyr]'); await shot('hypnose-aktiv');
  is((await p.locator('.skill.off .lock').allInnerTexts()).every((t: string) => t === 'gelenkt') && (await p.locator('.skill.off').count()) === 3, 'Fähigkeiten des Gelenkten sind nicht alle gesperrt');
  is((await p.locator('.unit.held .forced').innerText()).startsWith(`${x.damage} →`), 'der erzwungene Schlag steht nicht über dem Helden');
  await press('[data-key=held-sera]'); await press('[data-skill=sera_clean]'); await shot('hypnose-reinigen'); await press('.unit[data-uid=veyr]'); await p.waitForTimeout(500);
  is(!(await now()).hypnosis && !(await p.locator('.unit.held').count()), 'Reinigen befreit nicht');
  await load(at(1, 'stimmweberin', 3)); await press('[data-key=ende]'); await p.locator('.battle:not(.busy)').waitFor({ timeout: 15000 });
  is(!(await now()).hypnosis && (await now()).round === 4, 'der Einfluss endet nicht nach einer Runde');

  // ---------- Glasstachel ----------
  await load(at(1, 'glasstachel', 2, (s) => { s.heroes[0]!.wound = 4; s.heroes[1]!.wound = 2; })); await fits('Wunden'); await honest('Wunden'); await shot('wunden');
  is((await p.locator('.unit[data-uid=kael] .st-wound').innerText()).trim() === '4' && /noch 4 Runden/.test((await p.locator('.unit[data-uid=kael] .st-wound').getAttribute('title')) ?? ''), 'die Wunde nennt ihre Dauer nicht');
  is(!(await p.locator('.arena img').count()), 'Glasstachel steht vor dem Bild des Wüstenschattens');

  // ---------- Eisenphönix ----------
  await load(at(2, 'eisenphoenix', 1, (s) => { s.enemies[0]!.hp = 3; s.enemies[0]!.block = 0; })); await shot('phoenix-vorher');
  await press('[data-key=held-nyra]'); await press('[data-skill=nyra_cut]');
  is(!/besiegt|steht wieder auf|Form/i.test(await p.locator('.unit[data-uid=e0]').innerText()), 'die Vorschau verspricht oder verrät etwas über den ersten Fall');
  await press('.unit[data-uid=e0]'); await p.waitForTimeout(1500);
  const e = (await now()).enemies[0]!;
  is(!!e.reborn && (await p.locator('.unit[data-uid=e0] .hp').innerText()) === `${e.maxHp}/${e.maxHp}` && (await p.locator('.unit[data-uid=e0].reborn:not(.down)').count()) === 1, 'die zweite Form steht nicht mit vollen LP da');
  await fits('Wiederkehr'); await shot('phoenix-nachher');

  // ---------- Druckorakel ----------
  await load(at(2, 'druckorakel', 1)); await fits('Druckorakel'); await honest('Druckorakel'); await shot('orakel');
  is(/alle/.test(await p.locator('.unit[data-uid=e0] .tag').innerText()), 'Druckorakel nennt nicht alle als Ziel');
  await c.close();
}));
await b.close();
console.log('Neue Bosse, Probleme:', problems.length ? `\n  ${[...new Set(problems)].join('\n  ')}` : 'keine');
process.exitCode = problems.length ? 1 : 0;
