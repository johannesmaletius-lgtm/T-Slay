/** Gemeinsame Datentypen für Kampf und Run. Reine Daten, kein DOM. */

export type TargetRule =
  | 'self'
  | 'living-enemy'
  | 'living-ally'
  | 'all-living-allies'
  | 'enemy-with-direct-attack-intent'
  | 'enemy-with-single-target-attack-intent';

export type StatusId = 'marked' | 'wound' | 'jam';

export type Effect =
  | { type: 'cloneHit' }
  | { type: 'stun' | 'sleep' }
  /** LP-Preis vor dem ersten Treffer. Block hilft nicht; mit `refund` kommt er zurück, wenn das Ziel fällt. */
  | { type: 'recoil'; amount: number; refund?: true }
  /** Der nächste Einzelangriff dieser Runde auf das Ziel trifft den Handelnden. `mark` kennzeichnet den Angreifer. */
  | { type: 'intercept'; mark?: true }
  /** Hält der eigene Block in dieser Runde einen Angriff ganz auf, verliert der Angreifer einmal so viel LP. */
  | { type: 'stand'; amount: number }
  /** Holt LP zurück, die der Empfänger in der letzten Gegnerphase verloren hat, höchstens so viel, wie die Gegner jetzt verlieren. */
  | { type: 'drain'; amount: number; to: 'self' | 'lowest'; chain?: number }
  /** Der nächste Treffer eines anderen Helden auf dieses Ziel holt bis zu so viele LP für den Schwächsten zurück. */
  | { type: 'trail'; amount: number }
  /** Wasser nach dem Sieg. Je Kampf zählt nur der höchste Wert; mit `last` nur, wenn das Ziel fällt. */
  | { type: 'salvage'; amount: number; last?: true }
  /** Nächste Runde so viel Energie weniger. */
  | { type: 'debt'; amount: number }
  | { type: 'bankEnergy'; amount: number }
  | { type: 'shareLife'; amount: number }
  | { type: 'flight' }
  | { type: 'cloak' }
  | { type: 'removeBlock'; amount: number }
  | { type: 'damage'; amount: number; direct?: boolean; to?: 'target' | 'all-enemies'; keepMark?: boolean; killEnergy?: number; chain?: number; /** Geht am Block vorbei, der Block bleibt stehen. */ pierceBlock?: boolean; shieldSpend?: number; execute?: number; /** Verbraucht bis zu so viele Ätzstufen für je 2 Zusatzschaden. */ rupture?: number; /** Zuschlag, wenn das Ziel in dieser Runde noch niemand getroffen hat. */ opener?: number; /** Zuschlag, wenn der Handelnde in der letzten Gegnerphase abgefangen hat. */ afterGuard?: number; /** Verbraucht gespeicherte Energie für je so viel Zusatzschaden. */ burst?: number }
  /** Eigener Block wandert zum Ziel, höchstens so viel, wie da ist. Auf sich selbst geschieht nichts. */
  | { type: 'transferBlock'; amount: number }
  /** Das Ziel bekommt zu Beginn der nächsten Runde einmal Block. Mehrfach zählt nur der höchste Wert. */
  | { type: 'nextBlock'; amount: number }
  | { type: 'block'; amount: number; to?: 'target' | 'self' | 'lowest-ally' }
  | { type: 'heal'; amount: number; afflicted?: number }
  /** Bricht ein Angriff den Block des Ziels, trifft der Handelnde danach einmal härter. */
  | { type: 'brace'; amount: number }
  /** Fällt das Ziel in dieser Runde oder bricht seine Aufladung, gibt es in der nächsten 1 Energie. */
  | { type: 'foresee' }
  | { type: 'energy'; amount: number }
  | { type: 'status'; statusId: string; stacks?: number; to?: 'target' | 'all-enemies' }
  | { type: 'cleanse'; count: number }
  | { type: 'reduceIntentDamage'; amount: number; sweepAmount?: number; stripRider?: boolean }
  | { type: 'redirectIntent'; targetRule: string; blockBonus: number }
  | { type: 'reflectIntent' }
  | { type: 'corrode'; amount: number; to?: 'all-enemies' }
  | { type: 'renew'; amount: number }
  /** Heilt einmal sofort nach einem überlebten Angriff, der LP kostet; verfällt am Rundenende. */
  | { type: 'seedHeal'; amount: number }
  | { type: 'rally'; amount: number }
  | { type: 'reduceCooldown'; amount: number };

