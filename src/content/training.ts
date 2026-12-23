/**
 * Die Einführung mit Rovan: dreizehn kurze Übungen in echten Kämpfen und auf echten Bildschirmen.
 * Alles hier ist reine Rechnung ohne Speicher. Der laufende Run, Siege und Freischaltungen bleiben unberührt.
 */
import { createBattle, endRound, forecast, setFacing, skillInfo, useSkill } from '../core/battle';
import * as R from '../core/run';
import type { RunState, Screen } from '../core/run';
import type { BattleState, EnemyDef, Flank } from '../core/types';
import { enemyById } from './enemies';
import { startTeam } from './heroes';

/** Was sich nicht am Kampf ablesen lässt: einen Gegner ansehen oder das Fragezeichen benutzen. */
export type Signal = 'inspect' | 'help';
type Move = { skill: string; at?: string } | { face: Flank } | 'end';

interface Base { id: string; title: string; text: string }
export interface BattleStep extends Base {
  kind: 'battle';
  /** Schritte mit demselben Kampf bauen aufeinander auf. */
  scene: 'gardist' | 'klippe' | 'flanke';
  /** Eine mögliche Lösung. Jede andere, die `done` erfüllt, zählt genauso. */
  solution: Move[] | Signal;
  /** Passt der Text zu einem Kampf, der auf eigenen Wegen hierher kam? */
  fits(s: BattleState): boolean;
  done(s: BattleState, from: number): boolean;
  praise(s: BattleState): string;
  miss?: string;
}
export interface RunStep extends Base {
  kind: 'run';
  start(): RunState;
  solution: ((r: RunState) => RunState)[];
  /** Bildschirme, die zur Übung gehören. Wer sie verlässt, geht zum nächsten Schritt. Fehlt es, gehört jeder dazu. */
  screens?: Screen[];
  /** Was nach einer Wahl zu sehen bleibt. */
  view?(r: RunState): RunState;
  done(r: RunState): boolean;
  praise: string;
}
export type Step = BattleStep | RunStep;

const foe = (id: string, over: Partial<EnemyDef>): EnemyDef => {
  const { id: own, name, tier, line } = enemyById[id]!;
  return { id: own, name, tier, line, maxHp: 24, script: [], ...over };
};
const scenes: Record<BattleStep['scene'], () => BattleState> = {
  gardist: () => {
    const { state } = createBattle({ seed: 1, team: startTeam, enemies: [foe('hofgardist', { script: [{ kind: 'attack', damage: 12 }, { kind: 'block', amount: 8 }, { kind: 'attack', damage: 9 }] })] });
    const it = state.enemies[0]!.intent;
    if (it?.kind === 'attack') it.targetId = 'sera';
    return state;
  },
  klippe: () => createBattle({ seed: 1, team: startTeam, enemies: [foe('klippenwaechter', { maxHp: 44, startBlock: 6, script: [{ kind: 'charge', threshold: 10 }, { kind: 'attack', damage: 26, pick: 'highest', heavy: true }, { kind: 'block', amount: 8 }] })] }).state,
  flanke: () => createBattle({ seed: 1, team: startTeam, enemies: [
    foe('wuestenschatten_linke_klaue', { maxHp: 85, flank: 'left', script: [{ kind: 'sweep', damage: 10 }] }),
    foe('wuestenschatten_rechte_klaue', { maxHp: 90, flank: 'right', script: [{ kind: 'rest' }] }),
  ] }).state,
};

const fresh = (more: Partial<RunState> = {}): RunState => ({ ...R.newRun({ seed: 'rovan', mode: 'kurz' }), ...more });
/** Betritt einen Ort dieser Art, ohne den Weg dorthin zu spielen. */
const visit = (type: 'shop' | 'rest', more: Partial<RunState> = {}): RunState => {
  const r = fresh(more), id = R.availableNodes(r)[0]!;
  r.map.nodes.find((n) => n.id === id)!.type = type;
  return R.enterNode(r, id);
};
const loot = (more: Partial<R.Reward>): RunState => fresh({ screen: 'reward', reward: { title: 'Gewonnen', water: 0, boons: [], relics: [], boonTaken: false, relicTaken: false, boss: false, ...more } });
const hurt = (): Record<string, number> => Object.fromEntries(Object.entries(fresh().maxHp).map(([id, hp]) => [id, Math.round(hp * 0.55)]));

