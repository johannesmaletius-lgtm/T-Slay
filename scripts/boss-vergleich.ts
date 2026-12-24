/**
 * npx vite-node scripts/boss-vergleich.ts -- [Läufe] [Härtegrad] [ab Lauf]
 * Vergleicht die drei Begegnungen jeder Welt vom selben Stand aus: Ein Testspieler spielt bis vor das Tor, von dort läuft jeder Kampf einmal.
 */
import { bossTitle, worlds } from '../src/content/worlds';
import * as R from '../src/core/run';
import { bestRound, playRun } from './bot';

const nums = process.argv.slice(2).filter((x) => /^\d+$/.test(x)).map(Number), [runs = 30, diff = 0, from = 0] = nums;
const doors: R.RunState[][] = worlds.map(() => []);
for (let i = from; i < from + runs; i++) playRun(`tor-${i}`, 'klug', diff, undefined, (r) => {
  if (r.screen === 'map' && R.availableNodes(r)[0] === 'boss' && doors[r.act]!.at(-1)?.seed !== r.seed) doors[r.act]!.push(structuredClone(r));
}, true, 'expedition');

console.log(`Härtegrad ${diff}, Läufe ${from} bis ${from + runs - 1}`);
worlds.forEach((w, act) => {
  for (const ids of w.encounters.boss) {
    let won = 0, loss = 0, fallen = 0, rounds = 0;
    for (const r of doors[act]!) {
      let s = R.enterNode({ ...r, bossEncounter: ids }, 'boss').battle!;
      for (let guard = 0; s.phase === 'player' && guard < 60; guard++) s = bestRound(s, 7).end;
      if (s.phase === 'won') won++;
      loss += s.stats.hpLost; fallen += s.heroes.filter((h) => h.hp <= 0).length; rounds += s.round;
    }
    const n = doors[act]!.length || 1, avg = (x: number) => (x / n).toFixed(1).padStart(5);
    console.log(`${w.name.padEnd(7)} ${bossTitle(ids).padEnd(22)} Siege ${String(won).padStart(3)}/${doors[act]!.length} (${Math.round((100 * won) / n)} %)  LP-Verlust ${avg(loss)}  gefallen ${avg(fallen)}  Runden ${avg(rounds)}`);
  }
});