export interface SkillDef {
  id: string;
  name: string;
  cost: number;
  cooldown: number;
  target: TargetRule;
  maxUsesPerBattle?: number;
  effects: Effect[];
}

export interface HeroDef {
  id: string;
  displayName: string;
  role: string;
  origin: string;
  maxHp: number;
  skills: SkillDef[];
}

/** Art der Meisterung, siehe `content/masteries.ts`. */
export type MasterId = 'kern' | 'deckung' | 'eile' | 'leicht' | 'reserve' | 'faehrte' | 'bruch' | 'klaerung' | 'vorsorge' | 'hieb';
/** Stand einer Technik: die gewählte Verbesserung, dahinter nach einem Plus die Meisterung. */
export type Grade = 'a' | 'b' | `${'a' | 'b'}+${MasterId}`;

export interface UpgradeDef {
  id: string;
  skillId: string;
  variant: 'a' | 'b';
  name: string;
  text: string;
  patch: Partial<Omit<SkillDef, 'id'>>;
}

// ---------- Gegner ----------

export type TargetPick = 'random' | 'lowest' | 'highest' | 'wounded' | 'front' | 'busiest';
export type Rider = 'wound' | 'jam' | 'stun' | 'sleep';

/**
 * Zuschlag eines Angriffs auf Helden, festgelegt am Ende der Spielerphase:
 * `open` Ziel hat kaum Block, `wounded` Ziel ist verwundet, `tempo` je Kerbe durch eure Angriffe,
 * `loud` ihr habt eine Fähigkeit für mindestens 2 Energie eingesetzt.
 * `partner` ein bestimmter anderer Gegnertyp steht noch lebend auf dem Feld (nicht stapelbar).
 */
export type Bonus = { when: 'open' | 'wounded' | 'tempo' | 'loud'; amount: number }
  | { when: 'partner'; amount: number; partnerId: string };

/** Antwort auf Treffer durch Fähigkeiten, höchstens einmal je Runde. */
export type Reaction =
  | { kind: 'phase'; block: number }
  | { kind: 'plate'; from: number; less: number }
  | { kind: 'parry'; less: number };

/** Wunden dieses Treffers kommen zu den vorhandenen dazu, höchstens bis `woundCap`. */
export interface Deepens { woundAdd?: number; woundCap?: number }

export type Move =
  /** `seal` stellt beim Ankündigen so viel Block auf. Bricht ihr ihn, fällt der Angriff aus. */
  | { kind: 'attack'; damage: number; pick?: TargetPick; rider?: Rider; heavy?: boolean; bonus?: Bonus; order?: boolean; echo?: true; store?: true; release?: true; seal?: number } & Deepens
  /** `burst` verbraucht Wunden für mehr Schaden, `builds` füllt den Druck, wenn genug Helden LP verlieren. */
  | { kind: 'sweep'; damage: number; rider?: Rider; heavy?: boolean; burst?: true; builds?: true } & Deepens
  | { kind: 'block'; amount: number }
  | { kind: 'guard'; amount: number }
  | { kind: 'buff'; amount: number; all?: boolean }
  /** Lädt den unmittelbar folgenden Zug im Skript; genug LP-Verlust in dieser Runde bricht ihn ab. */
  | { kind: 'charge'; threshold: number }
  /** Heilt den am stärksten verletzten Verbündeten, mit `self` ausdrücklich sich selbst. Gelingt höchstens einmal im Kampf. */
  | { kind: 'mend'; amount: number; self?: boolean; transfer?: true }
  /**
   * Nimmt dem Helden mit dem höchsten Energieverbrauch die nächste Runde. Genug LP-Verlust in dieser Runde bricht es ab.
   * `more` kommt auf seinen erzwungenen Schlag, `instead` ist der Angriff, wenn nur noch ein Held steht.
   */
  | { kind: 'hypnosis'; threshold: number; instead: number; more?: number }
  /** Verlässt das Feld und nimmt seine Beute mit. */
  | { kind: 'flee' }
  /** Benennt eure meistgenutzte bereite Fähigkeit. Setzt ihr sie ein, werden alle Gegner stärker. */
  | { kind: 'command' }
  /** `aura` ist die Wirkung eines Kerns, solange er steht. */
  | { kind: 'rest'; aura?: Core };

