import type { WorldDef } from '../../content/worlds';
import { assetUrl } from './index';

type WorldId = WorldDef['id'];
type StationKind = 'rest' | 'shop';

export const worldVisuals = {
  maren: {
    terrain: 'Regennasse Küstenfestungen',
    rest: { title: 'Lagerfeuer am Hafen', subtitle: 'Im Windschutz des Hafens könnt ihr eure nasse Kleidung trocknen und die Ausrüstung richten.' },
    shop: { title: 'Hafenmarkt', subtitle: 'Am Kai bieten Fischer und Reisende zwischen Netzen und Fässern ihre Waren an.', meal: 'Warmer Hafeneintopf' },
  },
  sahr: {
    terrain: 'Dünen und Wasserkarawanen',
    rest: { title: 'Lagerfeuer im Fels', subtitle: 'Unter einem Felsvorsprung findet ihr Schutz vor dem Wind; im Stein steckt noch die Wärme des Tages.' },
    shop: { title: 'Wüstenbasar', subtitle: 'Unter den Markisen verkaufen die Karawanen nur das, was sie für ihren nächsten Marsch entbehren können.', meal: 'Karawanenmahl' },
  },
  noctum: {
    terrain: 'Werkhöfe und Industrieschluchten',
    rest: { title: 'Lagerfeuer im Werkhof', subtitle: 'In einem stillgelegten Werkhof findet ihr einen ruhigen Platz, an dem die Rohrleitungen noch etwas Wärme abgeben.' },
    shop: { title: 'Werksmarkt', subtitle: 'Die Arbeiter tauschen Ersatzteile und Wasser, das sie nach ihrer Schicht übrig haben.', meal: 'Warme Schichtration' },
  },
} as const satisfies Record<WorldId, { terrain: string; rest: {title:string;subtitle:string}; shop: {title:string;subtitle:string;meal:string} }>;

/** Die bestehenden generischen Art-IDs bleiben der Fallback, falls ein Paket fehlt. */
export function stationArtId(kind: StationKind, world: WorldId): string {
  const variant = `screen/${kind}/${world}`;
  return assetUrl(variant) ? variant : `screen/${kind}/art`;
}
