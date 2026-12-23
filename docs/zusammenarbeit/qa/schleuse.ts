/**
 * Prüft den Schleusenknopf im Kampf gegen den Gezeitenrichter mit Maus, Finger und Tastatur in sieben Größen.
 *   npm run build && npm run preview -- --port 5199
 *   PORT=5199 npx vite-node docs/zusammenarbeit/qa/schleuse.ts
 */
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { endRound, openSluice, sluiceInfo } from '../../../src/core/battle';
import * as R from '../../../src/core/run';
import { loadRun, serializeRun } from '../../../src/core/save';
const { chromium } = createRequire(import.meta.url)('playwright');
const S = (process.env.SHOTS ?? tmpdir()) + '/', url = `http://localhost:${process.env.PORT ?? '5199'}/`;

/** Vor dem Tor, dann warten, bis er die Flut lädt. */
let r = R.chooseContract(R.newRun({ seed: 'schleuse', contracts: true }), null);
const last = r.map.nodes.find((n) => n.next.includes('boss'))!;
r = R.enterNode({ ...r, bossEncounter: ['gezeitenrichter'], screen: 'map', pos: last.id, path: [last.id] }, 'boss');
let s = r.battle!;
while (!sluiceInfo(s)) { s = endRound(s).state; s.heroes.forEach((h) => { h.hp = h.maxHp; }); }
const save = (battle: typeof s) => serializeRun({ ...r, battle });
const want = JSON.stringify(openSluice(s).state);

const problems: string[] = [];
const b = await chromium.launch();
for (const [name, w, h, how] of [['gross', 1440, 900, 'maus'], ['mittel', 1400, 800, 'maus'], ['klein', 1100, 700, 'taste'], ['tablet', 820, 1180, 'finger'], ['handy', 390, 844, 'finger'], ['kurz', 360, 640, 'finger'], ['quer', 844, 390, 'finger']] as const) {
  for (const energy of [s.energy, 0]) {
    const c = await b.newContext({ viewport: { width: w, height: h }, ...(how === 'finger' ? { hasTouch: true, isMobile: true } : {}) });
    await c.addInitScript((run: string) => { if (!localStorage.getItem('tslay.run')) { localStorage.setItem('tslay.meta', JSON.stringify({ fast: true, sound: false, motion: false, tutorialDone: true })); localStorage.setItem('tslay.run', run); } }, save({ ...s, energy }));
    const p = await c.newPage();
    p.setDefaultTimeout(5000);
    p.on('pageerror', (e: Error) => problems.push(`${name}: JS ${e.message}`)); p.on('response', (x: any) => x.status() >= 400 && problems.push(`${name}: HTTP ${x.status()} ${x.url()}`));
    const now = async () => loadRun(await p.evaluate(() => localStorage.getItem('tslay.run')!))!.battle!;
    /** Auch gesperrte Knöpfe wirklich antippen: Playwright wartet sonst, bis sie frei sind. */
    const press = async (sel: string) => { if (how === 'finger') await p.tap(sel, { force: true }); else await p.click(sel, { force: true }); };
    await p.goto(url); await p.click('text=Weiterspielen'); await p.waitForSelector('.sluice:visible'); await p.waitForTimeout(500);
    if (!energy) {
      await press('.sluice');
      if (JSON.stringify(await now()) !== JSON.stringify({ ...s, energy })) problems.push(`${name}: ohne Energie ändert sich etwas`);
      if (!(await p.locator('.hint').innerText()).trim()) problems.push(`${name}: ohne Energie fehlt der Grund`);
      await c.close(); continue;
    }
    await p.screenshot({ path: `${S}schleuse-${name}-zu.png` });
    const look = await p.evaluate(() => {
      const box = (q: string) => document.querySelector(q)!.getBoundingClientRect(), hit = (a: DOMRect, z: DOMRect) => a.left < z.right && z.left < a.right && a.top < z.bottom && z.top < a.bottom;
      const k = box('.sluice'), out: string[] = [];
      if (k.width < 44 || k.height < 44) out.push(`zu klein ${k.width}×${k.height}`);
      if (k.left < 0 || k.right > innerWidth || k.top < 0) out.push('ragt aus dem Bild');
      for (const q of ['.unit.enemy .tag .main', '.unit.enemy .tag small', '.unit.enemy .plate', '.top .right', '.gaze']) if (document.querySelector(q) && hit(k, box(q))) out.push(`verdeckt ${q}`);
      const u = box('.unit.enemy'), at = document.elementFromPoint(u.left + u.width / 2, u.top + u.height / 2);
      if (!at?.closest('.unit.enemy')) out.push('Boss nicht antippbar');
      return out;
    });
    problems.push(...look.map((x: string) => `${name}: ${x}`));
    if (how === 'taste') await p.keyboard.press('s'); else await press('.sluice');
    await p.waitForFunction(() => !document.querySelector('.battle.busy'));
    if (JSON.stringify(await now()) !== want) problems.push(`${name}: Stand weicht von der Regel ab`);
    await press('.sluice');
    if (JSON.stringify(await now()) !== want) problems.push(`${name}: zweites Öffnen ändert etwas`);
    await p.reload(); await p.click('text=Weiterspielen'); await p.waitForSelector('.sluice.used:visible'); await p.waitForTimeout(400);
    await p.screenshot({ path: `${S}schleuse-${name}-offen.png` });
    await p.click('.end .cta'); await p.waitForFunction(() => !document.querySelector('.battle.busy'));
    if (await p.locator('.sluice:visible').count()) problems.push(`${name}: Schleuse bleibt nach der Ladung sichtbar`);
    if (!(await p.locator('.unit.enemy .tag').innerText()).includes(String(sluiceInfo(s)!.to))) problems.push(`${name}: die Welle zeigt nicht ${sluiceInfo(s)!.to}`);
    await c.close();
  }
}
await b.close();
console.log('Schleuse, Probleme:', problems.length ? `\n  ${problems.join('\n  ')}` : 'keine');
