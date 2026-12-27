import type { EnemyDef } from '../core/types';
import { mareenNewEnemies } from './roster-mareen';
import { sahrNewEnemies } from './roster-sahr';
import { noctumNewEnemies } from './roster-noctum';

const wachposten: EnemyDef = {
  id: 'wachposten', name: 'Wachposten', maxHp: 14, tier: 'normal', look: 'hofgardist', line: 'Die Wachposten von Haus Collas kennen die schmalen Gänge der Festungen in- und auswendig. Sie halten ihren Platz in der Formation, bis ein Offizier sie ablöst.',
  script: [{ kind: 'guard', amount: 5 }, { kind: 'attack', damage: 6 }],
};

const nachruecker: EnemyDef = {
  id: 'nachruecker', name: 'Nachrücker', maxHp: 12, tier: 'normal', look: 'wasserdieb', line: 'Diese Drakaren reisen im Schutz der Wassertransporter mit. Wenn ein Mitglied ihres Trupps ausfällt, steigen sie aus dem Laderaum und übernehmen dessen Platz.',
  script: [{ kind: 'attack', damage: 7 }, { kind: 'attack', damage: 6, rider: 'jam' }],
};

/** Bleibt auf jedem Härtegrad bei 1 LP und 2 Schaden. Gefährlich ist nur, wie viele es sind. */
const brutling: EnemyDef = {
  id: 'brutling', name: 'Gezeitenbrut', maxHp: 1, tier: 'normal', look: 'bluetenmotte', line: 'In den seichten Gezeitenbecken von Mareen leben diese kleinen Tiere zwischen den Wurzeln des Tangs. Einzelne Tiere wirken unscheinbar, doch die Brut bleibt dicht beieinander.',
  script: [{ kind: 'attack', damage: 2 }],
};

/** Wunden des Glasstachels sammeln sich an. */
const splinter = { rider: 'wound', woundAdd: 2, woundCap: 4 } as const;

/** Die Kerne des Eisenphönix. Feste LP auf jedem Härtegrad, keine eigenen Angriffe. */
const cores: EnemyDef[] = [
  { id: 'glutkern_kraft', name: 'Kraftkern', maxHp: 16, tier: 'normal', line: 'In dem spitzen Kern brennt das Feuer weiter, das den Eisenphönix nach seinem ersten Sturz wieder antreibt.', script: [{ kind: 'rest', aura: 'power' }] },
  { id: 'glutkern_schild', name: 'Schildkern', maxHp: 6, tier: 'normal', line: 'Der runde Kern hält die glühenden Platten des Eisenphönix zusammen, solange er unversehrt neben ihm schwebt.', script: [{ kind: 'rest', aura: 'shield' }] },
];

const bluetenmotte: EnemyDef = {
  id: 'bluetenmotte', flight: true, name: 'Blütenmotte', maxHp: 22, tier: 'normal', look: 'sandglasmotte', line: 'Die Wurzelmutter züchtet diese Motten in den dunklen Gewächshäusern von Noctum. Mit dem Blütenstaub, den sie tragen, halten sie die anderen Pflanzen und Tiere am Leben.',
  script: [{ kind: 'charge', threshold: 8 }, { kind: 'mend', amount: 14 }, { kind: 'attack', damage: 9 }, { kind: 'guard', amount: 8 }],
};

