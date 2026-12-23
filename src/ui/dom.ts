type Child = Node | string | number | null | undefined | false;
type Props = Record<string, unknown> & { class?: string; html?: string };

/** Screenreader brauchen `aria-*` als "true"/"false", normale Schalter sind leer oder fehlen. */
export const attrValue = (k: string, v: unknown): string | null =>
  v === undefined || v === null ? null : typeof v !== 'boolean' ? String(v) : k.startsWith('aria-') ? String(v) : v ? '' : null;

/** Winziger DOM-Helfer: `h('button.cta', { onclick }, 'Los')`. Text wird nie als Markup gelesen, außer über `html`. */
export function h<K extends keyof HTMLElementTagNameMap>(sel: K | string, props?: Props | Child, ...kids: Child[]): HTMLElement {
  const [tag, ...classes] = sel.split('.');
  const el = document.createElement(tag || 'div');
  if (classes.length) el.className = classes.join(' ');
  if (props !== null && typeof props === 'object' && !(props instanceof Node)) {
    for (const [k, v] of Object.entries(props)) {
      const value = attrValue(k, v);
      if (value === null) continue;
      if (k === 'class') el.className = `${el.className} ${String(v)}`.trim();
      else if (k === 'html') el.innerHTML = String(v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v as EventListener);
      else if (k === 'style') el.style.cssText = String(v);
      else el.setAttribute(k, value);
    }
  } else if (props !== undefined) kids.unshift(props as Child);
  for (const c of kids) if (c !== null && c !== undefined && c !== false) el.append(c instanceof Node ? c : String(c));
  return el;
}

export const clear = (el: Element): void => el.replaceChildren();
