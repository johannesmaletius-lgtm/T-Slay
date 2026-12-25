import { h } from './dom';
import { icon } from './art/icons';
import type { NodeType } from '../core/map';
import type { SkillInfo } from '../core/battle';
import { describeSkill, skillMeta } from './text';

export type Explanation = { title: string; text: string };
export const help = (title: string, text: string, direct = false) => ({
  'data-help-title': title, 'data-help': text, 'data-help-direct': direct ? '' : undefined,
});

export const nodeHelp: Record<NodeType, string> = {
  battle: 'Ein normaler Kampf. Gegner zeigen ihre nächste Absicht. In der Expedition gibt es nicht nach jedem normalen Kampf eine Verbesserung.',
  elite: 'Ein schwererer, optionaler Kampf. Dafür gibt es eine bessere Belohnung, darunter eine neue Technik oder ein Fundstück.',
  rest: 'Hier kann das Team LP regenerieren, eine Fähigkeit verbessern oder eine andere Technik lernen.',
  event: 'Eine Begegnung mit mehreren Entscheidungen. Lies die Folgen jeder Option, bevor du dich entscheidest.',
  shop: 'Wasser gegen Verbesserungen, Techniken, Gegenstände und Fundstücke tauschen. Preise und Folgen stehen auf den Karten.',
  boss: 'Der stärkste Gegner dieser Welt. Nach einem Sieg geht es zur nächsten Welt oder zum Ende der Expedition.',
};

export function describeBattleSkill(info: SkillInfo, energy: number, why: string | null, mod?: string): string {
  const target = ({
    'self': 'Der handelnde Held selbst.',
    'living-enemy': 'Ein lebender Gegner.',
    'living-ally': 'Ein lebender Held.',
    'all-living-allies': 'Alle lebenden Helden.',
    'enemy-with-direct-attack-intent': 'Ein Gegner, der einen Angriff ankündigt.',
    'enemy-with-single-target-attack-intent': 'Ein Gegner mit angekündigtem Einzelangriff.',
  } as Record<string, string>)[info.def.target] ?? 'Ziel gemäß Vorschau.';
  return [describeSkill(info.def), `Grundwert: ${skillMeta(info.def)}.`,
    `Jetzt: ${info.cost} Energie von ${energy} verfügbar. ` + (info.lockedRounds > 0 ? `Noch ${info.lockedRounds} ${info.lockedRounds === 1 ? 'Runde' : 'Runden'} Pause.` : info.usedNow ? 'In dieser Runde schon eingesetzt.' : info.usesLeft === 0 ? 'In diesem Kampf verbraucht.' : 'Bereit.'),
    info.cost > info.def.cost ? 'Störung verteuert den Einsatz.' : info.cost < info.def.cost ? 'Eine Gravur verbilligt diesen Einsatz.' : '',
    Number.isFinite(info.usesLeft) ? `Noch ${info.usesLeft}× in diesem Kampf.` : '',
    `Ziel: ${target}`, mod ? `Gravur: ${mod}` : '', why ? `Nicht einsetzbar: ${why}.` : '',
    'Die Vorschau am Ziel zeigt den tatsächlichen Effekt; erst die Zielwahl führt die Aktion aus.',
  ].filter(Boolean).join('\n\n');
}

function explanation(el: Element, fallback: boolean): Explanation | null {
  const direct = el.closest<HTMLElement>('[data-help-direct]');
  const explicit = direct ?? el.closest<HTMLElement>('[data-help]') ?? el.closest<HTMLElement>('[title]');
  if (explicit?.dataset.help) {
    const price = explicit.querySelector<HTMLElement>('.price')?.title;
    return { title: explicit.dataset.helpTitle || 'Erklärung', text: explicit.dataset.help + (price ? '\n\nPreis/Status: ' + price : '') };
  }
  const tooltip = explicit?.title ? explicit : null;
  if (tooltip?.title) {
    const title = tooltip.title;
    const colon = title.indexOf(': ');
    return colon > 0 ? { title: title.slice(0, colon), text: title.slice(colon + 2) } : { title: 'Erklärung', text: title };
  }
  if (!fallback) return null;
  const item = el.closest<HTMLElement>('button,.card,.mate,.aim,.trek');
  if (!item) return null;
  const name = item.querySelector<HTMLElement>('.name,.title')?.innerText || item.getAttribute('aria-label') || 'Diese Auswahl';
  const lines = item.innerText.trim();
  return lines ? { title: name, text: lines + '\n\nIm Erklärmodus wird diese Auswahl nicht ausgelöst.' } : null;
}