/** Kraftkern oder Schildkern. */
export type Core = 'power' | 'shield';
export type Flank = 'left' | 'right';

export interface EnemyDef {
  id: string;
  name: string;
  maxHp: number;
  startBlock?: number;
  tier: 'normal' | 'elite' | 'boss';
  flight?: true;
  script: Move[];
  /** Ab diesem LP-Anteil läuft `script2`. */
  phaseAt?: number;
  script2?: Move[];
  /** Skript, sobald dieser Gegner allein steht. */
  scriptAlone?: Move[];
  /** Bild einer anderen Figur, solange es kein eigenes gibt. */
  look?: string;
  /** Ruft bei jedem dieser LP-Anteile einmal Verstärkung. Höchstens ein Gerufener lebt gleichzeitig. */
  summon?: { at: number[]; unit: EnemyDef };
  /** Fällt der Verbündete `when`, geschieht das einmalig zu Beginn der nächsten Runde, falls dieser Gegner dann noch lebt. */
  oath?: { when: string; hp?: number; strength?: number; call?: EnemyDef };
  /** Beginnt mit `start` Brutlingen. In jeder geraden Runde verdoppelt sich, was davon lebt. Kein Härtegrad ändert `unit`. */
  brood?: { start: number; unit: EnemyDef; /** Ruft ab der Hälfte seiner LP einmal neue, falls keiner mehr lebt. */ again?: true };
  /** Steht nach dem ersten Fall einmal wieder auf: mit `hp` Prozent seiner LP, mehr Stärke und eigenem Muster. */
  /** Mit `cores` hängt `strength` am ersten Kern. Fällt einer, verschmilzt der andere mit ihm. */
  rebirth?: { hp: number; strength: number; script: Move[]; cores?: EnemyDef[] };
  /** Greift immer von dieser Bildschirmseite an. */
  flank?: Flank;
  reacts?: Reaction;
  /** Wasser zusätzlich zur Beute, wenn er vor seinem Rückzug besiegt wird. */
  bounty?: number;
  /** Solange er eine Fläche lädt, könnt ihr sie einmal für `cost` Energie um `less` Schaden schwächen. */
  sluice?: { cost: number; less: number };
  /** Füllt sich mit `hold`, wenn sein Angriff LP kostet oder sein Block eure Runde übersteht, mit `wave` durch Flächen mit `builds`. Lädt er, geht alles in den Schlag. */
  gauge?: 'hold' | 'wave';
  /** Hypnotisiert, wer die meisten LP hat, ab der Hälfte nie zweimal nacheinander denselben. */
  voice?: true;
  /** Bleibt im Takt mit dem Partner und setzt nach dessen Fall einmal aus. */
  paired?: true;
  /** Unter der Hälfte seiner LP bricht seine Ladung erst so viel später. */
  hardens?: number;
  /** Mehrere davon beginnen versetzt im Muster. */
  shifts?: boolean;
  line: string;
}

export type Intent =
  | { kind: 'attack'; targetId: string; damage: number; rider?: Rider; heavy?: boolean; origTargetId?: string; reflected?: true; bonus?: Bonus; tracks?: boolean; order?: string; echo?: string; store?: true; release?: true; seal?: true } & Deepens
  | { kind: 'sweep'; damage: number; rider?: Rider; heavy?: boolean; burst?: true; builds?: true } & Deepens
  | { kind: 'block'; amount: number }
  | { kind: 'guard'; amount: number; targetId: string }
  | { kind: 'buff'; amount: number; all?: boolean }
  | { kind: 'mend'; amount: number; targetId: string; transfer?: true }
  | { kind: 'charge'; threshold: number; next: Move }
  | { kind: 'summon'; name: string; hp: number }
  /** `count` ist die lebende Brut, so viele kommen dazu. */
  | { kind: 'multiply'; count: number; fresh?: true }
  | { kind: 'hypnosis'; targetId: string; threshold: number }
  | { kind: 'flee' }
  | { kind: 'command'; skillId: string }
  | { kind: 'rest'; broken?: boolean; hidden?: boolean; aura?: Core };

