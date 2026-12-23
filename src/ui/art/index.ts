/** Bildquelle für Figuren: zuerst gelieferte Bilder (über logische IDs), sonst gezeichnete Platzhalter. */
import manifest from '../../content/asset-manifest.json';
import type { FigureDef } from './figure-types';
import { heroFigures, heroPortraits } from './figures-heroes';
import { marenFigures } from './figures-maren';
import { sahrFigures } from './figures-sahr';
import { noctumFigures } from './figures-noctum';

export interface AssetEntry { path: string; width: number; height: number; pivotX?: number; pivotY?: number }
const assets = manifest as Record<string, AssetEntry>;
export const asset = (id: string): AssetEntry | undefined => assets[id];

const figures: Record<string, FigureDef> = { ...heroFigures, ...marenFigures, ...sahrFigures, ...noctumFigures };
const missing: FigureDef = { w: 320, h: 420, svg: '<path d="M160 20c40 0 58 34 52 70l46 60-14 254H76L62 150l46-60c-6-36 12-70 52-70z" fill="#55524C"/>' };

export function figureSize(id: string): { w: number; h: number } {
  const a = asset(`hero/${id}/idle-01`) ?? asset(`enemy/${id}/idle-01`);
  if (a) return { w: a.width, h: a.height };
  const f = figures[id] ?? missing;
  return { w: f.w, h: f.h };
}

/** Muster-IDs je Instanz eindeutig machen, sonst zeigen Kopien auf die (evtl. versteckte) erste Figur. */
let instance = 0;
function unique(markup: string): string {
  const prefix = `i${instance++}-`;
  return markup.replace(/( id="|url\(#|href="#)/g, `$1${prefix}`);
}

function svg(f: FigureDef): string {
  return `<svg viewBox="0 0 ${f.w} ${f.h}" aria-hidden="true">${unique(f.svg)}</svg>`;
}

/** Fehlt oder scheitert ein Bild, bleibt die gezeichnete Figur stehen. */
export function figureEl(id: string): HTMLElement {
  const el = document.createElement('div');
  el.className = 'figure';
  const f = figures[id] ?? missing;
  const a = asset(`hero/${id}/idle-01`) ?? asset(`enemy/${id}/idle-01`);
  if (!a) {
    el.innerHTML = svg(f);
    return el;
  }
  const img = new Image();
  img.alt = '';
  img.onerror = () => { el.innerHTML = svg(f); };
  img.src = `./assets/${a.path}`;
  el.append(img);
  return el;
}

export function portraitEl(id: string): HTMLElement {
  const el = document.createElement('div');
  el.className = 'portrait';
  const fallback = () => { el.innerHTML = `<svg viewBox="0 0 160 160" aria-hidden="true">${heroPortraits[id] ? unique(heroPortraits[id]) : '<circle cx="80" cy="66" r="34" fill="#8A857A"/><path d="M20 160c6-44 30-58 60-58s54 14 60 58z" fill="#8A857A"/>'}</svg>`; };
  const a = asset(`hero/${id}/portrait`);
  if (!a) { fallback(); return el; }
  const img = new Image();
  img.alt = '';
  img.onerror = fallback;
  img.src = `./assets/${a.path}`;
  el.append(img);
  return el;
}
