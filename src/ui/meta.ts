/** Fortschritt und Einstellungen über Runs hinweg. Funktioniert auch ohne Speicher. */
import { loadRun, serializeRun } from '../core/save';
import type { RunState } from '../core/run';
import type { Standing } from '../core/unlocks';

export interface Meta extends Standing {
  runs: number;
  /** Die letzte Aufstellung, als Vorschlag für den nächsten Run. */
  team?: string[];
  tutorialDone: boolean;
  sound: boolean;
  /** Musik lässt sich getrennt abschalten, die Geräusche bleiben. */
  music: boolean;
  fast: boolean;
  motion: boolean;
  /** Illustrierte Figuren statt Scherenschnitt. */
  illustrated: boolean;
  /** Ausführliche Kampfansicht. Fehlt der Eintrag wie in alten Ständen, gilt die ruhige. */
  combatDetails?: boolean;
  /** Gegner, deren Eigenart schon einmal erklärt wurde. */
  met: string[];
}

const RUN = 'tslay.run', META = 'tslay.meta';
const fresh = (): Meta => ({ runs: 0, wins: 0, unlocked: 0, tutorialDone: false, sound: true, music: true, fast: false, motion: !matchMedia('(prefers-reduced-motion: reduce)').matches, illustrated: true, best: 0, met: [] });

const read = (k: string): string | null => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string | null): void => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* Ohne Speicher läuft das Spiel weiter. */ } };

export function loadMeta(): Meta {
  try {
    return { ...fresh(), ...(JSON.parse(read(META) ?? '{}') as Partial<Meta>) };
  } catch {
    return fresh();
  }
}
export const saveMeta = (m: Meta): void => write(META, JSON.stringify(m));
export const loadSavedRun = (): RunState | null => loadRun(read(RUN));
/** Liegt ein Spielstand vor, der nicht mehr passt? */
export const hasBrokenRun = (): boolean => read(RUN) !== null && loadSavedRun() === null;
export const saveRun = (r: RunState | null): void => write(RUN, r ? serializeRun(r) : null);