// ---------- Kampfzustand ----------

export interface Unit {
  uid: string;
  side: 'hero' | 'enemy';
  defId: string;
  name: string;
  slot: number;
  hp: number;
  maxHp: number;
  block: number;
  airborne?: true;
  control?: { kind: 'stun' | 'sleep'; round: number };
  controlWard?: number;
}

export interface HeroUnit extends Unit {
  side: 'hero';
  cloaked?: true;
  lastStrike?: { round: number; skillId: string; order: number };
  /** Verbleibende Wund-Ticks. */
  wound: number;
  jam: boolean;
  /** Bricht ein Angriff in dieser Runde den Block, erhält `by` einen Konter. */
  brace?: { by: string; amount: number };
  /** Zusätzlicher Schaden der nächsten eigenen Angriffsfähigkeit, bis zum Ende der Spielerphase. */
  counter?: number;
}

export interface EnemyUnit extends Unit {
  side: 'enemy';
  marked: boolean;
  /** Urheber der Marke (nur Heldenmarken, Relikte haben keinen Urheber). */
  markedBy?: string;
  lastStrike?: { round: number; damage: number };
  storedEnergy?: number;
  strength: number;
  intent: Intent | null;
  step: number;
  phase: 0 | 1 | 2;
  lostThisRound: number;
  /** Bisherige Rufe nach Verstärkung. */
  calls?: number;
  /** Gerufen von dieser Einheit. */
  caller?: string;
  oath?: 'due' | 'done';
  /** Der letzte Held, der ihm in dieser Runde LP genommen hat. Nur bei Gegnern mit `reacts`. */
  lastHitBy?: string;
  reacted?: boolean;
  /** Hat seinen einen Befehl schon gegeben. */
  ordered?: boolean;
  /** Helden, deren Fähigkeiten ihm in dieser Runde LP genommen haben. */
  hitBy?: string[];
  foreseen?: boolean;
  /** Hat seine eine Heilung schon gegeben. */
  mended?: boolean;
  /** Ist nach seinem ersten Fall wieder aufgestanden. */
  reborn?: boolean;
  /** Pegel oder Druck, 0 bis 3. */
  gauge?: number;
  /** Hat zuletzt geblockt. Steht davon nach eurer Runde noch etwas, steigt der Pegel. */
  dam?: true;
  /** In dieser Runde ist sein Siegel gebrochen, der nächste direkte Treffer macht mehr Schaden. */
  cracked?: number;
  /** Der Schlag ist ausgefallen, sein Platz im Takt bleibt leer. */
  pause?: true;
  /** Der zuletzt gewählte Held der Stimmweberin. */
  voiced?: string;
  /** `due`: Die Kerne kommen zu Beginn der nächsten Runde. */
  cores?: 'due' | 'done';
  fused?: Core;
}

export interface SkillState {
  readyRound: number;
  usedRound: number;
  uses: number;
}

export type HazardDef = { kind: 'storm'; every: number; damage: number } | { kind: 'shift'; block: number; damage: number };

export interface BattleStats {
  energyByHero: Record<string, number>;
  usesBySkill: Record<string, number>;
  damageByHero: Record<string, number>;
  hpLost: number;
}

/** Was die Helden in dieser Runde getan haben, soweit Gegner darauf achten. */
export interface TurnLog {
  tempo: number;
  loud: boolean;
  spent: Record<string, number>;
}

/** Ein Held unter Einfluss: Er handelt in dieser Runde nicht selbst und schlägt an ihrem Ende einmal gegen `victimUid`. */
export interface Hypnosis {
  casterUid: string;
  heroUid: string;
  victimUid: string;
  damage: number;
  /** Die Technik, die er dabei benutzt. Ohne Schadenstechnik schützt er stattdessen die Quelle. */
  skillId: string | null;
  /** Nach dieser Runde ist er wieder frei. */
  expiresRound: number;
}

