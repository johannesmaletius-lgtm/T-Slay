import roster from '../../docs/gameplay/hero-roster-v1.json';
import p15 from '../../docs/gameplay/p15-additions.json';
import { altById, alternatives } from './alternatives';
import type { HeroDef, SkillDef } from '../core/types';

/** Einzige Quelle der Heldenwerte sind die beiden gemeinsamen JSON-Dateien. Die ersten vier sind das Startteam. */
export const heroes: HeroDef[] = [...roster.heroes, ...p15.newHeroes] as unknown as HeroDef[];
/** Ein Satz pro Held erklärt den eigentlichen Spielplan, nicht die bloße Rolle. */
export const heroIdentity: Record<string, string> = {
  kael: 'Deckung stellen und Angriffe auf vorbereitete Schilde lenken. Mit Schildbrecher und Schildramme wird eigener Block zum Angriff.',
  nyra: 'Marken vorbereiten, geschwächte Feinde jagen und mit dem Todesstoß Energie zurückholen.',
  veyr: 'Absichten verändern und den richtigen Moment vorhersagen. Schwächt gegnerische Angriffe oder lenkt einen kräftigen Einzelschlag zurück auf den Angreifer.',
  sera: 'Akut heilen, Zustände entfernen und den Energievorrat mit Druckreserve wieder auffüllen.',
  ilyan: 'Vorhandenen Block dahin verschieben, wo er gebraucht wird, und die nächste Runde vorbereiten.',
  rask: 'Ätzung aufbauen. Seine indirekten Treffer lassen Marken für andere stehen; Ätzung arbeitet am Rundenende weiter.',
  talia: 'Vor dem nächsten Schlag vorsorgen. Heilung keimt erst in der nächsten Runde; verletzte Helden müssen bis dahin überleben.',
  zahir: 'Andere Helden zum entscheidenden Treffer anspornen und ihre Pausen verkürzen. Reihenfolge ist seine Stärke.',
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
export const unlockOrder: string[] = p15.unlockOrder;
