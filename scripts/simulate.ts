/** npm run sim -- [Läufe] [klug|mittel|zufall] [Härtegrad] [kurz|expedition] [Team mit Komma, „alle“ oder - für das Startteam] [ab Lauf] */
import { playRun, type BotKind } from './bot';
import { coopFoes, type RunMode } from '../src/core/run';
import { heroes } from '../src/content/heroes';
import { worlds } from '../src/content/worlds';
import { enemyById } from '../src/content/enemies';
import type { Move } from '../src/core/types';

// Stellschrauben für Versuche: DMG=1.3,1.4,1.5 HP=1,1,0.9 npm run sim
const knob = (name: string) => (process.env[name] ?? '1,1,1').split(',').map(Number);
const DMG = knob('DMG'), HP = knob('HP');
/** Siege vor dem Aufbruch, davon hängen die offenen Funde ab: KNOWN=20 npm run sim */
const KNOWN = Number(process.env['KNOWN'] ?? 0);
worlds.forEach((w, i) => {
  for (const id of new Set([...Object.values(w.encounters), w.expedition.mid, w.expedition.late].flat(2))) {
    const e = enemyById[id]!;
    e.maxHp = Math.round(e.maxHp * HP[i]!);
    for (const script of [e.script, e.script2, e.scriptAlone]) script?.forEach((m: Move) => { if (m.kind === 'attack' || m.kind === 'sweep') m.damage = Math.round(m.damage * DMG[i]!); });
  }
});

// Zu zweit: DUO=1 nimmt die Werte des Spiels, DUO=1.2:2,1.2:2,1.15:3 setzt LP-Faktor und Schaden je Welt.
const duo = process.env['DUO'];
if (duo?.includes(':')) duo.split(',').forEach((x, i) => { const [hp, damage] = x.split(':').map(Number); for (const list of Object.values(coopFoes)) list[i] = { hp: hp!, damage: damage! }; });

const runs = Number(process.argv[2] ?? 60), kind = (process.argv[3] ?? 'klug') as BotKind, diff = Number(process.argv[4] ?? 0), mode = (process.argv[5] ?? 'kurz') as RunMode, who = (process.argv[6] ?? '-').replace(/^-$/, ''), from = Number(process.argv[7] ?? 0);
// „alle“ geht reihum durch die 70 Teams.
const ids = heroes.map((h) => h.id), every = ids.flatMap((a, i) => ids.slice(i + 1).flatMap((b, j) => ids.slice(i + j + 2).flatMap((c, k) => ids.slice(i + j + k + 3).map((d) => [a, b, c, d]))));
const teamOf = (i: number) => (who === 'alle' ? every[(i * 29) % every.length] : who ? who.split(',') : undefined);
const byHero: Record<string, [won: number, runs: number]> = {};
const enc: Record<string, { n: number; lost: number; rounds: number; hp: number }> = {};
const energy: Record<string, number> = {}, uses: Record<string, number> = {};
const deaths: Record<string, number> = {};
let won = 0;
const reached = [0, 0, 0];
const t0 = Date.now();
for (let i = from; i < from + runs; i++) {
  const r = playRun(`sim-${i}`, kind, diff, (run, end) => {
    const k = `${run.act + 1} ${run.battleTier!.padEnd(6)} ${end.enemies.map((e) => e.defId).join('+')}`;
    const e = (enc[k] ??= { n: 0, lost: 0, rounds: 0, hp: 0 });
    e.n++; e.rounds += end.round; e.hp += end.stats.hpLost;
    if (end.phase === 'lost') { e.lost++; deaths[k] = (deaths[k] ?? 0) + 1; }
  }, undefined, true, mode, teamOf(i), KNOWN, !!duo);
  for (let a = 0; a <= r.act; a++) reached[a]!++;
  if (r.screen === 'won') won++;
  for (const id of r.team) { const h = (byHero[id] ??= [0, 0]); h[1]++; if (r.screen === 'won') h[0]++; }
  for (const [k, v] of Object.entries(r.stats.energyByHero)) energy[k] = (energy[k] ?? 0) + v;
  for (const [k, v] of Object.entries(r.stats.usesBySkill)) uses[k] = (uses[k] ?? 0) + v;
}
const pct = (o: Record<string, number>) => { const t = Object.values(o).reduce((a, b) => a + b, 0); return Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(100 * v / t).toFixed(0)}%`).join('  '); };
console.log(`${mode}, ${kind}, Härtegrad ${diff}: ${won}/${runs} gewonnen (${(100 * won / runs).toFixed(0)}%), Welten erreicht: ${reached.map((n, i) => `${worlds[i]!.name} ${n}`).join(', ')}  [${((Date.now() - t0) / runs).toFixed(0)} ms/Run]`);
for (const [k, e] of Object.entries(enc).sort()) console.log(`${k.padEnd(56)} n=${String(e.n).padStart(3)}  Runden ${(e.rounds / e.n).toFixed(1).padStart(4)}  LP-Verlust ${(e.hp / e.n).toFixed(0).padStart(3)}  verloren ${e.lost}`);
if (who === 'alle') console.log('Siege je Held:', Object.entries(byHero).map(([id, [w, n]]) => `${id} ${w}/${n}`).join('  '));
console.log('Energie:', pct(energy));
console.log('Skills: ', pct(uses));
