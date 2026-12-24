/**
 * Spielt einen ganzen Run mit echten Klicks und vergleicht nach jedem Klick den Spielstand mit der Regel-Engine.
 * Braucht Playwright (nicht Teil des Projekts) und einen laufenden Server mit dem fertigen Build:
 *   npm run build && npm run preview -- --port 5199
 *   PORT=5199 npx vite-node docs/zusammenarbeit/qa/ui-run.ts name 1440 900 31 7
 *   (Name, Breite, Höhe, Zufallszahl, Suchbreite des Bots). MODE=kurz spielt den kurzen Run, sonst Expedition. GRAD=10 spielt auf Härtegrad 10, TEAM=zahir,ilyan,talia,rask stellt dieses Team auf (vorn zuerst), SIEGE=0 sperrt die Neuen. Bilder landen in SHOTS oder im Temp-Ordner.
 */
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { applyStep, bestRound } from '../../../scripts/bot';
import { endRound, setFacing } from '../../../src/core/battle';
import { altById } from '../../../src/content/alternatives';
import { startTeam } from '../../../src/content/heroes';
import { loadRun } from '../../../src/core/save';
import type { RunState } from '../../../src/core/run';
const { chromium } = createRequire(import.meta.url)('playwright');
const S = (process.env.SHOTS ?? tmpdir()) + '/';
const [name, w, h, seed, width] = [process.argv[2]!, Number(process.argv[3]), Number(process.argv[4]), Number(process.argv[5]), Number(process.argv[6] ?? 7)];
const problems: string[] = [];
const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: w, height: h }, ...(w < 900 ? { hasTouch: true, isMobile: true } : {}) });
const wins = Number(process.env.SIEGE ?? 4), team = process.env.TEAM?.split(',') ?? startTeam;
await c.addInitScript(([s, unlocked, wins]: [number, number, number]) => { let x = s; Math.random = () => ((x = (x * 48271) % 2147483647) / 2147483647); if (!localStorage.getItem('tslay.meta')) localStorage.setItem('tslay.meta', JSON.stringify({ fast: true, sound: true, motion: true, tutorialDone: true, unlocked, wins })); }, [seed, Number(process.env.GRAD ?? 0), wins] as [number, number, number]);
const p = await c.newPage();
p.setDefaultTimeout(8000);
p.on('pageerror', (e: Error) => problems.push('JS ' + e.message)); p.on('console', (m: any) => m.type() === 'error' && problems.push('KONSOLE ' + m.text()));
p.on('response', (r: any) => r.status() >= 400 && problems.push(`HTTP ${r.status()} ${r.url()}`));
await p.goto('http://localhost:' + (process.env.PORT ?? '5199') + '/'); await p.waitForTimeout(800);
await p.screenshot({ path: `${S}e2e-${name}-00-title.png` });
if (process.env.MODE) await p.click(`[data-mode=${process.env.MODE}]`);
await p.click('text=Aufbrechen'); await p.waitForTimeout(500); await p.click('.welcome .later'); await p.waitForTimeout(500);
/** Namensschilder: Nichts ragt über das eigene Schild hinaus, kein Name wird gekürzt. */
/** Was gerade aufploppt, zählt nicht: Der Block-Wert ist dabei kurz größer als sein Platz. */
const plates = (): Promise<string[]> => p.evaluate(() => [...document.querySelectorAll('.unit:not(.down) .plate')].flatMap((x) => { const P = x.getBoundingClientRect(), n = x.querySelector('.name')!; return [...[...x.querySelectorAll('.name, .hp, .block, .st, .bar')].filter((e) => { const r = e.getBoundingClientRect(); return !e.getAnimations().length && r.width && (r.right > P.right + 1 || r.left < P.left - 1); }).map((e) => `Schild ${n.textContent}: ${e.className} steht über`), ...(n.scrollWidth > n.clientWidth + 1 ? [`Schild ${n.textContent}: Name gekürzt`] : [])]; }));
const read = async (): Promise<RunState | null> => { const t = await p.evaluate(() => localStorage.getItem('tslay.run')); if (!t) return null; const r = loadRun(t); if (!r) problems.push('Spielstand wird nicht akzeptiert'); return r; };
const used: Record<string, number> = {}; const seen = new Set<string>(); let shotN = 1, clicks = 0;
/** Techniktausch wird erst nach dem separaten Vergleich bestätigt; Verkauf bleibt doppelt gesichert. */
const sure = async () => { const swap = p.locator("dialog.swap-dialog[open] .swap-confirm"); if (await swap.count()) { await p.waitForTimeout(300); await swap.click(); } else { const c = p.locator(".card.sure"); if (await c.count()) await c.click(); } };
const shot = async (key: string) => { if (seen.has(key)) return; seen.add(key); await p.waitForTimeout(700); await p.screenshot({ path: `${S}e2e-${name}-${String(shotN++).padStart(2, '0')}-${key}.png` }); 
  const o = await p.evaluate(() => { const m = document.querySelector('main')!; const out: string[] = []; if (m.scrollWidth > m.clientWidth + 1) out.push(`quer ${m.scrollWidth}>${m.clientWidth}`); document.querySelectorAll('button.cta, .card, .deal, .choice, .skill, .pick').forEach((e) => { const r = e.getBoundingClientRect(); if (r.width && (r.right > innerWidth + 1 || r.left < -1)) out.push(`raus: ${e.className} ${Math.round(r.left)}-${Math.round(r.right)}`); }); return out; });
  if (o.length) problems.push(`${key}: ${o.slice(0, 3).join('; ')}`); };
