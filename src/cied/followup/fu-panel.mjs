/**
 * Device follow-up console (cied/#/followup): an outpatient pacemaker check on a generic,
 * vendor-neutral programmer screen with hidden cases. Start card, then the console: interrogate,
 * live sweep (surface ECG, EGM, markers), device panels, threshold and sensing tests, settings,
 * emergency VVI and the end of the check with score and reveal.
 *
 * Section interface shared with the other CIED sections: { element, render, draw, setActive },
 * plus setRoute(params) for #/followup?case=pm-003 and test hooks.
 */
import { CASES, caseById, chambersOf } from './fu-cases.mjs';
import { createSession, stepSession, interrogate, beginTest, endTest, program, emergency, activeSettings } from './fu-session.mjs';
import { stepOutput, currentPause } from './fu-tests.mjs';
import { scoreCheck, suggestedSettings } from './fu-score.mjs';
import { createSweep, fillSweep, snapshotSweep, drawSweep } from './fu-sweep.mjs';
import { loadBest, recordBest, caseFromParams } from './fu-storage.mjs';
import { FU_TEXT, fill } from './fu-text.mjs';
import { h, num, volts } from './fu-dom.mjs';
import { buildLayout, SPEEDS } from './fu-layout.mjs';
import { programmedView, leadsView, batteryView, countersView, episodesView, resultsView } from './fu-views.mjs';
import { createSettingsDialog } from './fu-settings-ui.mjs';
import { endForm, revealView } from './fu-end-ui.mjs';
import { pickSeeded } from './fu-random.mjs';

const MAX_FRAME_MS = 100;
const SWEEP_HEIGHT = Object.freeze({ wide: 340, narrow: 280 });
const NARROW_PX = 640;

/**
 * @param {Document} doc
 * @param {{ getLang?: () => 'tr'|'en', storage?: Storage|null }} [opts]
 */
