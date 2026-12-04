/*
 * Ablation console of the live EP laboratory (moved out of ep-live-panel.js): catheter tip target, energy (RF,
 * cryomapping, cryoablation; Handbook 8.1B, 8.8A), start and stop, the 30-minute observation and the status lines.
 * The status follows the application (ep-live-rf.js rfPlan kinds): the time of a reversible effect, a short RF
 * application that leaves injured tissue, a cryo effect that rewarms, and the permanent lesion; once an effect
 * has appeared during a tachycardia its end is read (rfEnding: last event V or A, Handbook 8.5D). The panel builds
 * the box with createAblationBox, calls tick() every simulation slice, reset() on a new case and render() with the
 * console.
 */
import { ABLATION_TARGETS, ENERGIES, CRYO_TARGETS, rfEnding } from './ep-live-model.js';
import { RF_TEXT } from './ep-live-text-rf.js';

const READ_END_MS = 2000;   // the tachycardia's end is read this long after the effect

/**
 * @param {Document} doc
 * @param {{ el: Function, option: Function, text: Function, lang: Function, heart: Function, now: Function, wake: Function }} io
 *   text: LIVE_TEXT of the language (targets, effects, rfOn, rfOff, rfRunning); lang: 'tr' | 'en'; heart / now: the
 *   running heart and simulation time; wake: resume the monitor.
 */
export function createAblationBox(doc, io) {
  const { el, option } = io;
  const fresh = () => Object.freeze({ rfOn: false, lesion: '', end: '', read: null, seen: null });
  let st = fresh(), target = 'slow-pathway', energy = 'rf';
  const set = (patch) => { st = Object.freeze({ ...st, ...patch }); render(); };
  const box = el('section', 'ep-pace ep-live-ablation');
  const title = el('h4', 'ep-pace-title');
  const labels = [];
  const field = (key, input) => { const l = el('label', 'ep-pace-field'); const s = el('span'); labels.push([s, key]); l.append(s, input); return l; };
  const targetSel = el('select', '', { 'data-ep-live-target': '' });
  const energySel = el('select', '', { 'data-ep-live-energy': '' });
  const actions = el('div', 'ep-pace-actions');
  const rfBtn = el('button', 'ep-pace-deliver ep-live-rf', { type: 'button', 'data-ep-live-rf': '' });
  const waitBtn = el('button', 'ep-pace-retry', { type: 'button', 'data-ep-live-wait': '' });
  actions.append(rfBtn, waitBtn);
  const status = el('p', 'ep-pace-result', { 'aria-live': 'polite', 'data-ep-live-lesion': '' });
  const endNote = el('p', 'ep-pace-note', { 'data-ep-live-rf-end': '' });
  box.append(title, field('target', targetSel), field('energy', energySel), actions, status, endNote);

  const t = () => io.text(), r = () => RF_TEXT[io.lang()];
  const name = (id) => t().targets[id] || id;
  const isCryo = (e) => e !== 'rf';

  function start() {
    const h = io.heart();
    io.wake();
    if (h.rfStart(target, io.now(), energy) == null) { set({ lesion: r().cryoNotHere }); return; }
    const rf = h.rf();
    set({ rfOn: true, end: '', read: null, seen: null, lesion: rf.kind in r().running ? r().running[rf.kind](name(target)) : t().rfRunning(name(target), rf.staged) });
  }
  function stop() {
    const done = io.heart().rfStop(io.now());
    if (!done) { set({ rfOn: false }); return; }
    const x = { blockAt: done.blockAt, cryo: isCryo(done.energy), ms: io.now() - done.token, since: done.blockAt != null ? io.now() - done.blockAt : 0 };
    set({ rfOn: false, lesion: r().stopped(done.kind === 'ap' || x.cryo ? x : { blockAt: null, cryo: false }) });
  }
  /** Every slice: a permanent lesion ends the application; a reversible effect is named; a tachycardia's end is read. */
  function tick() {
    const h = io.heart(), rf = h.rf(), now = io.now();
    if (st.rfOn && rf && rf.effect !== undefined) {
      h.rfStop();
      const extra = rf.effect && (rf.kind === 'ap' || rf.kind === 'cryo') ? r().durable[rf.kind] : '';
      set({ rfOn: false, lesion: t().effects[rf.effect || 'none'] + extra });
    } else if (st.rfOn && rf?.blockAt != null && st.seen !== rf.blockAt) {
      set({ seen: rf.blockAt, read: rf.blockAt, lesion: r().blocked({ kind: rf.kind, ms: rf.blockAt - rf.token, effect: r().effectOf[rf.target] }) });
    }
    if (st.read != null && now >= st.read + READ_END_MS) {
      const end = rfEnding(h.events(st.read - 3000, now), st.read, now);
      set({ read: null, end: end ? r().ending(end) : '' });
    }
  }
  function render() {
    const x = t(), y = r(), cryo = isCryo(energy);
    title.textContent = x.ablation;
    for (const [span, key] of labels) span.textContent = key === 'energy' ? y.energy : x[key] || key;
    targetSel.replaceChildren(...ABLATION_TARGETS.map((id) => { const o = option(id, name(id)); o.disabled = cryo && !CRYO_TARGETS.includes(id); return o; }));
    targetSel.value = target;
    energySel.replaceChildren(...ENERGIES.map((id) => option(id, y.energies[id])));
    energySel.value = energy;
    energySel.disabled = st.rfOn;
    rfBtn.textContent = cryo ? (st.rfOn ? y.cryoOff : y.cryoOn) : st.rfOn ? x.rfOff : x.rfOn;
    rfBtn.setAttribute('aria-pressed', String(st.rfOn));
    waitBtn.textContent = y.wait;
    waitBtn.disabled = st.rfOn;
    status.textContent = st.lesion;
    endNote.textContent = st.end;
    endNote.hidden = !st.end;
  }
  targetSel.addEventListener('change', () => { target = targetSel.value; });
  energySel.addEventListener('change', () => { energy = ENERGIES.includes(energySel.value) ? energySel.value : 'rf'; render(); });
  rfBtn.addEventListener('click', () => (st.rfOn ? stop() : start()));
  waitBtn.addEventListener('click', () => set({ end: '', lesion: r().waited(io.heart().observe().map(name)) }));

  return {
    element: box, tick, render,
    reset() { st = fresh(); },
    state: () => ({ rfOn: st.rfOn, target, energy, lesion: st.lesion, end: st.end })
  };
}
