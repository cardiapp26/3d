/*
 * Output and sensing controls of the live stimulator (Handbook 1.4A, 2.7C): output (mA) and pulse width, the
 * threshold test (fixed-cycle pacing, the output stepped down until capture is lost) with the diastolic threshold
 * kept per site and the twice-threshold advice, the continuous pacing mode (fixed or inhibited), the direction of
 * auto extrastimuli (decrement or step-up) and the long-short preset. The panel builds the box with
 * createOutputBox, passes its stimuli through apply(), calls tick() every simulation slice, cancel() when pacing
 * stops, reset() on a new case and render() with the console.
 */
import { OUTPUT_DEFAULTS, OUTPUT_RANGE, PULSE_WIDTHS, PACING_MODES, STEP_DIRECTIONS, normalizeOutput, withOutput, outputAdvice, twiceThreshold } from './ep-live-output.js';
import { planThresholdTest, analyzeThreshold, longShortPreset } from './ep-live-stim.js';

const READ_AFTER_MS = 1000;   // the threshold readout comes this long after the last test stimulus

/**
 * @param {Document} doc
 * @param {{ el: Function, option: Function, text: Function, sites: Function, heart: Function, now: Function, site: Function, s1: Function, wake: Function, stopAll: Function, setExtras: Function }} io
 *   text: the `out` texts of the language; sites: site names; heart / now: the running heart and simulation time;
 *   site / s1: the stimulator's site and S1; wake: resume the monitor; stopAll: stop all pacing; setExtras({ s2, s3 }).
 */
export function createOutputBox(doc, io) {
  const { el, option } = io;
  let thresholds = {}, run = null, read = null;
  const box = el('div', 'ep-live-output', { 'data-ep-live-output': '' });
  const title = el('p', 'ep-pace-note ep-live-output-title');
  const labels = [];
  const field = (key, input) => { const l = el('label', 'ep-pace-field'); const s = el('span'); labels.push([s, key]); l.append(s, input); return l; };
  const ma = el('input', '', { type: 'number', min: String(OUTPUT_RANGE.ma[0]), max: String(OUTPUT_RANGE.ma[1]), step: '0.1', value: String(OUTPUT_DEFAULTS.ma), 'data-ep-live-out': 'ma' });
  const pw = el('select', '', { 'data-ep-live-out': 'pw' });
  const mode = el('select', '', { 'data-ep-live-out': 'mode' });
  const dir = el('select', '', { 'data-ep-live-out': 'dir' });
  const grid = el('div', 'ep-live-grid');
  grid.append(field('ma', ma), field('pw', pw), field('mode', mode), field('dir', dir));
  const actions = el('div', 'ep-pace-actions');
  const button = (key) => { const b = el('button', 'ep-pace-retry', { type: 'button', 'data-ep-live-out-action': key }); actions.append(b); return b; };
  const measureBtn = button('threshold'), twiceBtn = button('twice'), longShortBtn = button('long-short');
  const result = el('p', 'ep-pace-result', { 'aria-live': 'polite', 'data-ep-live-out-result': '' });
  const note = el('p', 'ep-pace-note');
  box.append(title, grid, actions, result, note);

  const values = () => ({ ...normalizeOutput({ ma: ma.value, pw: pw.value }), mode: PACING_MODES.includes(mode.value) ? mode.value : 'fixed', dir: STEP_DIRECTIONS.includes(dir.value) ? dir.value : 'down' });
  const siteName = (site) => io.sites()[site] || site;

  function start() {
    io.stopAll();
    io.wake();
    const t = io.now(), site = io.site(), s1 = Math.max(200, Math.min(1500, io.s1() || 600)), from = values().ma;
    const stims = withOutput(planThresholdTest({ site, s1, from, events: io.heart().events(t - 4000, t), now: t, sinusCl: io.heart().param('sinusCl') }), values());
    io.heart().stimulate(stims);
    run = { site, s1, from, stims, end: stims[stims.length - 1].t + READ_AFTER_MS };
    read = null;
    render();
  }
  function tick() {
    if (!run || io.now() < run.end) return;
    const r = analyzeThreshold(io.heart().events(run.stims[0].t - 100, io.now()), run.stims);
    if (r?.threshold != null) thresholds = { ...thresholds, [run.site]: { value: r.threshold, pw: values().pw } };
    read = { ...r, from: run.from, pw: values().pw };
    run = null;
    render();
  }
  /** Read of the last test and the advice for the set output at the current site. */
  function resultText(t) {
    if (run) return t.running({ site: siteName(run.site), s1: run.s1, from: run.from });
    const parts = [];
    if (read) {
      const x = { site: siteName(read.site), threshold: read.threshold, lost: read.lost, pw: read.pw, twice: twiceThreshold(read.threshold), from: read.from };
      parts.push(read.threshold == null ? t.none(x) : t.read(x));
      if (read.threshold != null && !read.consistent) parts.push(t.inconsistent);
    }
    const site = io.site(), v = values(), th = thresholds[site]?.pw === v.pw ? thresholds[site].value : null;
    const advice = outputAdvice(v.ma, th), x = { site: siteName(site), ma: v.ma, threshold: th, twice: twiceThreshold(th) };
    parts.push(advice ? t.advice[advice](x) : t.advice.unmeasured(x));
    return parts.join(' ');
  }
  function render() {
    const t = io.text();
    title.textContent = t.title;
    for (const [span, key] of labels) span.textContent = t[key];
    const keep = { pw: pw.value || String(OUTPUT_DEFAULTS.pw), mode: mode.value || 'fixed', dir: dir.value || 'down' };
    pw.replaceChildren(...PULSE_WIDTHS.map((w) => option(String(w), String(w))));
    mode.replaceChildren(...PACING_MODES.map((id) => option(id, t.modes[id])));
    dir.replaceChildren(...STEP_DIRECTIONS.map((id) => option(id, t.dirs[id])));
    Object.assign(pw, { value: keep.pw }); Object.assign(mode, { value: keep.mode }); Object.assign(dir, { value: keep.dir });
    measureBtn.textContent = t.measure; twiceBtn.textContent = t.twice; longShortBtn.textContent = t.longShort;
    measureBtn.setAttribute('aria-pressed', String(Boolean(run)));
    const site = io.site();
    twiceBtn.disabled = !(thresholds[site]?.pw === values().pw);
    result.textContent = resultText(t);
    note.textContent = t.note;
  }
  measureBtn.addEventListener('click', () => { if (run) { io.stopAll(); render(); } else start(); });
  twiceBtn.addEventListener('click', () => {
    const th = thresholds[io.site()];
    if (th?.pw === values().pw) { ma.value = String(twiceThreshold(th.value)); render(); }
  });
  longShortBtn.addEventListener('click', () => { io.setExtras(longShortPreset(io.s1())); render(); });
  for (const input of [ma, pw]) input.addEventListener('change', render);

  return {
    element: box, values, tick, render,
    /** Stimuli with the set output (each below the site's threshold marked sub). */
    apply: (stims) => withOutput(stims, values()),
    cancel() { if (run) { run = null; read = null; } },
    reset() { thresholds = {}; run = null; read = null; },
    state: () => ({ running: Boolean(run), thresholds: { ...thresholds }, read, values: values() })
  };
}
