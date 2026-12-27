/** Bildquelle: zuerst gelieferte Bilder (über logische IDs), sonst die gezeichneten Figuren. */
import manifest from '../../content/asset-manifest.json';
import { enemyById } from '../../content/enemies';
import { worlds } from '../../content/worlds';
import type { FigureDef } from './figure-types';
import { heroFigures, heroPortraits } from './figures-heroes';
import { marenFigures } from './figures-maren';
import { sahrFigures } from './figures-sahr';
import { noctumFigures } from './figures-noctum';

interface WorldPaths { path: string; colorPath?: string; dayPath?: string; inkPath?: string }
interface Pose extends WorldPaths { x: number; y: number; w: number; h: number }
export interface AssetEntry extends WorldPaths { w: number; h: number; pose?: Pose }
const assets = manifest as Record<string, AssetEntry>;
type ArtWorld = 'title' | 'maren' | 'sahr' | 'noctum';
let artWorld: ArtWorld = 'title';
/**
 * Mareen zeigt die echten Originalfarben, Sahr dieselben Figuren im gelben Wüstenlicht.
 * Noctum nutzt ein eigenes dunkles Pixelraster. Der Titel und alte Assets bleiben im bisherigen Look.
 */
export const setArtWorld = (world: ArtWorld): void => { artWorld = world; };
const artPath = (a: WorldPaths): string => artWorld === 'maren' || artWorld === 'sahr' ? a.dayPath ?? a.colorPath ?? a.path : artWorld === 'noctum' ? a.inkPath ?? a.path : a.path;
/** Bild zu einer logischen ID, erzeugt von `npm run assets`. */
export const assetUrl = (id: string): string | null => (assets[id] ? `./assets/${artPath(assets[id])}` : null);

/** Illustrierte Figuren (Paket James) oder die gezeichneten Scherenschnitte. */
let illustrated = true;
export const setIllustrated = (on: boolean): void => { illustrated = on; };
/** Gegner ohne eigenes Bild leihen sich eins: das eines anderen Gegners oder ein Teil eines Arenabilds. */
const lookOf = (id: string): string => (assets[`enemy/${id}/idle-01`] ? id : enemyById[id]?.look ?? id);
const bitmap = (id: string): AssetEntry | undefined => (illustrated ? assets[`hero/${id}/idle-01`] ?? assets[`enemy/${lookOf(id)}/idle-01`] ?? assets[lookOf(id)] : undefined);
/** Hintergrund eines Bosskampfs, mit oder ohne getrennt bewegliche Teile. Ein Boss mit eigener Arena bringt sie mit. */
export const arenaUrl = (world: string, boss: string): string | null => {
  if (!illustrated) return null;
  const own = assetUrl(`boss/${boss}/arena`);
  if (own) return own;
  // Wüstenschatten und Direktor sind selbst die riesige Kulisse, nicht der Hintergrund der anderen Bosse ihrer Welt.
  if (!boss.startsWith('wuestenschatten') && !worlds.find((w) => w.id === world)?.encounters.boss[0]!.includes(boss)) return null;
  return assetUrl(`boss/${world}/body`) ?? assetUrl(`boss/${world}/arena`);
};

/** Lädt im Voraus, damit im Kampf nichts nachploppt. */
export function preload(ids: string[]): void {
  for (const id of ids) {
    const a = bitmap(id) ?? assets[id];
    for (const item of [a, a?.pose]) if (item) new Image().src = `./assets/${artPath(item)}`;
  }
}

const figures: Record<string, FigureDef> = { ...heroFigures, ...marenFigures, ...sahrFigures, ...noctumFigures };
// Ohne eigenen Scherenschnitt steht für den Gezeitenrichter der andere Collas-Kommandant.
figures['gezeitenrichter'] = figures['schildkommandant']!;
figures['boss/sahr/claw-left'] = figures['boss/sahr/claw-right'] = figures['wuestenschatten']!;
// Die Kerne des Eisenphönix: spitz und schmal gegen rund und breit, auch ohne Farbe zu unterscheiden.
figures['glutkern_kraft'] = { w: 100, h: 185, svg: '<path d="M50 4L68 70L96 58L74 108L84 181H16L26 108L4 58L32 70Z" fill="#1B1B1D" stroke="#EBE4D3" stroke-width="5" stroke-linejoin="round"/><path d="M56 62L34 112H49L42 158L68 100H52Z" fill="#F6C21C"/>' };
figures['glutkern_schild'] = { w: 160, h: 145, svg: '<circle cx="80" cy="72" r="67" fill="#1B1B1D" stroke="#EBE4D3" stroke-width="6"/><circle cx="80" cy="72" r="42" fill="none" stroke="#8A857A" stroke-width="8"/><circle cx="80" cy="72" r="17" fill="#F6C21C"/>' };
/** Der Scherenschnitt einer Figur. Wer nur ein illustriertes Bild hat, leiht sich weiter den Umriss aus `look`, auch über mehrere Ecken. */
export const silhouetteId = (id: string): string | null => { const look = enemyById[id]?.look; return figures[id] ? id : look ? silhouetteId(look) : null; };
const missing: FigureDef = { w: 320, h: 420, svg: '<path d="M160 20c40 0 58 34 52 70l46 60-14 254H76L62 150l46-60c-6-36 12-70 52-70z" fill="#55524C"/>' };

export function figureSize(id: string): { w: number; h: number } {
  const { w, h } = bitmap(id) ?? figures[silhouetteId(id) ?? ''] ?? missing, d = enemyById[id];
  // Eine Elite mit geliehener Figur steht größer da, sonst hielte man sie für ihr Vorbild.
  const k = d?.tier === 'elite' && d.look && lookOf(id) !== id ? 1.14 : 1;
  return { w: Math.round(w * k), h: Math.round(h * k) };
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

function picture(path: string, onFail: () => void): HTMLImageElement {
  const img = new Image();
  img.alt = '';
  img.draggable = false;
  img.onerror = onFail;
  img.src = `./assets/${path}`;
  return img;
}

/** Fehlt oder scheitert ein Bild, bleibt die gezeichnete Figur stehen. */
export function figureEl(id: string): HTMLElement {
  const el = document.createElement('div');
  el.className = 'figure';
  const f = figures[silhouetteId(id) ?? ''] ?? missing, a = bitmap(id);
  if (!a) {
    el.innerHTML = svg(f);
    return el;
  }
  const idle = picture(artPath(a), () => { el.className = 'figure'; el.innerHTML = svg(f); });
  idle.className = 'idle';
  el.append(idle);
  if (a.pose) {
    const pose = picture(artPath(a.pose), () => { pose.remove(); el.classList.remove('has-pose'); });
    pose.className = 'pose';
    pose.style.cssText = `left:${a.pose.x}%;top:${a.pose.y}%;width:${a.pose.w}%;height:${a.pose.h}%`;
    el.classList.add('has-pose');
    el.append(pose);
  }
  return el;
}

export function portraitEl(id: string): HTMLElement {
  const el = document.createElement('div');
  el.className = 'portrait';
  const drawn = () => { el.innerHTML = `<svg viewBox="0 0 160 160" aria-hidden="true">${heroPortraits[id] ? unique(heroPortraits[id]) : '<circle cx="80" cy="66" r="34" fill="#8A857A"/><path d="M20 160c6-44 30-58 60-58s54 14 60 58z" fill="#8A857A"/>'}</svg>`; };
  const a = illustrated ? assets[`hero/${id}/portrait`] : undefined;
  if (a) el.append(picture(artPath(a), drawn));
  else drawn();
  return el;
}