const won = (s: BattleState): boolean => s.phase === 'won';
const sera = (s: BattleState) => s.heroes.find((h) => h.uid === 'sera')!;

export const steps: Step[] = [
  {
    id: 'absicht', kind: 'battle', scene: 'gardist', title: 'Erst schauen',
    text: 'Vier Leute, eine gemeinsame Kraft. Schaut zuerst, wen er treffen will: Die Linie führt zu Sera, 12 Schaden. Tippt ihn an.',
    solution: 'inspect', fits: () => true, done: () => false,
    praise: () => 'Das hat er vor. Kein Gegner überrascht euch, alles liegt offen.',
  },
  {
    id: 'schutz', kind: 'battle', scene: 'gardist', title: 'Sera schützen',
    text: 'Ihr teilt euch 4 Energie. Kaels Deckung gibt Sera Block, Veyrs Störsignal schwächt den Schlag. Sorgt dafür, dass sie nichts verliert.',
    solution: [{ skill: 'kael_cover', at: 'sera' }, { skill: 'veyr_disrupt', at: 'e0' }],
    fits: (s) => s.energy === 4,
    done: (s, from) => won(s) || (s.round === from && forecast(s)['sera']!.loss === 0),
    praise: (s) => (won(s) ? 'Auch gut. Wer fällt, schlägt nicht mehr zu.' : 'Gedeckt. Die Zahl über jedem Helden zeigt immer, was euch das Rundenende kostet.'),
    miss: 'Kein Problem. Die Zahl über Sera ist der Preis dieser Runde. Versucht es noch einmal.',
  },
  {
    id: 'marke', kind: 'battle', scene: 'gardist', title: 'Markieren',
    text: 'Noch 2 Energie. Nyras Nadelspur markiert ihn, der nächste Treffer macht mehr Schaden. Also erst markieren, dann Kaels Schildbrecher.',
    solution: [{ skill: 'nyra_trail', at: 'e0' }, { skill: 'kael_breach', at: 'e0' }],
    fits: (s) => s.energy === 2,
    done: (s, from) => won(s) || (s.round === from && s.enemies[0]!.maxHp - s.enemies[0]!.hp >= 11),
    praise: (s) => (s.skills['nyra_trail']?.usedRound === s.round ? 'Der Treffer auf die Marke machte 4 Schaden mehr. Die Reihenfolge macht den Unterschied.' : 'Auch gut. Mit einer Marke davor träfe der nächste Held noch härter.'),
    miss: 'Kein Problem. Erst Nadelspur, dann Schildbrecher. Versucht es noch einmal.',
  },
  {
    id: 'runde', kind: 'battle', scene: 'gardist', title: 'Runde beenden',
    text: 'Die Energie ist verbraucht. Beendet die Runde, dann ist er dran.',
    solution: ['end'],
    fits: (s) => s.energy === 0,
    done: (s, from) => won(s) || s.round > from,
    praise: (s) => `${sera(s).hp === sera(s).maxHp ? '12 angekündigt, nichts verloren. Ihr habt vorbereitet, nicht nur angegriffen.' : 'Überstanden.'} Block verfällt, die Energie ist wieder voll.`,
  },
  {
    id: 'hilfe', kind: 'battle', scene: 'gardist', title: 'Nachfragen',
    text: 'Deckung macht gerade Pause. Tippt oben auf das Fragezeichen, dann auf Deckung. Es wird nur erklärt, nichts ausgeführt.',
    solution: 'help', fits: (s) => skillInfo(s, 'kael_cover').lockedRounds > 0, done: () => false,
    praise: () => 'Das geht überall, auch bei Symbolen, Karten und Orten.',
  },
  {
    id: 'ladung', kind: 'battle', scene: 'klippe', title: 'Schlag brechen',
    text: 'Er holt weit aus. Verliert er in dieser Runde 10 LP, bricht der Schlag ab. Block zählt nicht, der muss zuerst weg.',
    solution: [{ skill: 'kael_breach', at: 'e0' }, { skill: 'nyra_flurry', at: 'e0' }],
    fits: () => true,
    done: (s, from) => won(s) || (s.round === from && s.enemies[0]!.intent?.kind === 'rest'),
    praise: () => 'Abgebrochen. So haltet ihr auch die großen Schläge der Bosse auf.',
    miss: 'Kein Problem. Schildbrecher nimmt ihm Block, danach zählt jeder Treffer. Versucht es noch einmal.',
  },
  {
    id: 'blick', kind: 'battle', scene: 'flanke', title: 'Blickrichtung',
    text: 'Die linke Klaue trifft alle. Wählt den linken Pfeil: Von dort erleidet jeder Held jetzt 4 Schaden weniger.',
    solution: [{ face: 'left' }],
    fits: () => true,
    done: (s, from) => won(s) || (s.round === from && s.facing === 'left'),
    praise: () => 'Genau. Wohin ihr schaut, schützt euch besser. Gezielte Aktionen können euch ebenfalls drehen.',
    miss: 'Schaut vor dem Rundenende zur gefährlicheren Seite. Versucht es noch einmal.',
  },
  {
    id: 'karte', kind: 'run', title: 'Der Weg',
    text: 'Helle Orte könnt ihr erreichen, am Ende wartet der Boss. Eliten sind schwer und bringen mehr. Wählt euren ersten Ort.',
    start: () => fresh(),
    solution: [(r) => R.enterNode(r, R.availableNodes(r)[0]!)],
    view: (r) => ({ ...r, screen: 'map', battle: null }),
    done: (r) => r.path.length > 0,
    praise: 'Zurück geht es nicht. Schaut also immer ein paar Orte voraus.',
  },
  {
    id: 'belohnung', kind: 'run', title: 'Belohnung', screens: ['reward'],
    text: 'Vergleicht Jetzt und Danach. Eine Verbesserung macht stärker. Ein Tausch gibt euch etwas anderes, nicht immer etwas Besseres.',
    start: () => loot({ boons: [{ kind: 'upgrade', id: 'kael_cover_a' }, { kind: 'upgrade', id: 'sera_pulse_a' }, { kind: 'skill', id: 'nyra_sandlaeuferin' }] }),
    solution: [(r) => R.takeBoon(r, 0)],
    done: (r) => !!r.reward?.boonTaken,
    praise: 'Das behaltet ihr bis zum Ende des Runs.',
  },
  {
    id: 'fund', kind: 'run', title: 'Fundstücke', screens: ['reward'],
    text: 'Eliten lassen Fundstücke zurück, sie wirken den ganzen Run. Für die Nebenaufgabe auf der Karte gibt es eine Gravur. Wählt beides.',
    start: () => loot({ relics: ['windkompass', 'schulterplatte'], mods: [{ skillId: 'kael_cover', mod: 'leicht' }, { skillId: 'nyra_cut', mod: 'rand' }, { skillId: 'veyr_disrupt', mod: 'nachhall' }] }),
    solution: [(r) => R.takeRelic(r, 0), (r) => R.takeMod(r, 0)],
    done: (r) => !!r.reward?.relicTaken && !r.reward.mods,
    praise: 'Eliten und Nebenaufgaben sind freiwillig. Meistens lohnen sie sich.',
  },
  {
    id: 'markt', kind: 'run', title: 'Markt', screens: ['shop'],
    text: 'Wasser ist euer Geld. Mit der Energie im Kampf hat es nichts zu tun. Kauft etwas oder zieht weiter.',
    start: () => visit('shop', { water: 90 }),
    solution: [(r) => R.buy(r, r.shop!.findIndex((x) => x.price <= r.water))],
    done: (r) => !!r.shop?.some((x) => x.sold),
    praise: 'Gekauft. Was ihr nicht ausgebt, nehmt ihr mit.',
  },
  {
    id: 'lager', kind: 'run', title: 'Lager', screens: ['rest', 'reward', 'learn'],
    text: 'LP füllen sich nach einem Kampf nicht von selbst. Am Lager habt ihr eine Aktion: ruhen, üben oder umlernen.',
    start: () => visit('rest', { hp: hurt() }),
    solution: [(r) => R.restHeal(r)],
    // Das Feuer bleibt zu sehen, aber die eine Aktion ist verbraucht.
    view: (r) => (r.screen === 'map' ? { ...r, screen: 'rest', restUsed: ['heal', 'train', 'learn'] } : r),
    done: (r) => r.restUsed.length > 0,
    praise: 'Eine Aktion, ein Lager. Kurz vor dem Boss steht immer eins.',
  },
  {
    id: 'vertrag', kind: 'run', title: 'Segnung', screens: ['contract'],
    text: 'Vor jeder Welt bieten euch zwei Hüter ihre Segnung an. Sie hilft euch und hat einen Preis. Ablehnen ist erlaubt.',
    start: () => R.newRun({ seed: 'rovan', mode: 'kurz', contracts: true }),
    solution: [(r) => R.chooseContract(r, null)],
    done: (r) => r.screen !== 'contract',
    praise: 'So oder so, das gilt für eine ganze Welt. Mehr kann ich euch nicht beibringen.',
  },
];