export function createFollowupPanel(doc, { getLang = () => 'tr', storage = null } = {}) {
  const lang = () => (getLang() === 'en' ? 'en' : 'tr');
  const t = () => FU_TEXT[lang()];
  try { storage ||= doc.defaultView?.localStorage ?? null; } catch { storage = null; }
  let best = loadBest(storage);
  let c = null, session = null, sweep = createSweep(), frozen = null, message = '', storageNote = '', picks = null, score = null;
  const ui = { active: false, paused: false, speed: 1, frame: null, last: null, shown: null };

  const bindings = [];
  const bind = (node, get) => { bindings.push([node, get]); return node; };
  const L = buildLayout(doc, bind, t);
  const settingsDialog = createSettingsDialog(doc, { text: t, lang, onChange: (patch) => { session = program(session, patch); refresh(); } });
  L.console.append(settingsDialog.element);

  // ---- Case choice ----
  function caseButtons() {
    L.goals.replaceChildren(...t().goals.map((goal) => h(doc, 'li', { text: goal })));
    L.caseList.replaceChildren(...CASES.map((k, i) => {
      const b = h(doc, 'button', { type: 'button', 'data-fu-case': k.id }, [
        h(doc, 'strong', { text: fill(t().caseLabel, { n: i + 1 }) }), h(doc, 'span', { text: fill(t().difficulty, { d: k.difficulty }) }),
        best[k.id] === undefined ? null : h(doc, 'span', { class: 'fu-note', text: fill(t().best, { s: best[k.id] }) })
      ]);
      b.addEventListener('click', () => startCase(k.id));
      return b;
    }));
  }

  function startCase(id) {
    const chosen = id === 'random' ? pickSeeded(CASES, Math.floor(Math.random() * 2 ** 31)).id : id;
    c = caseById(chosen);
    if (!c) return;
    session = createSession(c);
    sweep = createSweep(); frozen = null; message = ''; picks = null; score = null;
    ui.paused = false; ui.shown = null;
    settingsDialog.close();
    L.endDialog.hidden = true; L.reveal.hidden = true; L.reveal.replaceChildren();
    render();
  }

  function backToStart() {
    c = null; session = null; settingsDialog.close(); L.endDialog.hidden = true; L.reveal.hidden = true; L.reveal.replaceChildren();
    render();
  }

  // ---- Actions ----
  const act = (fn) => { if (session) { session = fn(session); refresh(); } };
  L.random.addEventListener('click', () => startCase('random'));
  L.back.addEventListener('click', backToStart);
  L.interrogate.addEventListener('click', () => act(interrogate));
  L.settings.addEventListener('click', () => { if (session?.interrogated && !session.ended) settingsDialog.open(session.settings, c.device); });
  L.emergency.addEventListener('click', () => { act(emergency); message = t().emergencyDone; refresh(); if (settingsDialog.isOpen()) settingsDialog.open(session.settings, c.device); });
  L.stop.addEventListener('click', () => act(endTest));
  L.testButtons.forEach((b) => b.addEventListener('click', () => {
    const [kind, ch] = b.getAttribute('data-fu-test').split('-');
    message = ''; act((s) => beginTest(s, c, kind, ch));
  }));
  L.freeze.addEventListener('click', () => { frozen = frozen ? null : snapshotSweep(sweep); refresh(); draw(); });
  L.pause.addEventListener('click', () => { ui.paused = !ui.paused; refresh(); });
  L.speedButtons.forEach((b) => b.addEventListener('click', () => { ui.speed = Number(b.getAttribute('data-fu-speed')); refresh(); }));
  L.end.addEventListener('click', openEnd);
  L.root.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    settingsDialog.close();
    if (!L.endDialog.hidden) L.endDialog.hidden = true;
  });

  function openEnd() {
    if (!session || session.ended) return;
    settingsDialog.close();
    L.endDialog.replaceChildren(endForm(doc, t(), { onSubmit: finish, onCancel: () => { L.endDialog.hidden = true; L.endDialog.replaceChildren(); } }));
    L.endDialog.hidden = false;
    L.endDialog.querySelector('input')?.focus?.();
  }

  function finish(chosen) {
    session = endTest(session);
    picks = chosen;
    score = scoreCheck(c, { ...chosen, measured: session.measured, asystoleMs: session.pauses.total, settings: session.settings });
    const saved = recordBest(storage, best, c.id, score.total);
    best = saved.best;
    storageNote = saved.saved ? '' : t().storageFailed;
    session = Object.freeze({ ...session, ended: true });
    L.endDialog.hidden = true; L.endDialog.replaceChildren();
    renderReveal();
    refresh();
    L.reveal.scrollIntoView?.({ block: 'nearest' });
  }

  function renderReveal() {
    if (!score) return;
    L.reveal.replaceChildren(revealView(doc, t(), lang(), { caseId: c.id, score, picks, suggested: suggestedSettings(c), best: best[c.id] ?? null, storageNote, onAgain: backToStart }));
    L.reveal.hidden = false;
  }

  // ---- Rendering ----
  function runningText() {
    const test = session?.test;
    if (!test) return message || (session && !session.interrogated ? t().beforeInterrogate : '');
    const ch = t().chamber[test.chamber];
    if (test.kind === 'sensing') return fill(t().running.sensing, { ch });
    return fill(t().running.threshold, { ch, out: volts(stepOutput(test), lang()), pw: num(test.pw, lang()), rate: test.rate });
  }

  function renderPanels() {
    const l = lang(), tx = t();
    L.panels.replaceChildren(programmedView(doc, tx, l, activeSettings(session)), leadsView(doc, tx, l, c, session.measured), batteryView(doc, tx, l, c), countersView(doc, tx, c), episodesView(doc, tx, l, c));
    L.results.replaceChildren(resultsView(doc, tx, l, c, session.measured));
  }

  function renderTests() {
    const chambers = chambersOf(c), on = session.interrogated && !session.ended;
    L.testButtons.forEach((b) => {
      const [kind, ch] = b.getAttribute('data-fu-test').split('-');
      b.hidden = !chambers.includes(ch);
      b.textContent = `${t()[kind === 'threshold' ? 'thresholdTest' : 'sensingTest']}: ${t().chamber[ch]}`;
      b.disabled = !on;
      b.setAttribute('aria-pressed', String(session.test?.kind === kind && session.test?.chamber === ch));
    });
    L.stop.disabled = !session.test;
  }

  /** Update what depends on the session; device panels are rebuilt only when their data change. */
  function refresh() {
    if (!session) return;
    const key = [session.settings, session.measured, session.test?.kind, session.test?.chamber, session.test?.step, session.interrogated, lang()];
    if (session.interrogated && (!ui.shown || key.some((k, i) => k !== ui.shown[i]))) { renderPanels(); ui.shown = key; }
    L.panels.hidden = !session.interrogated;
    L.tests.hidden = !session.interrogated;
    L.interrogate.disabled = session.interrogated;
    L.interrogate.textContent = session.interrogated ? t().interrogated : t().interrogate;
    L.settings.disabled = !session.interrogated || session.ended;
    L.end.disabled = session.ended;
    L.freeze.setAttribute('aria-pressed', String(Boolean(frozen)));
    L.freeze.textContent = frozen ? t().unfreeze : t().freeze;
    L.pause.setAttribute('aria-pressed', String(ui.paused));
    L.pause.textContent = ui.paused ? t().resume : t().pause;
    L.speedButtons.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.getAttribute('data-fu-speed')) === ui.speed)));
    renderTests();
    L.running.textContent = runningText();
    L.status.textContent = session.emergency ? t().emergencyDone : '';
    const pauseMs = session.test ? currentPause(session.pauses, session.model.t) : 0;
    L.pauseText.textContent = `${fill(t().pauseNow, { ms: Math.round(pauseMs) })} · ${fill(t().asystoleTotal, { ms: Math.round(session.pauses.total) })}`;
  }

  function render() {
    for (const [node, get] of bindings) node.textContent = get();
    caseButtons();
    const inCase = Boolean(session);
    L.start.hidden = inCase;
    L.console.hidden = !inCase;
    L.speedGroup.setAttribute('aria-label', t().speed);
    L.canvas.setAttribute('aria-label', t().sweepLabel);
    if (inCase) {
      const index = CASES.indexOf(c) + 1;
      L.caseLabel.textContent = `${fill(t().caseLabel, { n: index })} · ${fill(t().difficulty, { d: c.difficulty })}`;
      L.vignette.textContent = c.vignette[lang()];
      ui.shown = null;
      refresh();
      if (score) renderReveal();
      if (settingsDialog.isOpen()) settingsDialog.open(session.settings, c.device);
    }
    draw();
    schedule();
  }

  // ---- Live sweep ----
  function rows() {
    if (!session?.interrogated) return ['ecg'];
    return ['ecg', ...(c.patient.leads.a ? ['aegm'] : []), ...(c.patient.leads.v ? ['vegm'] : []), 'markers'];
  }

  function canvasContext() {
    const r = L.canvas.getBoundingClientRect?.();
    if (!r || !r.width) return null;
    const dpr = doc.defaultView?.devicePixelRatio || 1, w = Math.round(r.width), height = r.width < NARROW_PX ? SWEEP_HEIGHT.narrow : SWEEP_HEIGHT.wide;
    L.canvas.style.height = `${height}px`;
    if (L.canvas.width !== Math.round(w * dpr) || L.canvas.height !== Math.round(height * dpr)) { L.canvas.width = Math.round(w * dpr); L.canvas.height = Math.round(height * dpr); }
    const ctx = L.canvas.getContext?.('2d');
    if (!ctx) return null;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h: height };
  }

  function draw() {
    if (!ui.active || !session) return;
    const k = canvasContext();
    if (!k) return;
    const labels = { ...t().channels };
    drawSweep(k.ctx, k.w, k.h, frozen || sweep, { rows: rows(), labels, speed: ui.speed });
  }

  function advance(ms) {
    if (!session || ui.paused || ms <= 0) return;
    const before = session;
    const out = stepSession(session, c, ms);
    session = out.session;
    fillSweep(sweep, out.events, session.model.t, c.patient.leads);
    if (session.test !== before.test || session.measured !== before.measured) refresh();
    else L.pauseText.textContent = `${fill(t().pauseNow, { ms: Math.round(session.test ? currentPause(session.pauses, session.model.t) : 0) })} · ${fill(t().asystoleTotal, { ms: Math.round(session.pauses.total) })}`;
  }

  function frame(now) {
    ui.frame = null;
    if (!ui.active) return;
    if (ui.last !== null) advance(Math.min(MAX_FRAME_MS, now - ui.last) * ui.speed);
    ui.last = now;
    draw();
    schedule();
  }

  function schedule() {
    if (ui.active && session && ui.frame === null) ui.frame = globalThis.requestAnimationFrame?.(frame) ?? null;
  }

  function stopLoop() {
    if (ui.frame !== null) globalThis.cancelAnimationFrame?.(ui.frame);
    ui.frame = null; ui.last = null;
  }

  render();
  return {
    element: L.root, render, draw,
    setActive(active) {
      ui.active = Boolean(active); L.root.hidden = !ui.active;
      if (ui.active) render(); else stopLoop();
    },
    /** Route parameters (#/followup?case=pm-003 or ?case=random). */
    setRoute(params) {
      const id = caseFromParams(params);
      if (id) startCase(id);
    },
    loadCase: (id) => startCase(id),
    /** Advance the model by `ms` at once (tests); the sweep and the tests run as in real time. */
    tick(ms) { for (let left = ms; left > 0; left -= MAX_FRAME_MS) advance(Math.min(MAX_FRAME_MS, left)); draw(); },
    getState: () => ({ caseId: c?.id ?? null, session, paused: ui.paused, speed: ui.speed, frozen: Boolean(frozen), score, best: { ...best }, sweepTime: sweep.time, speeds: SPEEDS })
  };
}