export interface BattleState {
  rng: number;
  round: number;
  phase: 'player' | 'won' | 'lost';
  energy: number;
  maxEnergy: number;
  heroes: HeroUnit[];
  enemies: EnemyUnit[];
  skills: Record<string, SkillState>;
  upgrades: Record<string, Grade>;
  relics: string[];
  hazard: HazardDef | null;
  /** Einmal-Schalter der Fundstücke und Kampfhelfer. */
  flags: Record<string, number>;
  acted: string[];
  /** Blickrichtung der Helden, nur in Kämpfen mit Flanken. */
  facing?: Flank;
  /** Eine gezielte Aktion hat den Blick in dieser Runde festgelegt. */
  turned?: boolean;
  turn?: TurnLog;
  /** Gelernte Fähigkeiten, die einen Platz des Startsets ersetzen. */
  learned?: string[];
  /** Gravuren je Fähigkeit. */
  mods?: Record<string, string>;
  items?: string[];
  /** Runde, in der zuletzt etwas aus dem Beutel benutzt wurde. */
  itemRound?: number;
  /** Runde, in der die Schleuse zuletzt geöffnet wurde. */
  sluiceRound?: number;
  /** Gesichertes Wasser aus Kopfgeldern. */
  loot?: number;
  hypnosis?: Hypnosis;
  stats: BattleStats;
  /** Gegnerdaten je Einheit, damit ein Kampf allein aus seinem Zustand weiterläuft. */
  defs: Record<string, EnemyDef>;
}

export interface Action {
  actorId: string;
  skillId: string;
  targetId?: string;
}

export type BattleEvent =
  | { type: 'roundStarted'; round: number }
  | { type: 'enemyPhase' }
  | { type: 'skillUsed'; actorId: string; skillId: string; targetId?: string; cost: number }
  | { type: 'enemyActed'; actorId: string; kind: Intent['kind']; targetId?: string; heavy?: boolean }
  | { type: 'damage'; sourceId: string; targetId: string; raw: number; blocked: number; amount: number; hp: number; block: number; cause: 'skill' | 'attack' | 'wound' | 'storm' | 'relic' | 'transfer'; marked?: boolean }
  | { type: 'damageEvaded'; sourceId: string; targetId: string; raw: number; reason: 'flight' | 'cloak' }
  | { type: 'blockRemoved'; targetId: string; amount: number; block: number }
  | { type: 'block'; targetId: string; amount: number; block: number }
  | { type: 'healed'; targetId: string; amount: number; hp: number }
  | { type: 'statusApplied'; targetId: string; statusId: string; value: number }
  | { type: 'statusRemoved'; targetId: string; statusId: string }
  | { type: 'intentChanged'; actorId: string; intent: Intent | null; reason: 'planned' | 'weakened' | 'redirected' | 'retarget' | 'broken' | 'defeated' }
  | { type: 'energy'; amount: number; energy: number; combo?: { actorId: string; targetId: string } }
  | { type: 'storm'; damage: number }
  | { type: 'spawned'; targetId: string; callerId: string }
  | { type: 'retreated'; targetId: string }
  | { type: 'reborn'; targetId: string; hp: number; maxHp: number; strength: number }
  /** Der erzwungene Zug eines Helden unter Einfluss. `skillId` fehlt, wenn er nur die Quelle schützt. */
  | { type: 'compelled'; actorId: string; targetId: string; skillId?: string }
  | { type: 'empowered'; targetId: string; amount: number; hp: number; maxHp: number; strength: number }
  | { type: 'facing'; to: Flank }
  /** `targetId` verschmilzt mit `actorId`, sein Vorteil bleibt. */
  | { type: 'fused'; actorId: string; targetId: string; core: Core }
  | { type: 'gauge'; targetId: string; value: number }
  | { type: 'commanded'; actorId: string; skillId: string }
  | { type: 'reaction'; actorId: string; kind: Reaction['kind']; amount: number }
  | { type: 'ordered'; actorId: string; skillId: string }
  | { type: 'loot'; targetId: string; amount: number }
  /** `actorId` fängt den Angriff von `sourceId` auf `targetId` ab. */
  | { type: 'guarded'; actorId: string; sourceId: string; targetId: string }
  | { type: 'relic'; relicId: string }
  | { type: 'itemUsed'; itemId: string; targetId?: string }
  | { type: 'sluice'; targetId: string; less: number; cost: number }
  | { type: 'saved'; targetId: string }
  | { type: 'defeated'; targetId: string }
  | { type: 'battleWon' }
  | { type: 'battleLost' };

export interface StepResult {
  state: BattleState;
  events: BattleEvent[];
}
