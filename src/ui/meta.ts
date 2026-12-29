/** Fortschritt und Einstellungen über Runs hinweg. Funktioniert auch ohne Speicher. */
import { loadRun, serializeRun } from '../core/save';
import type { RunState } from '../core/run';
import type { Standing } from '../core/unlocks';

/** Regler der Einstellungen, jeweils 0 bis 100. */
export interface Volume { master: number; music: number; effects: number; ambience: number }

export interface Meta extends Standing {
  runs: number;
  /** Die letzte Aufstellung, als Vorschlag für den nächsten Run. */
  team?: string[];
  tutorialDone: boolean;
  sound: boolean;
  volume: Volume;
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
const full: Volume = { master: 100, music: 100, effects: 100, ambience: 100 };
const fresh = (): Meta => ({ runs: 0, wins: 0, unlocked: 0, tutorialDone: false, sound: true, volume: { ...full }, fast: false, motion: !matchMedia('(prefers-reduced-motion: reduce)').matches, illustrated: true, best: 0, met: [] });

const read = (k: string): string | null => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string | null): void => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* Ohne Speicher läuft das Spiel weiter. */ } };

/** Alte Stände kannten nur einen Schalter für die Musik. War er aus, steht ihr Regler jetzt auf null. */
function volumeOf(saved: { volume?: Partial<Volume>; music?: boolean }): Volume {
  const from: Partial<Volume> = saved.volume ?? (saved.music === false ? { music: 0 } : {});
  const level = (k: keyof Volume) => { const v = from[k]; return typeof v === 'number' && Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : full[k]; };
  return { master: level('master'), music: level('music'), effects: level('effects'), ambience: level('ambience') };
}

export function loadMeta(): Meta {
  try {
    const { music, ...saved } = JSON.parse(read(META) ?? '{}') as Partial<Meta> & { music?: boolean };
    return { ...fresh(), ...saved, volume: volumeOf({ volume: saved.volume, music }) };
  } catch {
    return fresh();
  }
}
export const saveMeta = (m: Meta): void => write(META, JSON.stringify(m));
export const loadSavedRun = (): RunState | null => loadRun(read(RUN));
/** Liegt ein Spielstand vor, der nicht mehr passt? */
export const hasBrokenRun = (): boolean => read(RUN) !== null && loadSavedRun() === null;
export const saveRun = (r: RunState | null): void => write(RUN, r ? serializeRun(r) : null);
