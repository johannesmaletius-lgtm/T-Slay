/** Figuren, die sprechen, statt zu kämpfen: Rovan und die vier Hüter. Fehlt ein Bild, fehlt nur die Figur, nie der Text. */
import type { ContractDef } from '../content/contracts';
import { assetUrl } from './art';
import { h } from './dom';

export const guideUrl = (guide: string): string | null => assetUrl(`guide/${guide}/figure`);

export function guideEl(guide: string, cls: string): HTMLElement | null {
  const src = guideUrl(guide);
  return src ? h(`div.${cls}`, { 'data-guide': guide, 'aria-hidden': 'true' }, h('img', { src, alt: '', draggable: 'false', onerror: (e: Event) => (e.currentTarget as Element).parentElement?.remove() })) : null;
}

/** Dieselbe große Darstellung für einen Helden. */
export const heroLarge = (id: string): HTMLElement | null => { const src = assetUrl(`hero/${id}/idle-01`); return src ? h('div.figure-large', { 'aria-hidden': 'true' }, h('img', { src, alt: '', draggable: 'false' })) : null; };

/** Eine Figur groß, daneben ihr Name und höchstens drei Sätze. */
export const portraitScreen = (figure: HTMLElement | null, name: string, sub: string, text: string, ways: HTMLElement[]): HTMLElement =>
  h('div.welcome', figure, h('div.words', h('p.count', sub), h('h1.huge', name), h('p.story', text), h('div.actions', ...ways)));

/** Zahl und Einheit bleiben auf einer Zeile. */
const tight = (s: string) => s.replace(/(\d) (%|LP|Block)/g, '$1\u00a0$2');

/** Vorteil und Preis stehen überall gleich nebeneinander, der Preis nie nur in einer anderen Farbe. */
export const bargain = (c: ContractDef, price: string): HTMLElement =>
  h('span.bargain', h('span', h('b', 'Segen'), tight(c.gain)), h('span.price-line', h('b', 'Preis'), tight(price)));
