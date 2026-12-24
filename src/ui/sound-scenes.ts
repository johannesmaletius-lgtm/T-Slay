/** Welche Musik und Kulisse zu welchem Bildschirm gehört. Ohne Browser, damit es sich testen lässt. */
import type { WorldDef } from '../content/worlds';

export type World = WorldDef['id'];
export type Music = World | `boss-${World}` | 'title' | 'elite' | 'rest' | 'event';
export type Ambience = World | `market-${World}` | 'fire';
export interface Scene { music: Music | null; ambience: Ambience | null }

export const titleScene: Scene = { music: 'title', ambience: null };

export function sceneFor(screen: string, world: World, tier?: string | null): Scene {
  switch (screen) {
    case 'battle': return { music: tier === 'boss' ? `boss-${world}` : tier === 'elite' ? 'elite' : world, ambience: world };
    case 'rest': return { music: 'rest', ambience: 'fire' };
    case 'shop': return { music: 'event', ambience: `market-${world}` };
    case 'event': return { music: 'event', ambience: world };
    default: return { music: world, ambience: world };
  }
}

const beasts = new Set(['brutling', 'brutmeister', 'bluetenmotte', 'glasskorpion', 'glasstachel', 'sandglasmotte', 'wundschakal', 'wuestenschatten_linke_klaue', 'wuestenschatten_rechte_klaue']);
const machines = new Set(['konvoidrohne', 'erntekoloss', 'stanzdrohne', 'leitungsdrohne', 'relaiswaechter', 'pressenpanzer', 'eisenphoenix']);
/** Tiere fauchen, Maschinen zischen, alle anderen holen mit der Klinge aus. */
export const strikeOf = (defId: string): 'beast' | 'machine' | 'swing' => (beasts.has(defId) ? 'beast' : machines.has(defId) ? 'machine' : 'swing');