function modal(x: Explanation, close: () => void): HTMLElement {
  const panel = h('div.help-panel', h('div.help-panel-top', h('p.kicker', 'Spielhilfe'), h('button.x', { type: 'button', 'aria-label': 'Erklärung schließen', onclick: close, html: icon('close') })),
    h('h2', { id: 'help-title' }, x.title), ...x.text.split('\n\n').map((p) => h('p.help-copy', p)),
    h('button.cta', { type: 'button', onclick: close }, 'Verstanden'));
  const box = h('div.modal.context-help', { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'help-title' }, panel);
  box.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const buttons = panel.querySelectorAll<HTMLButtonElement>('button');
    if (e.shiftKey && document.activeElement === buttons[0]) { e.preventDefault(); buttons[buttons.length - 1]!.focus(); }
    else if (!e.shiftKey && document.activeElement === buttons[buttons.length - 1]) { e.preventDefault(); buttons[0]!.focus(); }
  });
  return box;
}

/** Erklären statt auslösen: diese Ebene kennt und verändert keinen Run-Zustand. */
export class ContextHelp {
  private active = false;
  private notice = h('div.help-notice', { role: 'status', hidden: true }, 'Erklärmodus · Element antippen oder mit Tab wählen · Esc beendet');
  private disabled: HTMLButtonElement[] = [];

  /** `open` erfährt auch, worauf getippt wurde und ob das Fragezeichen an war. */
  constructor(private main: HTMLElement, private open: (el: HTMLElement, on: Element, asked: boolean) => void, private close: () => void) {
    main.before(this.notice);
    main.addEventListener('click', this.onClick, { capture: true });
    main.addEventListener('keydown', (e) => {
      const t = e.target as HTMLElement;
      if ((e.key === 'Enter' || e.key === ' ') && t.matches('[data-help-direct][tabindex="0"]:not(button)')) {
        e.preventDefault(); t.click();
      }
    });
    // Befehle des Kampfes dürfen im aktiven Erklärmodus nicht mitlesen.
    addEventListener('keydown', (e) => {
      if (!this.active) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); this.reset(); }
      else if (e.key !== 'Tab' && e.key !== 'Enter' && e.key !== ' ') { e.stopImmediatePropagation(); }
      else if (e.key === ' ' || e.key === 'Enter') { e.stopPropagation(); if (!(document.activeElement instanceof HTMLButtonElement)) { e.preventDefault(); if (document.activeElement instanceof HTMLElement) document.activeElement.click(); } }
    }, { capture: true });
  }

  button(): HTMLElement {
    return h('button.icon-btn.help-toggle', { type: 'button', 'aria-label': 'Erklärmodus', 'aria-pressed': false, title: 'Erklärmodus: zeige, was etwas tut', onclick: () => this.active ? this.reset() : this.start() }, '?');
  }

  private start(): void {
    // Ein laufender Animationszug bleibt unverändert. Währenddessen nicht auswählen.
    if (this.main.querySelector('.battle.busy')) return;
    this.active = true;
    // Auch unerreichbare Kartenorte sind zum Anschauen fokussierbar, aber nie ausführbar.
    this.disabled = [...this.main.querySelectorAll<HTMLButtonElement>('button:disabled[data-help]')];
    this.disabled.forEach((b) => { b.disabled = false; b.classList.add('help-locked'); });
    this.render();
  }

  reset(): void {
    this.active = false;
    this.disabled.forEach((b) => { b.disabled = true; b.classList.remove('help-locked'); });
    this.disabled = [];
    this.render();
  }

  private render(): void {
    this.main.classList.toggle('help-mode', this.active);
    this.notice.hidden = !this.active;
    this.main.querySelectorAll('.help-toggle').forEach((b) => b.setAttribute('aria-pressed', String(this.active)));
  }

  private onClick = (ev: MouseEvent): void => {
    const t = ev.target;
    if (!(t instanceof Element) || t.closest('.help-toggle,.coach')) return;
    const direct = t.closest('[data-help-direct]');
    // Bei bereits gewählter Fähigkeit behält die normale Zielauswahl Vorrang.
    if (!this.active && (!direct || t.closest('.stage.targeting'))) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    const x = explanation(t, this.active);
    if (!x) return; // Auch blanke Klicks im Erklärmodus haben keine Spielwirkung.
    const asked = this.active;
    this.reset();
    this.open(modal(x, this.close), t, asked);
  };
}
