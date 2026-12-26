import roster from '../../docs/gameplay/hero-roster-v1.json';
import p15 from '../../docs/gameplay/p15-additions.json';
import { altById, alternatives } from './alternatives';
import { p27Heroes } from './p27-heroes';
import type { HeroDef, SkillDef } from '../core/types';

/** Die Werte stehen in den beiden gemeinsamen JSON-Dateien, die der vier Neuen in `p27-heroes.ts`. Die ersten vier sind das Startteam. */
export const heroes: HeroDef[] = [...roster.heroes, ...p15.newHeroes, ...p27Heroes] as unknown as HeroDef[];
/** Ein Satz pro Held erklärt den eigentlichen Spielplan, nicht die bloße Rolle. */
export const heroIdentity: Record<string, string> = {
  kael: 'Deckung stellen, gegnerische Schläge abfangen und nach gebrochenem Schild kontern. Eigener Block wird mit Schildbrecher zum Angriff.',
  nyra: 'Marken vorbereiten, in die Angriffe anderer einsteigen und geschwächte oder angeätzte Gegner erledigen.',
  veyr: 'Angriffe entschärfen, Vorhersagen erfüllen und mit Fragmentstoß Marken für das Team stehen lassen.',
  sera: 'Zweimal je Kampf akut retten, Zustände entfernen und mit erlernten Techniken Energie gewinnen.',
  ilyan: 'Vorhandenen Block dahin verschieben, wo er gebraucht wird, und die nächste Runde vorbereiten.',
  rask: 'Ätzung aufbauen. Seine indirekten Treffer lassen Marken für andere stehen; Ätzung arbeitet am Rundenende weiter oder wird von Nyra und anderen Spezialisten für Ätzbruch verbraucht.',
  talia: 'Vor dem nächsten Schlag vorsorgen: Notkeime heilen nach einem überlebten Treffer, Heilkranz heilt sofort und in der Folgerunde.',
  zahir: 'Andere Helden zum entscheidenden Treffer anspornen und ihre Pausen verkürzen. Reihenfolge ist seine Stärke.',
  orven: 'Den Schlag für einen anderen einstecken, solange der eigene Panzer hält. Gegen Angriffe auf alle hilft er kaum.',
  jarek: 'Die Runde eröffnen: Wen noch niemand getroffen hat, den trifft Jarek härter. Danach setzen die anderen nach.',
  miren: 'Zurückholen, was gerade verloren ging: Entzug heilt nur LP aus der letzten Gegnerphase und nur, wenn der Biss durch den Block kommt.',
  neris: 'Energie auf morgen verschieben oder von morgen leihen und unterwegs etwas Wasser auffangen.',
};
export const teamEnergy: number = roster.teamEnergyPerRound;
export const heroById: Record<string, HeroDef> = Object.fromEntries(heroes.map((h) => [h.id, h]));
export const skillById: Record<string, SkillDef> = Object.fromEntries([...heroes.flatMap((h) => h.skills), ...alternatives].map((s) => [s.id, s]));
export const ownerOf: Record<string, string> = Object.fromEntries([...heroes.flatMap((h) => h.skills.map((s) => [s.id, h.id])), ...alternatives.map((a) => [a.id, a.hero])]);
/** Die drei ausgerüsteten Fähigkeiten eines Helden in fester Reihenfolge. */
export const loadout = (heroId: string, learned: readonly string[] = []): SkillDef[] =>
  heroById[heroId]!.skills.map((s) => altById[learned.find((id) => altById[id]?.replaces === s.id) ?? ''] ?? s);
export const startTeam: string[] = ['kael', 'nyra', 'veyr', 'sera'];
/** Je gewonnenem Run kommt einer dazu, in dieser Reihenfolge. */
export const unlockOrder: string[] = [...p15.unlockOrder, ...p27Heroes.map((h) => h.id)];
