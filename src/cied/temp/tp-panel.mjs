/**
 * Temporary pacemaker simulator (cied/#/temp, #/temp?case=capture): bedside monitor on the left,
 * a generic pacing box on the right, the lesson below. Section interface shared with the other
 * CIED sections: { element, render, draw, setActive, setRoute } plus test hooks.
 */
import { h } from '../followup/fu-dom.mjs';
import { SCENARIOS, scenarioById } from './tp-scenarios.mjs';
import { createSession, stepSession, turnDial, toggleEmergency, togglePause, unlockAll, sessionPaused } from './tp-session.mjs';
import { createTrace, writer, keep, oldest, frameAt, lampOn, drawTrace } from './tp-trace.mjs';
import { numbers } from './tp-monitor.mjs';
import { createBox } from './tp-box.mjs';
import { createLesson } from './tp-lesson.mjs';
import { TP_TEXT, fill } from './tp-text.mjs';

const MAX_FRAME_MS = 100;
export const STEP_MS = 250;
const WARMUP_MS = 8000;      // the monitor already shows a strip when the case opens
const LAMP_MS = 140;
const HEIGHT = Object.freeze({ wide: 380, narrow: 300 });
const NARROW_PX = 560;
const LOW_MAP = 60;
const NONE = '--';

/**
 * @param {Document} doc
 * @param {{ getLang?: () => 'tr'|'en' }} [opts]
 */