export const enemies: EnemyDef[] = [
  // ---------- Mareen: die Wache lernt man lesen ----------
  {
    id: 'hofgardist', name: 'Hofgardist', maxHp: 24, tier: 'normal', line: 'Der Hofgardist wurde für die engen Hallen der Küstenfestung ausgebildet. Er hat gelernt, mit Deckung zu kämpfen und sich auf die Bewegungen seines Trupps einzustellen.',
    script: [{ kind: 'attack', damage: 14 }, { kind: 'block', amount: 8 }, { kind: 'attack', damage: 16, pick: 'front' }],
    reacts: { kind: 'phase', block: 4 },
  },
  {
    id: 'pikenier', name: 'Pikenier', maxHp: 20, tier: 'normal', line: 'Die Pikenier von Haus Collas bewachen die Zugänge zu den Wasserstationen. Im Kampf suchen sie Lücken in der Deckung ihrer Gegner und verlassen sich auf die Reihen hinter ihnen.',
    script: [{ kind: 'attack', damage: 13, pick: 'lowest', bonus: { when: 'open', amount: 4 } }, { kind: 'attack', damage: 13 }, { kind: 'block', amount: 5 }],
    oath: { when: 'pikenier', strength: 2 },
  },
  {
    id: 'nebellaeufer', name: 'Nebelläufer', maxHp: 19, tier: 'normal', line: 'Die Nebelläufer von Haus Varr begleiten die Transporte auf Mareen. In den dichten Küstennebeln können sie unbemerkt nahe an ihre Gegner herankommen.',
    script: [{ kind: 'attack', damage: 9, rider: 'wound' }, { kind: 'attack', damage: 12, pick: 'wounded', bonus: { when: 'wounded', amount: 4 } }],
  },
  {
    id: 'signaltraeger', name: 'Signalträger', maxHp: 21, tier: 'normal', line: 'Der Signalträger von Haus Ozai übermittelt Befehle zwischen den Wachtrupps an der Küste. Seine Ausrüstung ist vor allem dann gefährlich, wenn die anderen seinem Signal folgen.',
    script: [{ kind: 'guard', amount: 7 }, { kind: 'charge', threshold: 8 }, { kind: 'buff', amount: 2, all: true }, { kind: 'attack', damage: 10 }],
    scriptAlone: [{ kind: 'attack', damage: 10 }, { kind: 'block', amount: 7 }],
  },
  {
    id: 'klippenwaechter', name: 'Klippenwächter', maxHp: 70, startBlock: 8, tier: 'elite', line: 'Jahrelang haben die Klippenwächter die Übergänge zwischen Küste und Festung gesichert. Ihre schwere Ausrüstung erlaubt ihnen, selbst große Gruppen aufzuhalten.',
    script: [{ kind: 'attack', damage: 18 }, { kind: 'charge', threshold: 16 }, { kind: 'attack', damage: 30, pick: 'highest', heavy: true }, { kind: 'block', amount: 14 }],
    phaseAt: 0.5,
    script2: [{ kind: 'charge', threshold: 14 }, { kind: 'sweep', damage: 18, heavy: true }, { kind: 'rest' }, { kind: 'attack', damage: 18 }],
  },
  wachposten,
  {
    id: 'schildkommandant', name: 'Schildkommandant', maxHp: 95, startBlock: 10, tier: 'boss', line: 'Der Kommandant hat den größten Teil seines Lebens innerhalb der Küstenfestung verbracht. Er hält den Schutz der Anlage für wichtiger als das Leben der Leute, die darunter leiden.',
    script: [{ kind: 'attack', damage: 19 }, { kind: 'attack', damage: 18, seal: 14 }, { kind: 'sweep', damage: 11 }, { kind: 'attack', damage: 15, pick: 'lowest', rider: 'stun' }, { kind: 'mend', amount: 8, transfer: true }],
    phaseAt: 0.5,
    script2: [{ kind: 'charge', threshold: 18 }, { kind: 'sweep', damage: 20, heavy: true }, { kind: 'attack', damage: 22, seal: 16 }, { kind: 'attack', damage: 20, rider: 'wound' }, { kind: 'attack', damage: 24, pick: 'lowest' }],
    summon: { at: [0.7, 0.35], unit: wachposten },
  },
  {
    id: 'gezeitenrichter', name: 'Gezeitenrichter', maxHp: 110, startBlock: 8, tier: 'boss', line: 'Der Gezeitenrichter überwacht die alten Schleusen der Küstenfestung. Unter seinem Kommando wurden sie zu einem Teil der Kontrolle über die Wasserstationen.',
    script: [{ kind: 'attack', damage: 22 }, { kind: 'block', amount: 12 }, { kind: 'attack', damage: 15, rider: 'sleep' }, { kind: 'charge', threshold: 20 }, { kind: 'sweep', damage: 14, heavy: true }],
    phaseAt: 0.5,
    script2: [{ kind: 'charge', threshold: 22 }, { kind: 'sweep', damage: 18, heavy: true }, { kind: 'attack', damage: 24, pick: 'lowest' }, { kind: 'block', amount: 10 }, { kind: 'attack', damage: 16 }, { kind: 'charge', threshold: 18 }, { kind: 'sweep', damage: 15, heavy: true }],
    sluice: { cost: 1, less: 3 }, gauge: 'hold',
  },
  {
    id: 'brutmeister', name: 'Gezeitenbrüter', maxHp: 100, startBlock: 6, tier: 'boss', look: 'samenhueterin', line: 'In den Becken unter der Festung hat der Gezeitenbrüter eine eigene Gemeinschaft aus Lebewesen gezogen. Nur wenige Menschen wissen, was sich in diesen Gewässern verbirgt.',
    script: [{ kind: 'attack', damage: 18 }, { kind: 'block', amount: 10 }, { kind: 'sweep', damage: 9 }, { kind: 'attack', damage: 22 }, { kind: 'rest' }],
    phaseAt: 0.5,
    script2: [{ kind: 'sweep', damage: 10 }, { kind: 'attack', damage: 20 }, { kind: 'rest' }],
    brood: { start: 2, unit: brutling, again: true },
  },
  brutling,

  // ---------- Sahr: der Sturm trifft alle ----------
  {
    id: 'staubreiter', name: 'Staubreiter', maxHp: 31, tier: 'normal', line: 'Die Staubreiter der Drakaren kennen den festen Sand zwischen den Dünen. Sie begleiteten früher Wasserkarawanen, bevor sich manche auf Überfälle verlegten.',
    script: [{ kind: 'attack', damage: 12, pick: 'lowest', bonus: { when: 'tempo', amount: 2 } }, { kind: 'attack', damage: 12, rider: 'jam' }, { kind: 'attack', damage: 16 }],
  },
  {
    id: 'glasskorpion', name: 'Glasskorpion', maxHp: 33, startBlock: 6, tier: 'normal', line: 'Der Glasskorpion lebt in den Feldern aus geschmolzenem Sand. Seine Schalen ähneln den scharfen Glasstücken, zwischen denen das Tier sich vor der Sonne verbirgt.',
    script: [{ kind: 'attack', damage: 16, rider: 'wound' }, { kind: 'block', amount: 10 }, { kind: 'attack', damage: 21 }],
    reacts: { kind: 'plate', from: 9, less: 3 },
  },
  {
    id: 'wasserdieb', name: 'Wasserdieb', maxHp: 28, tier: 'normal', line: 'Die Wasserdiebe der Drakaren verfolgen Karawanen auf entlegenen Wegen. Manche von ihnen haben mittlerweile mehr Erfahrung darin, Wasser zu stehlen, als es selbst zu finden.',
    script: [{ kind: 'attack', damage: 10, rider: 'jam' }, { kind: 'attack', damage: 12, rider: 'jam', pick: 'highest' }, { kind: 'flee' }],
    bounty: 8,
  },
  nachruecker,
  {
    id: 'konvoidrohne', name: 'Konvoidrohne', maxHp: 23, tier: 'normal', line: 'Diese Drohnen wurden entwickelt, um Wassertransporte auf Sahr vor den Sandstürmen zu schützen. Heute setzen die Drakaren sie auch zum Schutz ihrer Trupps ein.',
    script: [{ kind: 'guard', amount: 9 }, { kind: 'sweep', damage: 7 }, { kind: 'guard', amount: 8 }, { kind: 'buff', amount: 2, all: true }],
    oath: { when: 'wasserdieb', call: nachruecker },
  },
  {
    id: 'erntekoloss', name: 'Erntekoloss', maxHp: 105, tier: 'elite', line: 'Der Erntekoloss von Haus Varr wurde für die Arbeit in den offenen Abbaugebieten gebaut. Seit die Anlagen rund um die Brunnen gesichert werden, begegnet man ihm auch weit außerhalb der Werke.',
    script: [{ kind: 'sweep', damage: 9 }, { kind: 'charge', threshold: 20 }, { kind: 'sweep', damage: 21, heavy: true }, { kind: 'rest' }, { kind: 'attack', damage: 20 }],
  },
  {
    id: 'wuestenschatten_linke_klaue', name: 'Linke Klaue', maxHp: 85, tier: 'boss', look: 'boss/sahr/claw-left', flank: 'left', line: 'Tief unter den Dünen lebt eine der ältesten Kreaturen von Sahr. Wenn sie aufsteigt, geraten ganze Sandhänge in Bewegung.',
    // Beide Klauen teilen sich einen Takt aus sechs Zügen: Immer lädt höchstens eine.
    script: [{ kind: 'sweep', damage: 10 }, { kind: 'block', amount: 10 }, { kind: 'charge', threshold: 16 }, { kind: 'sweep', damage: 15, heavy: true }, { kind: 'rest' }, { kind: 'block', amount: 8 }],
    scriptAlone: [{ kind: 'sweep', damage: 10 }, { kind: 'attack', damage: 18 }, { kind: 'charge', threshold: 16 }, { kind: 'sweep', damage: 16, heavy: true }, { kind: 'rest' }],
    paired: true, hardens: 2,
  },
  {
    id: 'wuestenschatten_rechte_klaue', name: 'Rechte Klaue', maxHp: 90, tier: 'boss', look: 'boss/sahr/claw-right', flank: 'right', line: 'Die Karawanen erzählen seit Generationen von dem Schatten unter dem Sand. Selbst erfahrene Reisende weichen dem Gebiet aus, in dem seine Spuren zu sehen sind.',
    script: [{ kind: 'block', amount: 8 }, { kind: 'attack', damage: 19 }, { kind: 'rest' }, { kind: 'block', amount: 8 }, { kind: 'charge', threshold: 18 }, { kind: 'attack', damage: 30, heavy: true }],
    scriptAlone: [{ kind: 'attack', damage: 20 }, { kind: 'charge', threshold: 16 }, { kind: 'attack', damage: 30, heavy: true }, { kind: 'rest' }],
    paired: true, hardens: 2,
  },
  {
    id: 'stimmweberin', name: 'Stimmweberin', maxHp: 156, startBlock: 6, tier: 'boss', look: 'musterleser', line: 'Die Stimmweberin gehört zu den Mutanten, die in den abgelegenen Siedlungen von Sahr leben. Ihre ungewöhnliche Art zu sprechen hat ihr unter den Karawanen einen zweifelhaften Ruf eingebracht.',
    script: [{ kind: 'attack', damage: 21, pick: 'highest' }, { kind: 'hypnosis', threshold: 12, instead: 20 }, { kind: 'block', amount: 8 }, { kind: 'sweep', damage: 12 }, { kind: 'attack', damage: 26 }, { kind: 'rest' }],
    phaseAt: 0.5,
    script2: [{ kind: 'hypnosis', threshold: 14, instead: 20 }, { kind: 'sweep', damage: 10 }, { kind: 'attack', damage: 22 }, { kind: 'rest' }],
    voice: true,
  },
  {
    id: 'glasstachel', name: 'Glasstachel', maxHp: 152, startBlock: 6, tier: 'boss', look: 'glasskorpion', line: 'In den Glasfeldern von Sahr gibt es Tiere, deren Panzer mit der Umgebung verschmilzt. Der Glasstachel ist eines der größten Exemplare, das die Karawanen je gesehen haben.',
    script: [
      { kind: 'attack', damage: 17, pick: 'lowest', ...splinter }, { kind: 'attack', damage: 20, pick: 'wounded', bonus: { when: 'wounded', amount: 4 }, ...splinter }, { kind: 'block', amount: 10 },
      { kind: 'sweep', damage: 9, ...splinter }, { kind: 'charge', threshold: 18 }, { kind: 'sweep', damage: 8, heavy: true, burst: true }, { kind: 'rest' },
    ],
    phaseAt: 0.5,
    script2: [{ kind: 'attack', damage: 17, pick: 'lowest', ...splinter }, { kind: 'sweep', damage: 8, ...splinter }, { kind: 'charge', threshold: 16 }, { kind: 'sweep', damage: 8, heavy: true, burst: true }, { kind: 'rest' }],
  },

  // ---------- Noctum: im Takt der Presse ----------
  {
    id: 'schichtlaeufer', name: 'Schichtläufer', maxHp: 26, tier: 'normal', line: 'Die Schichtläufer von Haus Varr kennen kaum ein Leben außerhalb der Werkhöfe. Wer ihnen einen Befehl erteilt, entscheidet, wo ihre nächste Schicht beginnt.',
    script: [{ kind: 'attack', damage: 15 }, { kind: 'attack', damage: 13, rider: 'wound' }, { kind: 'rest' }],
    shifts: true,
  },
  {
    id: 'stanzdrohne', name: 'Stanzdrohne', maxHp: 46, startBlock: 6, tier: 'normal', line: 'Diese Maschinen entstanden für die Metallverarbeitung in Noctum. Noch heute folgen sie dem gleichmäßigen Takt der Werkhallen, selbst wenn sie ihren ursprünglichen Arbeitsplatz verlassen haben.',
    script: [{ kind: 'attack', damage: 16 }, { kind: 'charge', threshold: 16 }, { kind: 'attack', damage: 33, pick: 'busiest', heavy: true }, { kind: 'block', amount: 10 }],
  },
  {
    id: 'lichtschneider', name: 'Lichtschneider', maxHp: 39, tier: 'normal', line: 'Die Lichtschneider verrichten Arbeiten an den großen Leitungen von Haus Varr. Ihre Ausrüstung wurde für enge Zugänge und empfindliche Werkstücke entwickelt.',
    script: [{ kind: 'attack', damage: 20, pick: 'lowest', bonus: { when: 'loud', amount: 3 } }, { kind: 'attack', damage: 18, rider: 'wound', bonus: { when: 'loud', amount: 3 } }, { kind: 'sweep', damage: 11 }],
  },
  {
    id: 'aufseher', name: 'Aufseherin', maxHp: 37, tier: 'normal', line: 'Die Aufseherin von Haus Ozai kontrolliert die Arbeitszeiten und Rationen in den Hallen. Wer sich ihren Anweisungen widersetzt, verliert schnell den Zugang zur nächsten Schicht.',
    script: [{ kind: 'buff', amount: 2, all: true }, { kind: 'attack', damage: 13, rider: 'jam', order: true }, { kind: 'guard', amount: 10 }, { kind: 'attack', damage: 16 }],
  },
  {
    id: 'arenachampion', name: 'Championin', maxHp: 140, startBlock: 10, tier: 'elite', line: 'Die Championin hat ihre ersten Kämpfe zwischen den Werkstätten von Noctum bestritten. Inzwischen ist sie eine bekannte Kämpferin der Arenen von Haus Varr.',
    script: [{ kind: 'block', amount: 18 }, { kind: 'attack', damage: 22, rider: 'wound' }, { kind: 'charge', threshold: 22 }, { kind: 'attack', damage: 40, pick: 'highest', heavy: true }, { kind: 'sweep', damage: 12 }],
    reacts: { kind: 'parry', less: 3 },
  },
  {
    id: 'klammer', name: 'Die Klammer', maxHp: 85, startBlock: 12, tier: 'boss', line: 'Die Klammer begleitet den Direktor überall, seit dieser die zentrale Anlage übernommen hat. Die Arbeiter kennen die beiden fast nur gemeinsam.',
    oath: { when: 'direktor', hp: 8, strength: 2 },
    script: [{ kind: 'guard', amount: 16 }, { kind: 'attack', damage: 19 }, { kind: 'guard', amount: 14 }, { kind: 'sweep', damage: 11 }],
    scriptAlone: [{ kind: 'attack', damage: 24, pick: 'lowest' }, { kind: 'charge', threshold: 22 }, { kind: 'sweep', damage: 23, heavy: true }],
    paired: true,
  },
  {
    id: 'direktor', name: 'Der Direktor', maxHp: 112, tier: 'boss', line: 'Der Direktor leitet einen Teil der Wasserverteilung von Noctum. Seit er die Liefermengen verwaltet, haben sich die Werke ausgebreitet, während die Siedlungen draußen immer weniger erhalten.',
    oath: { when: 'klammer', hp: 8, strength: 2 },
    script: [{ kind: 'attack', damage: 15, store: true }, { kind: 'command' }, { kind: 'charge', threshold: 24 }, { kind: 'attack', damage: 32, release: true, pick: 'highest', heavy: true }],
    scriptAlone: [{ kind: 'sweep', damage: 13 }, { kind: 'command' }, { kind: 'attack', damage: 22, pick: 'lowest', rider: 'wound' }, { kind: 'charge', threshold: 26 }, { kind: 'sweep', damage: 25, heavy: true }, { kind: 'block', amount: 12 }],
    paired: true,
  },
  {
    id: 'eisenphoenix', name: 'Eisenphönix', maxHp: 96, startBlock: 8, tier: 'boss', look: 'arenachampion', line: 'Nach Jahren der Arbeit in den heißesten Hallen von Haus Varr wurde der Eisenphönix zu einem Wahrzeichen der Werkstätten. Seine Geschichte ist in den alten Reparaturbüchern verzeichnet.',
    script: [{ kind: 'attack', damage: 18, store: true }, { kind: 'block', amount: 12 }, { kind: 'sweep', damage: 12 }, { kind: 'attack', damage: 24, release: true }, { kind: 'rest' }],
    rebirth: { hp: 110, strength: 3, cores, script: [{ kind: 'sweep', damage: 14 }, { kind: 'attack', damage: 28, pick: 'lowest' }, { kind: 'block', amount: 13 }, { kind: 'charge', threshold: 20 }, { kind: 'sweep', damage: 21, heavy: true }, { kind: 'rest' }] },
  },
  {
    id: 'druckorakel', name: 'Druckorakel', maxHp: 166, startBlock: 8, tier: 'boss', look: 'direktor', line: 'Haus Ozai ließ das Druckorakel für die Überwachung der zentralen Leitungen errichten. Kaum jemand betritt die Kammer, in der es seitdem seinen Dienst verrichtet.',
    script: [{ kind: 'sweep', damage: 8, builds: true }, { kind: 'sweep', damage: 9, builds: true }, { kind: 'sweep', damage: 11, builds: true }, { kind: 'charge', threshold: 18 }, { kind: 'sweep', damage: 10, heavy: true }, { kind: 'rest' }],
    gauge: 'wave',
  },
  ...cores,

  // ---------- Expedition, Mareen: Schutz, Beute, Signal ----------
  {
    id: 'hafenbastion', name: 'Hafenbastion', maxHp: 34, startBlock: 6, tier: 'normal', look: 'hofgardist', line: 'Die Hafenbastionen dienen Haus Collas als Schutztrupps an den Kaianlagen. Ihr Platz liegt zwischen den empfindlichen Transporten und den Menschen, die sie gefährden könnten.',
    script: [{ kind: 'attack', damage: 15, pick: 'front' }, { kind: 'guard', amount: 9 }, { kind: 'attack', damage: 17, pick: 'front' }, { kind: 'block', amount: 9 }],
    scriptAlone: [{ kind: 'attack', damage: 15 }, { kind: 'attack', damage: 13 }, { kind: 'block', amount: 7 }],
  },
  {
    id: 'nebelschleuser', name: 'Nebelschleuser', maxHp: 26, tier: 'normal', look: 'wasserdieb', line: 'Die Nebelschleuser der Drakaren kennen die Gezeiten und die wenig bewachten Anlegestellen. Sie bringen Wasser an den offiziellen Kontrollen vorbei und verlangen dafür ihren eigenen Preis.',
    script: [{ kind: 'attack', damage: 13, rider: 'jam', pick: 'lowest' }, { kind: 'attack', damage: 15 }, { kind: 'flee' }],
    bounty: 6,
  },
  {
    id: 'siegelwache', name: 'Siegelwache', maxHp: 32, tier: 'normal', look: 'signaltraeger', line: 'Die Siegelwachen von Haus Ozai sollen dafür sorgen, dass sich niemand an den verplombten Wasserbehältern zu schaffen macht. Ihre Befehle werden von den übrigen Wachen sofort befolgt.',
    script: [{ kind: 'attack', damage: 13 }, { kind: 'charge', threshold: 10 }, { kind: 'buff', amount: 2, all: true }, { kind: 'attack', damage: 16 }],
    scriptAlone: [{ kind: 'attack', damage: 13 }, { kind: 'attack', damage: 16 }, { kind: 'rest' }],
  },
  {
    id: 'samenhueterin', name: 'Samenhüterin', maxHp: 28, tier: 'normal', look: 'aufseher', line: 'Die Samenhüterinnen sammeln Heilpflanzen zwischen den trockenen Mauern und Wasserbecken. Sie teilen ihre Vorräte nur mit denen, denen sie vertrauen oder von denen ihr Überleben abhängt.',
    script: [{ kind: 'attack', damage: 11 }, { kind: 'charge', threshold: 10 }, { kind: 'mend', amount: 10 }, { kind: 'guard', amount: 7 }],
    scriptAlone: [{ kind: 'attack', damage: 11 }, { kind: 'block', amount: 7 }],
  },

  // ---------- Expedition, Sahr: Rhythmus, Salz, Glas ----------
  {
    id: 'duenenlaeufer', name: 'Dünenläufer', maxHp: 36, tier: 'normal', look: 'staubreiter', line: 'Die Dünenläufer gehen den Karawanen voraus, um feste Wege und sichere Rastplätze zu finden. Durch ihre Erfahrung können sie selbst bei schlechtem Wetter schnell zwischen den Dünen wechseln.',
    script: [{ kind: 'attack', damage: 15, pick: 'lowest' }, { kind: 'attack', damage: 16, bonus: { when: 'tempo', amount: 2 } }, { kind: 'block', amount: 10 }],
  },
  {
    id: 'salzsammler', name: 'Salzsammler', maxHp: 40, startBlock: 4, tier: 'normal', look: 'schichtlaeufer', line: 'Die Salzsammler von Haus Varr arbeiten in den ausgetrockneten Becken von Sahr. Dort haben sie gelernt, zwischen scharfkantigem Gestein und Salzkristallen zurechtzukommen.',
    script: [{ kind: 'attack', damage: 16, rider: 'wound' }, { kind: 'charge', threshold: 12 }, { kind: 'attack', damage: 26, pick: 'wounded', heavy: true }, { kind: 'rest' }],
  },
  {
    id: 'sandglasmotte', flight: true, name: 'Sandglas-Motte', maxHp: 30, startBlock: 4, tier: 'normal', look: 'glasskorpion', line: 'Die Sandglasmotten verbergen sich tagsüber zwischen den gläsernen Ablagerungen. In der Dämmerung werden ihre schimmernden Flügel sichtbar, wenn sie sich über die Felder bewegen.',
    script: [{ kind: 'sweep', damage: 8 }, { kind: 'attack', damage: 19, pick: 'lowest' }, { kind: 'block', amount: 8 }],
    reacts: { kind: 'plate', from: 9, less: 3 },
  },
  {
    id: 'musterleser', name: 'Musterleser', maxHp: 36, startBlock: 4, tier: 'normal', look: 'nebellaeufer', line: 'Die Musterleser der Mutanten verbringen Jahre damit, Bewegungen und Entscheidungen anderer Menschen zu beobachten. Ihr Wissen wird von vielen Häusern gleichermaßen geschätzt und gefürchtet.',
    script: [{ kind: 'attack', damage: 13 }, { kind: 'charge', threshold: 12 }, { kind: 'attack', damage: 24, pick: 'busiest', heavy: true }, { kind: 'block', amount: 8 }],
  },

  // ---------- Expedition, Noctum: Druck, Befehl, Relais ----------
  {
    id: 'druckmeister', name: 'Druckmeister', maxHp: 44, startBlock: 6, tier: 'normal', look: 'lichtschneider', line: 'Der Druckmeister ist für die großen Anlagen von Haus Varr verantwortlich. In den Werken entscheidet er, wann die Belastung erhöht und wann eine Schicht abgebrochen wird.',
    script: [{ kind: 'attack', damage: 19, rider: 'wound' }, { kind: 'charge', threshold: 16 }, { kind: 'sweep', damage: 14, heavy: true }, { kind: 'block', amount: 12 }, { kind: 'rest' }],
  },
  {
    id: 'vollstreckerin', name: 'Vollstreckerin', maxHp: 46, startBlock: 4, tier: 'normal', look: 'aufseher', line: 'Die Vollstreckerin von Haus Ozai setzt die Entscheidungen der Werkverwaltung durch. Sie führt die Listen über diejenigen, die gegen die Regeln der Rationsausgabe verstoßen haben.',
    script: [{ kind: 'attack', damage: 21, pick: 'lowest', order: true }, { kind: 'attack', damage: 19 }, { kind: 'guard', amount: 10 }, { kind: 'rest' }],
    scriptAlone: [{ kind: 'attack', damage: 21, pick: 'lowest', order: true }, { kind: 'attack', damage: 19 }, { kind: 'block', amount: 10 }, { kind: 'rest' }],
  },
  {
    id: 'relaiswaechter', name: 'Relaiswächter', maxHp: 38, tier: 'normal', look: 'konvoidrohne', line: 'Die Relaiswächter stehen an alten Verteilerstellen zwischen den Werkhöfen. Die Maschinen bewachen ihren Bereich weiter, obwohl ihre ursprünglichen Auftraggeber längst verschwunden sind.',
    script: [{ kind: 'attack', damage: 18, pick: 'busiest' }, { kind: 'guard', amount: 10 }, { kind: 'attack', damage: 19 }, { kind: 'rest' }],
    scriptAlone: [{ kind: 'attack', damage: 18, pick: 'busiest' }, { kind: 'block', amount: 8 }, { kind: 'attack', damage: 19 }],
  },

  // ---------- Expedition, Eliten: je Welt eine eigene Frage ----------
  {
    id: 'flutlotsin', name: 'Flutlotsin', maxHp: 82, startBlock: 6, tier: 'elite', look: 'nebelschleuser', line: 'Die Flutlotsin kennt Mareens gefährliche Wasserwege und leitet die Transporte der Drakaren durch die Strömungen. Sie hat mehr Stürme überstanden als die meisten Kapitäne.',
    script: [{ kind: 'attack', damage: 21, bonus: { when: 'tempo', amount: 2 } }, { kind: 'attack', damage: 18, pick: 'lowest', rider: 'jam' }, { kind: 'charge', threshold: 18 }, { kind: 'sweep', damage: 19, heavy: true }, { kind: 'block', amount: 10 }],
  },
  {
    id: 'vordenker', name: 'Vordenker', maxHp: 102, startBlock: 8, tier: 'elite', look: 'musterleser', line: 'Der Vordenker der Mutanten hat sich darauf spezialisiert, wiederkehrende Entscheidungen vorauszusehen. Auf Sahr wird er von den Karawanen aufgesucht, wenn die nächste Route besonders riskant ist.',
    script: [{ kind: 'sweep', damage: 11 }, { kind: 'charge', threshold: 20 }, { kind: 'attack', damage: 34, pick: 'busiest', heavy: true }, { kind: 'attack', damage: 19, pick: 'lowest' }, { kind: 'block', amount: 12 }],
  },
  {
    id: 'wurzelmutter', name: 'Wurzelmutter', maxHp: 140, startBlock: 8, tier: 'elite', look: 'samenhueterin', line: 'Die Wurzelmutter hat in einer verlassenen Halle eine der wenigen grünen Zufluchtsstätten von Noctum geschaffen. Sie schützt die Lebewesen, die dort unter künstlichem Licht wachsen.',
    script: [{ kind: 'attack', damage: 25, rider: 'wound' }, { kind: 'sweep', damage: 14 }, { kind: 'charge', threshold: 25 }, { kind: 'attack', damage: 38, pick: 'highest', heavy: true }, { kind: 'block', amount: 12 }],
    summon: { at: [0.7, 0.4], unit: bluetenmotte },
  },
  bluetenmotte,
  ...mareenNewEnemies, ...sahrNewEnemies, ...noctumNewEnemies,
];
export const enemyById: Record<string, EnemyDef> = Object.fromEntries(enemies.map((e) => [e.id, e]));
