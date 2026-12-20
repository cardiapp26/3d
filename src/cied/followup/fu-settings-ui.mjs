/**
 * Settings dialog of the follow-up console (cied/#/followup): mode, lower rate, AV delay and,
 * per chamber, output, pulse width and sensitivity. Every change is applied at once through
 * `onChange(patch)`; the model reacts on the next beat.
 */
import { h, num } from './fu-dom.mjs';
import { OPTIONS, DEVICE_MODES, sensOptions } from './fu-options.mjs';

const NUMERIC = Object.freeze(['lowerRate', 'avDelay', 'output', 'pw', 'sens']);
const digitsOf = (v) => (Math.round(v * 100) % 10 ? 2 : Math.round(v * 10) % 10 ? 1 : v < 10 && !Number.isInteger(v) ? 1 : 0);

function select(doc, field, value, values, label, lang) {
  const node = h(doc, 'select', { 'data-fu-field': field });
  for (const v of values) {
    const text = typeof v === 'number' ? num(v, lang, digitsOf(v)) : v;
    node.append(h(doc, 'option', { value: String(v), text, selected: v === value }));
  }
  node.value = String(value);
  return h(doc, 'label', { class: 'fu-field' }, [h(doc, 'span', { text: label }), node]);
}

function chamberFields(doc, t, lang, ch, s) {
  return h(doc, 'fieldset', { class: 'fu-fieldset', 'data-fu-chamber': ch }, [
    h(doc, 'legend', { text: t.chamber[ch] }),
    select(doc, `${ch}-output`, s.output, OPTIONS.output, t.labels.output, lang),
    select(doc, `${ch}-pw`, s.pw, OPTIONS.pw, t.labels.pw, lang),
    select(doc, `${ch}-sens`, s.sens, sensOptions(ch), t.labels.sens, lang)
  ]);
}

/** Patch from one changed field ('mode', 'lowerRate', 'a-output', ...). */
export function patchOf(field, raw) {
  const [first, second] = field.split('-');
  const key = second || first;
  const value = NUMERIC.includes(key) ? Number(raw) : raw;
  return second ? { [first]: { [second]: value } } : { [first]: value };
}

/**
 * @param {Document} doc
 * @param {{ text: () => object, lang: () => string, onChange: (patch: object) => void }} opts
 * @returns {{ element: HTMLElement, open: (settings: object, device: string) => void, close: () => void, isOpen: () => boolean }}
 */
export function createSettingsDialog(doc, { text, lang, onChange }) {
  const element = h(doc, 'div', { class: 'fu-dialog', role: 'dialog', 'aria-modal': 'false', 'data-fu-settings': '' });
  element.hidden = true;
  element.addEventListener('change', (event) => {
    const field = event.target?.getAttribute?.('data-fu-field');
    if (field) onChange(patchOf(field, event.target.value));
  });

  function open(settings, device) {
    const t = text(), l = lang();
    const close = h(doc, 'button', { type: 'button', 'data-fu-settings-close': '', text: t.close });
    close.addEventListener('click', () => { element.hidden = true; });
    const general = h(doc, 'fieldset', { class: 'fu-fieldset' }, [
      h(doc, 'legend', { text: t.labels.mode }),
      select(doc, 'mode', settings.mode, DEVICE_MODES[device], t.labels.mode, l),
      select(doc, 'lowerRate', settings.lowerRate, OPTIONS.lowerRate, t.labels.lowerRate, l),
      settings.a ? select(doc, 'avDelay', settings.avDelay, OPTIONS.avDelay, t.labels.avDelay, l) : null
    ]);
    const title = h(doc, 'h3', { id: 'fu-settings-title', text: t.settingsTitle });
    element.setAttribute('aria-labelledby', 'fu-settings-title');
    element.replaceChildren(h(doc, 'div', { class: 'fu-dialog-head' }, [title, close]), h(doc, 'p', { class: 'fu-note', text: t.apply }),
      h(doc, 'div', { class: 'fu-dialog-grid' }, [general, ...['a', 'v'].filter((ch) => settings[ch]).map((ch) => chamberFields(doc, t, l, ch, settings[ch]))]));
    element.hidden = false;
    element.querySelector('select')?.focus?.();
  }

  return { element, open, close: () => { element.hidden = true; }, isOpen: () => !element.hidden };
}
