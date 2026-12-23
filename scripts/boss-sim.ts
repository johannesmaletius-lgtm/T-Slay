/**
 * npm run sim:boss -- [Läufe]
 * Vergleicht die beiden Bosse von Mareen mit denselben Teams: Bots spielen bis vor das Tor, ab dort läuft jeder Fall vom gleichen Stand.
 */
import { enemyById } from '../src/content/enemies';
import { endRound, openSluice } from '../src/core/battle';
import * as R from '../src/core/run';
import type { BattleState } from '../src/core/types';
import { bestRound, playRun, type BotKind } from './bot';

const runs = Number(process.argv[2] ?? 30), sluice = enemyById['gezeitenrichter']!.sluice!;

/** Die Stände kurz vor dem Boss. Wer vorher ausscheidet, zählt nicht. */
function arrivals(kind: BotKind): R.RunState[] {
  const out: R.RunState[] = [];
  class Arrived extends Error {}
  for (let i = 0; i < runs; i++) {
    try {
      playRun(`boss-${i}`, kind, 0, undefined, (r) => {
        if (r.screen === 'map' && r.act === 0 && R.availableNodes(r)[0] === 'boss') { out.push(r); throw new Arrived(); }
      }, true);
    } catch (e) { if (!(e instanceof Arrived)) throw e; }
  }
  return out;
}

type Use = 'nie' | 'klug' | 'immer' | 'nichts';
const shut = (s: BattleState): BattleState => ({ ...s, defs: Object.fromEntries(Object.entries(s.defs).map(([k, d]) => { const { sluice: _drop, ...rest } = d; return [k, rest]; })) });

/** `nichts`: In der Laderunde tut niemand etwas. */
function fight(start: R.RunState, boss: string, use: Use, width: number, hp = 1): { won: boolean; loss: number; rounds: number; opened: number; broken: number; charges: number } {
  const ready = { ...start, bossEncounter: [boss], hp: Object.fromEntries(Object.entries(start.hp).map(([k, v]) => [k, Math.max(1, Math.round(v * hp))])) };
  let s = R.enterNode(ready, 'boss').battle!, opened = 0, broken = 0, charges = 0;
  if (use === 'nie') s = shut(s);
  for (let guard = 0; s.phase === 'player' && guard < 60; guard++) {
    const loading = s.enemies[0]!.intent?.kind === 'charge';
    if (use === 'immer') { const o = openSluice(s); if (o.ok) { s = o.state; opened++; } }
    if (use === 'nichts' && loading) s = endRound(s).state;
    else { const b = bestRound(s, width); if (b.plan.some((x) => 'sluice' in x)) opened++; s = b.end; }
    if (loading && s.phase === 'player') { charges++; if (s.enemies[0]!.intent?.kind !== 'sweep') broken++; }
  }
  return { won: s.phase === 'won', loss: s.stats.hpLost, rounds: s.round, opened, broken, charges };
}

function report(label: string, list: ReturnType<typeof fight>[]): void {
  const avg = (f: (x: (typeof list)[number]) => number) => (list.reduce((a, x) => a + f(x), 0) / list.length).toFixed(1).padStart(5);
  const charges = list.reduce((a, x) => a + x.charges, 0) || 1;
  console.log(`${label.padEnd(34)} Siege ${String(list.filter((x) => x.won).length).padStart(3)}/${list.length}  LP-Verlust ${avg((x) => x.loss)}  Runden ${avg((x) => x.rounds)}  geöffnet ${avg((x) => x.opened)}  gebrochen ${Math.round((100 * list.reduce((a, x) => a + x.broken, 0)) / charges)} %`);
}

for (const [kind, width] of [['klug', 7], ['mittel', 1]] as const) {
  const from = arrivals(kind);
  console.log(`\n${kind}: ${from.length} von ${runs} Teams stehen vor dem Boss`);
  for (const hp of [1, 0.6]) {
    console.log(hp === 1 ? 'LP wie angekommen' : 'mit 60 % dieser LP');
    report('Schildkommandant', from.map((r) => fight(r, 'schildkommandant', 'klug', width, hp)));
    for (const use of ['nie', 'nichts'] as const) report(`Gezeitenrichter, Schleuse ${use}`, from.map((r) => fight(r, 'gezeitenrichter', use, width, hp)));
    for (const less of [2, 3, 5]) for (const use of ['klug', 'immer'] as const) {
      sluice.less = less;
      report(`Gezeitenrichter, −${less} ${use}`, from.map((r) => fight(r, 'gezeitenrichter', use, width, hp)));
    }
    sluice.less = 3;
  }
}
