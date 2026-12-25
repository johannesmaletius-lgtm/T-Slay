/**
 * Klickt die ganze Einführung durch und prüft, dass weder Spielstand noch Fortschritt sich ändern.
 * Braucht Playwright (nicht Teil des Projekts) und einen laufenden Server mit dem fertigen Build:
 *   npm run build && npm run preview -- --port 5199
 *   PORT=5199 SHOTS=/tmp npx vite-node docs/zusammenarbeit/qa/einfuehrung.ts 1440x900 390x664
 */
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { steps } from '../../../src/content/training';
import * as R from '../../../src/core/run';
import { serializeRun } from '../../../src/core/save';
const { chromium } = createRequire(import.meta.url)('playwright');
const URL_ = `http://localhost:${process.env.PORT ?? '5199'}/`, S = process.env.SHOTS ?? tmpdir();
const sizes = process.argv.slice(2).map((x) => x.split('x').map(Number) as [number, number]);
const b = await chromium.launch(), problems: string[] = [];
const saved = R.newRun({ seed: 'unberührt', mode: 'expedition' });

await Promise.all(sizes.map(async ([w, h]) => {
  const tag = `${w}x${h}`, touch = w < 900;
  const bad = (t: string) => { problems.push(`${tag} ${t}`); };
  const is = (ok: boolean, t: string) => { if (!ok) bad(t); };
  const page = async (store: Record<string, string>) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, ...(touch ? { hasTouch: true, isMobile: true } : {}) }), p = await c.newPage();
    p.setDefaultTimeout(6000);
    p.on('pageerror', (e: Error) => bad('JS ' + e.message)); p.on('response', (r: any) => r.status() >= 400 && bad(`HTTP ${r.url()}`));
    await p.goto(URL_);
    await p.evaluate((s: Record<string, string>) => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, store);
    await p.reload(); await p.waitForTimeout(400);
    return p;
  };
  const get = (p: any, k: string): Promise<string | null> => p.evaluate((x: string) => localStorage.getItem(x), k);
  const say = (p: any): Promise<string> => p.locator('.coach .say').innerText();
  const state = (p: any): Promise<string> => p.locator('.training').getAttribute('data-state');
  const idle = async (p: any) => { await p.waitForTimeout(80); await p.waitForFunction(() => !document.querySelector('.battle.busy')); };
  /** Nichts läuft über den Rand, kein Knopf liegt verdeckt oder außerhalb. */
  const layout = async (p: any, at: string) => { for (const x of await p.evaluate(() => {
    const out: string[] = [], m = document.querySelector('main')!, W = innerWidth, H = innerHeight;
    if (m.scrollWidth > m.clientWidth + 1) out.push(`quer ${m.scrollWidth}>${m.clientWidth}`);
    if (document.querySelector('.battle') && m.scrollHeight > m.clientHeight + 1) out.push(`hoch ${m.scrollHeight}>${m.clientHeight}`);
    document.querySelectorAll('.coach button, .coach .say, .coach h2, .battle .hud button').forEach((e) => { const r = e.getBoundingClientRect(); if (r.width && (r.left < -1 || r.right > W + 1 || r.top < -1 || r.bottom > H + 1)) out.push(`außerhalb: ${e.textContent!.slice(0, 24)}`); if (e.scrollWidth > e.clientWidth + 1 && e.matches('.coach *')) out.push(`abgeschnitten: ${e.textContent!.slice(0, 24)}`); });
    document.querySelectorAll('.unit:not(.down) .plate').forEach((x) => { const P = x.getBoundingClientRect(); x.querySelectorAll('.name,.hp,.block,.st').forEach((y) => { const r = y.getBoundingClientRect(); if (r.width && (r.right > P.right + 1 || r.left < P.left - 1)) out.push(`Schild: ${y.textContent}`); }); });
    document.querySelectorAll('.unit:not(.down) .body').forEach((x) => { const r = x.getBoundingClientRect(); if (r.height < 40) out.push(`Figur nur ${Math.round(r.height)} px hoch`); });
    const c = document.querySelector('.coach')?.getBoundingClientRect();
    if (c) document.querySelectorAll('.unit:not(.down) .tag .main').forEach((x) => { const r = x.getBoundingClientRect(); if (r.width && r.top < c.bottom - 1) out.push('Absicht unter Rovans Leiste'); });
    return [...new Set(out)];
  })) bad(`${at}: ${x}`); };
  /** `force`: Gesperrte Fähigkeiten lassen sich im Erklärmodus antippen, Playwright wartet sonst auf ihre Freigabe. */
  const press = async (p: any, sel: string, force = false) => { const l = p.locator(sel).first(); if (touch) await l.tap({ force }); else await l.click({ force }); await p.waitForTimeout(60); };

  // ---------- Erster Start: alles lösen ----------
  const solveAll = async () => {
  const p = await page({ 'tslay.meta': JSON.stringify({ fast: true, sound: false, motion: false }) });
  await press(p, 'text=Aufbrechen');
  if (!(await p.locator('.welcome').count())) { bad('Begrüßung fehlt'); return; }
  await p.waitForTimeout(500); await layout(p, 'Begrüßung'); await p.screenshot({ path: `${S}/einf-${tag}-00.png` });
  is((await get(p, 'tslay.run')) === null, 'schon vor der Einführung ein Spielstand');
  await press(p, '.welcome .cta');
  for (const [i, step] of steps.entries()) {
    await p.waitForTimeout(350);
    is((await p.locator('.training').getAttribute('data-step')) === step.id, `${step.id}: falscher Schritt`);
    is((await say(p)) === step.text, `${step.id}: falscher Text`);
    is((await state(p)) === 'open', `${step.id}: gleich gelöst`);
    await layout(p, step.id); await p.screenshot({ path: `${S}/einf-${tag}-${String(i + 1).padStart(2, '0')}-${step.id}.png` });
    if (step.kind === 'battle') {
      if (step.solution === 'inspect') await press(p, '.unit.enemy');
      else if (step.solution === 'help') {
        await press(p, '.coach .help-toggle');
        const energy = await p.locator('.energy b').innerText();
        await press(p, '[data-skill=kael_cover]', true);
        is(/Noch 1 Runde Pause/.test(await p.locator('.context-help').innerText()), 'Hilfe nennt die Pause nicht');
        await p.screenshot({ path: `${S}/einf-${tag}-05-hilfe-offen.png` });
        await press(p, '.context-help .cta');
        is(energy === await p.locator('.energy b').innerText(), 'Hilfe hat Energie gekostet');
      } else for (const m of step.solution) {
        if (m === 'end') { await press(p, '[data-key=ende]'); await idle(p); continue; }
        await press(p, `[data-key=held-${m.skill.split('_')[0]}]`); await press(p, `[data-skill=${m.skill}]`);
        if (step.id === 'schutz' && m.skill === 'kael_cover') { await layout(p, 'Zielwahl'); await p.screenshot({ path: `${S}/einf-${tag}-02-zielwahl.png` }); }
        await press(p, `[data-uid=${m.at}]`); await idle(p);
      }
    } else if (step.id === 'karte') await press(p, '.node.open');
    else if (step.id === 'belohnung') await press(p, '[data-boon]');
    else if (step.id === 'fund') { await press(p, '[data-relic]'); await p.waitForTimeout(420); await press(p, '[data-mod]'); }
    else if (step.id === 'markt') { if (await p.locator('[data-shelf]:visible').count()) await layout(p, 'Markt'); await press(p, '.market-goods:visible .card:not(:disabled)'); if (await p.locator('dialog.swap-dialog[open]').count()) { await p.waitForTimeout(300); await press(p, '.swap-confirm'); } else if (await p.locator('.card.sure').count()) await press(p, '.card.sure'); }
    else if (step.id === 'lager') await press(p, '.station-rest .card');
    else await press(p, '[data-contract]');
    await p.waitForTimeout(150);
    is((await state(p)) === 'done', `${step.id}: nicht als gelöst erkannt`);
    await layout(p, `${step.id} gelöst`);
    if (i === 3 || i === 10) await p.screenshot({ path: `${S}/einf-${tag}-${String(i + 1).padStart(2, '0')}-${step.id}-fertig.png` });
    await press(p, '.coach .next');
  }
  await p.waitForTimeout(500); await layout(p, 'Abschied'); await p.screenshot({ path: `${S}/einf-${tag}-13-abschied.png` });
  const meta = JSON.parse((await get(p, 'tslay.meta'))!);
  is(meta.tutorialDone === true, 'nicht als erledigt gemerkt');
  is(!meta.runs && !meta.wins && !meta.unlocked && !(meta.met ?? []).length, 'Fortschritt verändert');
  is((await get(p, 'tslay.run')) === null, 'die Einführung hat einen Spielstand angelegt');
  await press(p, '.welcome [data-start=expedition]'); await p.waitForTimeout(500);
  is((await get(p, 'tslay.run')) === null, 'die Teamwahl hat schon einen Run angelegt'); await layout(p, 'Teamwahl');
  await press(p, '.team-screen .cta.main'); await p.waitForTimeout(400);
  is(!!(await p.locator('.interlude').count()) && !!JSON.parse((await get(p, 'tslay.run'))!).offers, 'danach beginnt kein Run mit Segnung');
  await p.context().close();
  };

  // ---------- Mitten im Run aus der Pause ----------
  const fromPause = async () => {
  const text = serializeRun(saved), done = JSON.stringify({ runs: 3, wins: 1, unlocked: 1, tutorialDone: true, sound: false, music: true, fast: true, motion: false, illustrated: true, best: 0, met: [] });
  const q = await page({ 'tslay.run': text, 'tslay.meta': done });
  await press(q, 'text=Weiterspielen'); await q.waitForTimeout(450);
  await press(q, '[aria-label="Pause und Einstellungen"]'); await press(q, '.sheet >> text=Einführung'); await q.waitForTimeout(400);
  await press(q, '.welcome .cta'); await press(q, '.coach .next'); await q.waitForTimeout(300);
  // Verfehlen: zuschlagen statt schützen, dann neuer Anlauf.
  for (const [hero, skill, at] of [['nyra', 'nyra_flurry', 'e0'], ['kael', 'kael_breach', 'e0'], ['veyr', 'veyr_fragment', 'e0']]) { await press(q, `[data-key=held-${hero}]`); await press(q, `[data-skill=${skill}]`); await press(q, `[data-uid=${at}]`); await idle(q); }
  is((await state(q)) === 'missed', 'verfehlt wird nicht erkannt'); await layout(q, 'verfehlt'); await q.screenshot({ path: `${S}/einf-${tag}-14-verfehlt.png` });
  await press(q, '.coach .again'); await q.waitForTimeout(200);
  is((await state(q)) === 'open' && (await q.locator('.energy b').innerText()) === '4', 'neuer Anlauf setzt nicht zurück');
  // Schneller geht es nicht: Der Doppelklick-Schutz schluckt den zweiten Klick auf neuem Inhalt.
  for (let i = 0; i < 5; i++) { await press(q, '.coach .next'); await q.waitForTimeout(420); }
  is((await q.locator('.training').getAttribute('data-step')) === 'karte', 'Überspringen mit Weiter');
  await press(q, '.coach .prev'); await q.waitForTimeout(120);
  is((await q.locator('.training').getAttribute('data-step')) === 'ladung', 'Zurück');
  await press(q, '.coach .next'); await q.waitForTimeout(420);
  // Drehen und Einstellungen dürfen die Übung nicht gegen den echten Run tauschen.
  await q.setViewportSize({ width: h, height: w }); await q.waitForTimeout(250); await q.setViewportSize({ width: w, height: h }); await q.waitForTimeout(250);
  await press(q, '[aria-label="Pause und Einstellungen"]'); await press(q, '.switch >> text=Illustrierte Figuren'); await press(q, '.switch >> text=Illustrierte Figuren'); await press(q, '.sheet .x');
  is((await q.locator('.training').getAttribute('data-step')) === 'karte' && !!(await q.locator('.training .map').count()), 'Drehen oder Einstellungen verlassen die Übung');
  await press(q, '.coach .skip'); await q.waitForTimeout(450);
  is(!(await q.locator('.training').count()) && !!(await q.locator('.map.long').count()), 'kein Weg zurück in den Run');
  is((await get(q, 'tslay.run')) === text, 'Spielstand verändert'); is((await get(q, 'tslay.meta')) === done, 'Fortschritt verändert');
  await q.context().close();
  };

  // ---------- Überspringen beim ersten Start ----------
  const skipFirst = async () => {
  const o = await page({ 'tslay.meta': JSON.stringify({ fast: true, sound: false, motion: false }) });
  await press(o, 'text=Aufbrechen'); await o.waitForTimeout(300); await press(o, '.welcome .later'); await o.waitForTimeout(500); await press(o, '.team-screen .cta.main'); await o.waitForTimeout(400);
  is(!!(await o.locator('.interlude').count()) && !JSON.parse((await get(o, 'tslay.run'))!).offers && !JSON.parse((await get(o, 'tslay.meta'))!).tutorialDone, 'Überspringen startet nicht den bisherigen ersten Run');
  await o.context().close();
  };

  // ---------- Vor jedem neuen Run: Rovan steht immer vor der Teamwahl ----------
  const everyRun = async () => {
  const before = { runs: 3, wins: 1, unlocked: 1, tutorialDone: true, sound: false, fast: true, motion: false };
  const v = await page({ 'tslay.run': serializeRun(saved), 'tslay.meta': JSON.stringify(before) });
  const greet = async (at: string) => {
    await v.waitForTimeout(500);
    is(!!(await v.locator('.welcome').count()) && !(await v.locator('.team-screen').count()), `${at}: Rovan fehlt`);
    if (await v.locator('.welcome').count()) await press(v, '.welcome .later');
    await v.waitForTimeout(500);
    is(!!(await v.locator('.team-screen').count()), `${at}: Direkt aufbrechen führt nicht zur Teamwahl`);
  };
  const button = async (at: string) => is(await v.locator('.title-screen nav .cta.quiet', { hasText: 'Einführung' }).isVisible(), `${at}: Einführung ist kein eigener Knopf`);
  await button('Titel'); await layout(v, 'Titel'); await v.screenshot({ path: `${S}/einf-${tag}-titel.png` });
  await press(v, 'text=Neuer Run'); await v.waitForTimeout(300); await press(v, '.modal >> text=Neu beginnen'); await greet('Neuer Run');
  const meta = JSON.parse((await get(v, 'tslay.meta'))!);
  is(meta.runs === 3 && meta.wins === 1 && meta.unlocked === 1, 'Fortschritt verändert');
  await v.evaluate(() => localStorage.removeItem('tslay.run')); await v.reload(); await v.waitForTimeout(400);
  await button('Titel beim zweiten Mal'); await press(v, 'text=Aufbrechen'); await greet('Zweiter Aufbruch');
  // Ein verlorener Run, danach geht es vom Ergebnis aus weiter.
  await v.evaluate((x: string) => localStorage.setItem('tslay.run', x), serializeRun({ ...saved, offers: undefined, screen: 'lost' })); await v.reload(); await v.waitForTimeout(500);
  await press(v, '.end-screen >> text=Noch ein Run'); await greet('Noch ein Run');
  await press(v, '.team-screen .cta.main'); await v.waitForTimeout(400);
  is(!!(await v.locator('.interlude').count()) && JSON.parse((await get(v, 'tslay.run'))!).mode === 'expedition', 'Noch ein Run beginnt nicht in derselben Länge');
  await v.context().close();
  };
  await Promise.all([solveAll(), fromPause(), skipFirst(), everyRun()]);
  console.log(tag, 'fertig');
}));
await b.close();
console.log(problems.length ? 'Probleme:\n' + problems.join('\n') : 'Probleme: keine');
process.exitCode = problems.length ? 1 : 0;