// ---------- Ablauf ----------

export interface Drill {
  i: number;
  state: BattleState | RunState;
  /** Runde, in der die Übung begann. */
  from: number;
  done: boolean;
  /** So geht es nicht mehr auf, ein neuer Anlauf hilft. */
  missed: boolean;
  /** Was Rovan gerade sagt. */
  say: string;
  /** Der letzte Schritt ist verlassen. */
  over: boolean;
}

const play = (s: BattleState, moves: Move[]): BattleState | null => {
  for (const m of moves) {
    if (m === 'end') { s = endRound(s).state; continue; }
    if ('face' in m) { const r = setFacing(s, m.face); if (!r.ok) return null; s = r.state; continue; }
    const r = useSkill(s, { actorId: m.skill.split('_')[0]!, skillId: m.skill, targetId: m.at });
    if (!r.ok) return null;
    s = r.state;
  }
  return s;
};

/** Ausgangslage eines Schritts: der Kampf, nachdem alles davor wie vorgesehen gelöst ist. */
function opening(i: number): BattleState | RunState {
  const step = steps[i]!;
  if (step.kind === 'run') return step.start();
  let s = scenes[step.scene]();
  for (const x of steps.slice(0, i)) if (x.kind === 'battle' && x.scene === step.scene && typeof x.solution !== 'string') s = play(s, x.solution)!;
  return s;
}

