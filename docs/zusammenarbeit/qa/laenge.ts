/**
 * Vergleicht kurze und lange Runs mit denselben Seeds. Gibt eine Zeile JSON aus.
 *   npx vite-node docs/zusammenarbeit/qa/laenge.ts expedition klug 0 30
 *   (Modus, Bot, Härtegrad, Anzahl, erster Seed)
 * upEnd: verbesserte Fähigkeiten am Ende jeder Welt, vigor: Anteil der Karten „Zäher werden" an allen boons.
 */
import { playRun, type BotKind } from '../../../scripts/bot';
const [mode, kind, diff, n, off] = [process.argv[2] as 'kurz' | 'expedition', process.argv[3] as BotKind, Number(process.argv[4]), Number(process.argv[5]), Number(process.argv[6] ?? 0)];
const o = { mode, kind, diff, n, won: 0, reach: [0, 0, 0], fights: 0, rounds: 0, hp: 0, water: 0, upEnd: [[], [], []] as number[][], vigor: 0, boons: 0 };
for (let i = off; i < off + n; i++) {
  let act = 0, up = 0, last = '';
  const r = playRun(`paar-${i}`, kind, diff, undefined, (x) => {
    if (x.act !== act) { o.upEnd[act]!.push(up); act = x.act; }
    up = Object.keys(x.upgrades).length;
    const key = `${x.act}/${x.pos}/${x.stats.battles}/${x.restUsed.length}`;
    if (x.screen === 'reward' && x.reward!.boons.length && key !== last) { last = key; o.boons += x.reward!.boons.length; o.vigor += x.reward!.boons.filter((b) => b.kind === 'vigor').length; }
  }, true, mode);
  if (r.screen === 'won') { o.won++; o.upEnd[2]!.push(up); }
  for (let a = 0; a <= r.act; a++) o.reach[a]!++;
  o.fights += r.stats.battles; o.rounds += r.stats.rounds; o.hp += r.stats.hpLost; o.water += r.stats.waterEarned;
}
console.log(JSON.stringify(o));