export function createTempPanel(doc, { getLang = () => 'tr' } = {}) {
  const lang = () => (getLang() === 'en' ? 'en' : 'tr');
  const t = () => TP_TEXT[lang()];
  let session, trace, view = 0, playing = true, answer = null, shown = null;
  const loop = { active: false, frame: null, last: null };

  // ---- Layout ----
  const title = h(doc, 'h2'), lead = h(doc, 'p'), disclaimer = h(doc, 'p', { class: 'tp-disclaimer' });
  const cases = h(doc, 'div', { class: 'tp-cases', role: 'group' });
  const canvas = h(doc, 'canvas', { class: 'tp-canvas', role: 'img', 'data-tp-canvas': true });
  const value = (id) => ({ id, label: h(doc, 'span'), value: h(doc, 'output', { 'data-tp-number': id }) });
  const vitals = ['hr', 'bp', 'map', 'spo2'].map(value);
  const vitalsBox = h(doc, 'div', { class: 'tp-vitals' }, vitals.map((v) => h(doc, 'div', { class: `tp-vital tp-${v.id}` }, [v.label, v.value])));
  const key = (id, handler) => { const b = h(doc, 'button', { type: 'button', [`data-tp-${id}`]: true }); b.addEventListener('click', handler); return b; };
  const back = key('back', () => stepView(-1)), play = key('play', () => setPlaying(!playing)), forward = key('forward', () => stepView(1));
  back.textContent = '◀︎'; forward.textContent = '▶︎';
  const clock = h(doc, 'span', { class: 'tp-clock', 'data-tp-clock': true });
  const playback = h(doc, 'div', { class: 'tp-actions tp-playback', role: 'group' }, [back, play, forward, clock]);
  const monitorTitle = h(doc, 'h3');
  const monitor = h(doc, 'section', { class: 'tp-card tp-monitor' }, [monitorTitle, h(doc, 'div', { class: 'tp-screen' }, [canvas, vitalsBox]), playback]);
  const box = createBox(doc, {
    onDial: (id, dir) => act((s) => turnDial(s, id, dir)), onPause: () => act(togglePause), onEmergency: () => act(toggleEmergency)
  });
  const lesson = createLesson(doc, {
    onAnswer: (i) => { answer = i; refresh(true); }, onFree: () => act(unlockAll), onRestart: () => openCase(session.scenario.id),
    onNext: () => openCase(SCENARIOS[(SCENARIOS.indexOf(session.scenario) + 1) % SCENARIOS.length].id)
  });
  const aboutTitle = h(doc, 'summary'), limits = h(doc, 'ul');
  const root = h(doc, 'div', { class: 'tp-lab', 'data-tp': true }, [
    h(doc, 'header', { class: 'tp-heading' }, [title, lead, disclaimer]), cases,
    h(doc, 'div', { class: 'tp-bench' }, [monitor, box.element, lesson.element]),
    h(doc, 'details', { class: 'tp-card tp-about' }, [aboutTitle, limits])
  ]);
  const caseButtons = SCENARIOS.map((s) => {
    const b = h(doc, 'button', { type: 'button', 'data-tp-case': s.id });
    b.addEventListener('click', () => openCase(s.id));
    return b;
  });
  cases.append(...caseButtons);

  // ---- Session and playback ----
  /** A key press acts on the live patient: a reviewed strip returns to live first. */
  function act(fn) {
    session = fn(session); view = trace.time;
    refresh(); draw();
  }
  function openCase(id) {
    session = createSession(scenarioById(id) || SCENARIOS[0]);
    trace = createTrace(); answer = null; playing = true;
    advance(WARMUP_MS);
    refresh(true); draw();
  }
  function advance(ms) {
    for (let left = ms; left > 0; left -= MAX_FRAME_MS) {
      const out = stepSession(session, Math.min(MAX_FRAME_MS, left), writer(trace));
      session = out.session;
      keep(trace, out.events, session.monitor);
    }
    view = trace.time;
  }
  function setPlaying(on) { playing = on; if (on) view = trace.time; loop.last = null; refresh(); draw(); }
  function stepView(dir) {
    playing = false;
    if (dir > 0 && view >= trace.time) advance(STEP_MS);
    else view = Math.min(trace.time, Math.max(oldest(trace), view + dir * STEP_MS));
    refresh(); draw();
  }

  // ---- Rendering ----
  function render() {
    const x = t();
    title.textContent = x.title; lead.textContent = x.lead; disclaimer.textContent = x.disclaimer;
    monitorTitle.textContent = x.monitor; cases.setAttribute('aria-label', x.cases); canvas.setAttribute('aria-label', x.canvas);
    playback.setAttribute('aria-label', x.playback); back.setAttribute('aria-label', x.back); back.setAttribute('title', x.back);
    forward.setAttribute('aria-label', x.forward); forward.setAttribute('title', x.forward);
    for (const v of vitals) v.label.textContent = x[v.id];
    aboutTitle.textContent = x.about; limits.replaceChildren(...x.limits.map((text) => h(doc, 'li', { text })));
    caseButtons.forEach((b, i) => { b.textContent = `${i + 1}. ${SCENARIOS[i].title[lang()]}`; });
    refresh(true); draw();
  }

  /** Controls and lesson; the lesson is rebuilt only when it changed. */
  function refresh(all = false) {
    const x = t(), key = [session.scenario, session.done, session.free];
    if (all || !shown || key.some((k, i) => k !== shown[i])) { lesson.render(session, answer, x, lang()); shown = key; }
    box.render(session, x, lang());
    caseButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(SCENARIOS[i] === session.scenario)));
    play.textContent = playing ? x.stop : x.play; play.setAttribute('aria-pressed', String(!playing));
    back.disabled = view <= oldest(trace);
  }

  function drawNumbers() {
    const n = numbers(frameAt(trace, view), session.scenario.patient.hemo), x = t(), show = (v) => (v === null ? NONE : String(v));
    const text = { hr: n.asystole ? x.asystole : show(n.hr), bp: `${show(n.sys)}/${show(n.dia)}`, map: show(n.map), spo2: n.spo2 === null ? NONE : `${n.spo2}%` };
    for (const v of vitals) if (v.value.textContent !== text[v.id]) v.value.textContent = text[v.id];
    vitalsBox.setAttribute('data-low', String(n.map !== null && n.map < LOW_MAP));
    const behind = (trace.time - view) / 1000;
    const status = playing ? x.live : behind > 0 ? fill(x.review, { s: behind.toFixed(2).replace('.', lang() === 'tr' ? ',' : '.') }) : x.stopped;
    if (clock.textContent !== status) clock.textContent = status;
    box.light((kind, ch) => lampOn(trace, view, kind, ch, playing ? LAMP_MS : STEP_MS));
  }

  function canvasContext() {
    const r = canvas.getBoundingClientRect?.();
    if (!r?.width) return null;
    const dpr = doc.defaultView?.devicePixelRatio || 1, w = Math.round(r.width), height = w < NARROW_PX ? HEIGHT.narrow : HEIGHT.wide;
    canvas.style.height = `${height}px`;
    const cw = Math.round(w * dpr), ch = Math.round(height * dpr);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    const ctx = canvas.getContext?.('2d');
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx ? { ctx, w, height } : null;
  }
  function draw() {
    if (!loop.active) return;
    drawNumbers();
    const c = canvasContext();
    if (c) drawTrace(c.ctx, c.w, c.height, trace, view, t());
  }

  function frame(now) {
    loop.frame = null;
    if (!loop.active) return;
    if (playing) {
      const before = session;
      if (loop.last !== null) advance(Math.min(MAX_FRAME_MS, now - loop.last));
      if (session.done !== before.done || sessionPaused(before)) refresh();
      draw();
    }
    loop.last = now;
    schedule();
  }
  function schedule() { if (loop.active && loop.frame === null) loop.frame = globalThis.requestAnimationFrame?.(frame) ?? null; }

  openCase(SCENARIOS[0].id);
  render();
  return {
    element: root, render, draw,
    setActive(on) {
      loop.active = Boolean(on); root.hidden = !loop.active;
      if (loop.active) { render(); schedule(); return; }
      if (loop.frame !== null) globalThis.cancelAnimationFrame?.(loop.frame);
      loop.frame = null; loop.last = null;
    },
    /** Route parameters: #/temp?case=capture. */
    setRoute(params) { const id = params.get('case'); if (scenarioById(id)) openCase(id); },
    /** Advance the model at once (tests). */
    tick(ms) { advance(ms); refresh(); draw(); },
    getState: () => ({ caseId: session.scenario.id, settings: session.settings, done: [...session.done], playing, view, time: trace.time, paused: sessionPaused(session), emergency: Boolean(session.before), numbers: numbers(frameAt(trace, view), session.scenario.patient.hemo) })
  };
}