for (const [i, id] of team.entries()) { await p.click(`.team-screen [data-slot="${i}"]`); await p.click(`[data-pick=${id}]`); }
await shot('teamwahl'); await p.waitForTimeout(450); await p.click('.team-screen .cta.main'); await p.waitForTimeout(350);
if ((await read())?.team.join() !== team.join()) problems.push(`falsches Team: ${(await read())?.team}`);
const t0 = Date.now(); let reloads = 0;
outer: for (let guard = 0; guard < 3000; guard++) {
  if (await p.locator('.end-screen').count()) { await shot('ende'); const m = await p.evaluate(() => JSON.parse(localStorage.getItem('tslay.meta')!)), won = !!(await p.locator('.end-screen.won').count()); if (m.wins !== wins + (won ? 1 : 0) || await p.evaluate(() => localStorage.getItem('tslay.run')) !== null) problems.push(`Ende falsch gezählt: ${m.wins}`); console.log(name, 'Ende:', await p.locator('.end-screen h1').innerText(), '|', (await p.locator('.stats').innerText()).replace(/\n/g, ' ')); break; }
  if (await p.locator('.thanks').count()) { await shot(`dank-${(await p.locator('.thanks h1').innerText()).toLowerCase()}`); await p.waitForTimeout(350); await p.click('.thanks .cta'); await p.waitForTimeout(350); continue; }
  const r = await read(); if (!r) { problems.push('kein Spielstand'); break; }
  if (await p.locator('.interlude').count()) { await shot(`welt${r.act + 1}`); await p.waitForTimeout(350); await p.click('.interlude .cta'); await p.waitForTimeout(350); continue; }
  switch (r.screen) {
    case 'map': {
      await shot(`karte${r.act + 1}`);
      const low = r.team.reduce((a, x) => a + r.hp[x]! / r.maxHp[x]!, 0) / 4;
      const open = await p.locator('.node.open').evaluateAll((l: Element[]) => l.map((e) => [e.getAttribute('data-node'), e.className]));
      const score = (cl: string) => cl.includes('elite') ? (low > .75 ? 5 : -5) : cl.includes('event') ? 3 : cl.includes('rest') ? (low < .6 ? 6 : 2) : cl.includes('shop') ? 4 : 1;
      open.sort((a: string[], z: string[]) => score(z[1]!) - score(a[1]!));
      await p.click(`[data-node="${open[0][0]}"]`); break;
    }
    case 'battle': {
      let s = r.battle!;
      await shot(`kampf${r.act + 1}-${r.battleTier}`);
      if (reloads < 3 && guard % 23 === 7) { reloads++; await p.reload(); await p.waitForTimeout(500); await p.click('text=Weiterspielen'); await p.waitForTimeout(500); }
      for (const x of await plates()) if (!problems.includes(x)) problems.push(x);
      const { plan, turn } = bestRound(s, width);
      if (turn) { await p.click(`.gaze [data-to=${turn}]`); s = setFacing(s, turn).state; clicks++; await p.waitForTimeout(60); }
      if (await p.locator('.sluice:visible').count()) await shot('schleuse-zu');
      for (const a of plan) {
        const gate = 'sluice' in a;
        const what = gate ? '.sluice' : 'item' in a ? `[data-item="${a.item}"]` : `[data-skill="${a.skillId}"]`, name_ = gate ? 'schleuse' : 'item' in a ? s.items![a.item]! : a.skillId;
        if (!gate) await p.click('item' in a ? '[data-key=beutel]' : `[data-key=held-${a.actorId}]`);
        await p.click(what);
        if ('item' in a) { used[name_] = (used[name_] ?? 0) + 1; await shot('beutel-im-kampf'); } else if (!gate && altById[name_]) used[name_] = (used[name_] ?? 0) + 1;
        if (gate) used[name_] = (used[name_] ?? 0) + 1; else if (a.targetId) await p.click(`[data-uid="${a.targetId}"]`); else await p.click(what);
        s = applyStep(s, a); clicks++;
        const now = await read();
        const same = now && (now.screen === 'battle' ? JSON.stringify(now.battle) === JSON.stringify(s) : s.phase !== 'player');
        if (!same) { problems.push(`Abweichung nach ${name_} (${r.battle!.enemies.map((e) => e.defId)}) Runde ${s.round}`); await p.screenshot({ path: `${S}e2e-${name}-abweichung.png` }); break outer; }
        if (clicks % 12) await p.locator('.battle').dispatchEvent('pointerdown').catch(() => {});
        await p.waitForFunction(() => !document.querySelector('.battle.busy'));
        if (gate) await shot('schleuse-offen');
        if (s.phase !== 'player') break;
      }
      if (s.phase !== 'player') { await p.waitForTimeout(80); break; }
      await p.click('.end .cta'); s = endRound(s).state; clicks++;
      if (clicks % 12) await p.locator('.battle').dispatchEvent('pointerdown').catch(() => {});
      await p.waitForFunction(() => !document.querySelector('.battle.busy'));
      const now = await read();
      if (now && now.screen === 'battle' && JSON.stringify(now.battle) !== JSON.stringify(s)) { problems.push('Abweichung nach Rundenende'); break outer; }
      break;
    }
    case 'reward': { const w = r.reward!; await shot(w.relics.length && !w.relicTaken ? 'beute-fund' : w.item ? 'beute-beutel' : w.mods ? 'beute-gravur' : 'beute'); const learn = p.locator('[data-skill-card]'); if (await learn.count()) await learn.first().click(), await sure(); else await p.click(await p.locator('.card:not([disabled])').count() ? '.card:not([disabled]) >> nth=0' : '.actions .cta'); break; }
    case 'contract': await shot(`segnung${r.act + 1}`); await p.click('.deal >> nth=0'); break;
    case 'learn': await shot('umlernen'); await p.click('.card >> nth=1'); await sure(); break;
    case 'rest': { await shot('lager'); const low = r.team.some((x) => r.hp[x]! / r.maxHp[x]! < 0.6); await p.click(`.card:not([disabled]) >> nth=${low ? 0 : guard % 2 ? 2 : 1}`).catch(() => p.click('.actions .cta')); break; }
    case 'shop': {
      await shot('karawane');
      // Alle Reiter ansehen und kaufen, was geht. Der gewählte Reiter muss nach dem Kauf offen bleiben.
      let bought = false;
      for (const id of ['finds', 'skills', 'supplies']) {
        await p.click(`[data-shelf=${id}]`); await shot(`karawane-${id}`);
        const fit = await p.evaluate(() => { const m = document.querySelector('main')!, seen = (q: string) => { const r = document.querySelector(q)!.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1; }; return { over: m.scrollHeight - m.clientHeight, foot: seen('.foot .cta') && seen('.foot .water') }; });
        if (!fit.foot) problems.push(`Markt ${id}: Wasser oder Weiterziehen nicht sichtbar`);
        if (w >= 1440 && h >= 900 && fit.over > 1) problems.push(`Markt ${id}: scrollt um ${fit.over} px`);
        const buy = p.locator('.card:visible:not([disabled])');
        if (!(await buy.count())) continue;
        await buy.first().click(); await sure(); await p.waitForTimeout(350); bought = true;
        if (await p.locator(`[data-shelf=${id}][aria-selected=true]`).count() !== 1) problems.push(`Reiter ${id} springt nach dem Kauf`);
        break;
      }
      if (!bought) await p.click('.actions .cta');
      break;
    }
    case 'event': await shot(r.eventChoice === null ? `ereignis-${r.eventId}` : `ausgang-${r.eventId}`); await p.click(r.eventChoice === null ? '.choice:not([disabled]) >> nth=0' : '.actions .cta'); break;
  }
  await p.waitForTimeout(r.screen === 'battle' && (await read())?.screen === 'battle' ? 40 : 350);
}
console.log(name, 'Neues benutzt:', JSON.stringify(used)); console.log(name, `${clicks} Kampfklicks, ${Math.round((Date.now() - t0) / 1000)} s, Probleme:`, problems.length ? [...new Set(problems)].join('\n  ') : 'keine');
await b.close();
