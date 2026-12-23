import type { WorldDef } from '../../content/worlds';
import { assetUrl } from './index';

type WorldId = WorldDef['id'];
type StationKind = 'rest' | 'shop';

export const worldVisuals = {
  maren: {
    terrain: 'Regennasse Küstenfestungen',
    rest: { title: 'Lagerfeuer am Hafen', subtitle: 'Der Wind bleibt draußen.' },
    shop: { title: 'Hafenmarkt', subtitle: 'Zwischen Netzen, Kisten und Wasserfässern.', meal: 'Warmer Hafeneintopf' },
  },
  sahr: {
    terrain: 'Dünen und Wasserkarawanen',
    rest: { title: 'Lagerfeuer im Fels', subtitle: 'Die Steine halten noch die Wärme des Tages.' },
    shop: { title: 'Wüstenbasar', subtitle: 'Unter den Markisen wird um jeden Tropfen gefeilscht.', meal: 'Karawanenmahl' },
  },
  noctum: {
    terrain: 'Werkhöfe und Industrieschluchten',
    rest: { title: 'Lagerfeuer im Werkhof', subtitle: 'Eine warme Nische zwischen stillgelegten Leitungen.' },
    shop: { title: 'Werksmarkt', subtitle: 'Wasser und Werkzeug wechseln hier die Besitzer.', meal: 'Warme Schichtration' },
  },
} as const satisfies Record<WorldId, { terrain: string; rest: {title:string;subtitle:string}; shop: {title:string;subtitle:string;meal:string} }>;

/** Die bestehenden generischen Art-IDs bleiben der Fallback, falls ein Paket fehlt. */
export function stationArtId(kind: StationKind, world: WorldId): string {
  const variant = `screen/${kind}/${world}`;
  return assetUrl(variant) ? variant : `screen/${kind}/art`;
}