/** Der eigene Kampf läuft weiter, solange die nächste Übung darin noch zu schaffen ist. */
function carriesOn(d: Drill, i: number): boolean {
  const now = steps[d.i]!, next = steps[i]!, s = d.state as BattleState;
  if (i !== d.i + 1 || now.kind !== 'battle' || next.kind !== 'battle' || now.scene !== next.scene || s.phase !== 'player' || !next.fits(s)) return false;
  if (typeof next.solution === 'string') return true;
  const end = next.done(s, s.round) ? null : play(s, next.solution);
  return !!end && next.done(end, s.round);
}

const open = (i: number, state: BattleState | RunState): Drill => ({ i, state, from: 'round' in state ? state.round : 0, done: false, missed: false, say: steps[i]!.text, over: false });

export const begin = (): Drill => open(0, opening(0));

/** Zu einem Schritt springen. Derselbe Schritt noch einmal heißt: neuer Anlauf. */
export function goTo(d: Drill, to: number): Drill {
  const i = Math.min(steps.length - 1, Math.max(0, to));
  return open(i, carriesOn(d, i) ? d.state : opening(i));
}

const onward = (d: Drill): Drill => (d.i + 1 < steps.length ? goTo(d, d.i + 1) : { ...d, over: true });

/** Meldet einen neuen Stand oder ein Signal. Gelöstes bleibt gelöst. */
export function report(d: Drill, news: { state?: BattleState | RunState; signal?: Signal }): Drill {
  const step = steps[d.i]!;
  if (step.kind === 'battle') {
    const s = (news.state ?? d.state) as BattleState;
    if (d.done) return { ...d, state: s };
    const quiet = typeof step.solution === 'string';
    if (quiet ? news.signal === step.solution : step.done(s, d.from)) return { ...d, state: s, done: true, missed: false, say: step.praise(s) };
    const missed = s.phase === 'lost' || (!quiet && !!step.miss && (s.energy === 0 || s.round > d.from));
    return { ...d, state: s, missed, say: missed ? step.miss ?? 'Kein Problem. Versucht es noch einmal.' : step.text };
  }
  if (!news.state) return d;
  const next = news.state as RunState, done = d.done || step.done(next);
  if (step.screens && !step.screens.includes(next.screen) && (d.done || !done)) return onward(d);
  return { ...d, state: step.view?.(next) ?? next, done, say: done ? step.praise : step.text };
}

/** Spielt die vorgesehene Lösung. Für Tests und die Klickprüfung. */
export function solve(d: Drill): Drill {
  const step = steps[d.i]!;
  if (step.kind === 'run') return step.solution.reduce((x, act) => report(x, { state: act(x.state as RunState) }), d);
  return typeof step.solution === 'string' ? report(d, { signal: step.solution }) : report(d, { state: play(d.state as BattleState, step.solution)! });
}
