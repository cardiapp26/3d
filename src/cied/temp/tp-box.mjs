/**
 * The pacing box of the temporary pacing simulator: PACE / SENSE lamps per chamber, the dials as
 * steppers, PAUSE and the red emergency key. It shows a session and reports key presses.
 */
import { h, num } from '../followup/fu-dom.mjs';
import { DIAL_IDS, dialUsed, canStep } from './tp-settings.mjs';
import { dialOpen, sessionPaused } from './tp-session.mjs';
import { fill } from './tp-text.mjs';

const LAMPS = Object.freeze([['A', 'pace'], ['A', 'sense'], ['V', 'pace'], ['V', 'sense']]);
const KIND = Object.freeze({ pace: 'stim', sense: 'sense' });
const DECIMALS = Object.freeze({ aSens: 1, vSens: 1 });

/** Dial value in the page language. */
export const dialText = (id, value, lang) => (id === 'mode' ? value : num(value, lang, DECIMALS[id] ?? 0));

/**
 * @param {Document} doc
 * @param {{ onDial: (id: string, dir: number) => void, onPause: () => void, onEmergency: () => void }} on
 */
export function createBox(doc, on) {
  const lamps = LAMPS.map(([ch, name]) => ({ ch, name, kind: KIND[name], node: h(doc, 'span', { class: 'tp-lamp', 'data-tp-lamp': `${ch}-${name}`, 'data-on': 'false' }) }));
  const chambers = ['A', 'V'].map((ch) => ({ ch, name: h(doc, 'strong') }));
  const face = h(doc, 'div', { class: 'tp-lamps', 'aria-hidden': 'true' }, chambers.map(({ ch, name }) => h(doc, 'div', { class: 'tp-chamber' }, [name, ...lamps.filter((l) => l.ch === ch).map((l) => l.node)])));
  const dials = DIAL_IDS.map((id) => {
    const key = (dir, sign) => { const b = h(doc, 'button', { type: 'button', 'data-tp-step': `${id}:${dir}`, text: sign }); b.addEventListener('click', () => on.onDial(id, dir)); return b; };
    const d = { id, name: h(doc, 'span', { class: 'tp-dial-name' }), value: h(doc, 'output', { 'data-tp-value': id }), note: h(doc, 'small'), down: key(-1, '−'), up: key(1, '+') };
    d.node = h(doc, 'div', { class: 'tp-dial', role: 'group', 'data-tp-dial': id }, [h(doc, 'div', { class: 'tp-dial-label' }, [d.name, d.note]), d.down, d.value, d.up]);
    return d;
  });
  const hint = h(doc, 'p', { class: 'tp-note' });
  const pause = h(doc, 'button', { type: 'button', class: 'tp-pause', 'data-tp-pause': true });
  const emergency = h(doc, 'button', { type: 'button', class: 'tp-emergency', 'data-tp-emergency': true });
  const status = h(doc, 'p', { class: 'tp-status', role: 'status', 'data-tp-status': true });
  pause.addEventListener('click', on.onPause);
  emergency.addEventListener('click', on.onEmergency);
  const title = h(doc, 'h3');
  const element = h(doc, 'section', { class: 'tp-box', 'data-tp-box': true }, [title, face, h(doc, 'div', { class: 'tp-dials' }, dials.map((d) => d.node)), hint, h(doc, 'div', { class: 'tp-keys' }, [pause, emergency]), status]);

  function render(session, t, lang) {
    title.textContent = t.box; hint.textContent = t.sensHint;
    for (const c of chambers) c.name.textContent = t[c.ch];
    for (const l of lamps) l.node.textContent = t[l.name];
    for (const d of dials) {
      const used = dialUsed(d.id, session.settings.mode), open = dialOpen(session, d.id), name = t.dial[d.id];
      d.node.setAttribute('aria-label', name);
      d.node.setAttribute('data-used', String(used)); d.node.setAttribute('data-open', String(open));
      d.name.textContent = name;
      d.note.textContent = !used ? t.unused : open ? '' : t.locked;
      d.value.textContent = `${dialText(d.id, session.settings[d.id], lang)}${t.unit[d.id] ? ` ${t.unit[d.id]}` : ''}`.replace(' /', '/');
      d.down.setAttribute('aria-label', d.id === 'mode' ? t.prev : fill(t.less, { d: name }));
      d.up.setAttribute('aria-label', d.id === 'mode' ? t.next : fill(t.more, { d: name }));
      d.down.disabled = !open || !canStep(session.settings, d.id, -1);
      d.up.disabled = !open || !canStep(session.settings, d.id, 1);
    }
    const held = sessionPaused(session);
    pause.textContent = held ? t.resume : t.pause; pause.setAttribute('aria-pressed', String(held)); pause.disabled = Boolean(session.before);
    emergency.textContent = session.before ? t.emergencyOff : t.emergency; emergency.setAttribute('aria-pressed', String(Boolean(session.before)));
    const left = Math.ceil((session.model.pausedUntil - session.model.t) / 1000);
    const text = session.before ? t.emergencyOn : held ? fill(t.pausing, { s: left }) : '';
    if (status.textContent !== text) status.textContent = text;
  }
  /** @param {(kind: string, ch: string) => boolean} isOn */
  function light(isOn) { for (const l of lamps) l.node.setAttribute('data-on', String(isOn(l.kind, l.ch))); }
  return { element, render, light };
}
