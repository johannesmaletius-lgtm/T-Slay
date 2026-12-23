import { SAVE_VERSION, type RunState } from './run';

export function serializeRun(r: RunState): string {
  return JSON.stringify(r);
}

/** Gibt nur Spielstände zurück, die zur aktuellen Version passen und vollständig wirken. */
export function loadRun(text: string | null): RunState | null {
  if (!text) return null;
  try {
    const r = JSON.parse(text) as Partial<RunState>;
    if (r?.version !== SAVE_VERSION || !r.map?.nodes?.length || !r.team?.length || !r.hp || !r.screen) return null;
    if (r.screen === 'battle' && !r.battle?.heroes) return null;
    return r as RunState;
  } catch {
    return null;
  }
}
