// Automatic live-strip calipers (HV, AH, VA, RR, PP selectable by the user)
// and frozen review navigation (30 s buffer, natural slider direction,
// arrow keys / Home / End when frozen).
import assert from 'node:assert/strict';
import { createLiveHeart, LIVE_CHANNELS, planTrain, liveIntervals } from '../../src/eps/ep-live-model.js';
import { LIVE_AUTO_INTERVALS, liveCalipers } from '../../src/eps/ep-live-intervals.js';
import { createLivePanel } from '../../src/eps/ep-live-panel.js';
import { withStimArtifacts } from '../../src/eps/ep-waveform.js';
import { measure } from '../../src/eps/ep-caliper.js';

// ---- 1. liveCalipers on sinus rhythm ----
{
  const heart = createLiveHeart('normal');
  heart.advanceTo(3500);
  const from = 1000, span = 2500;
  const raw = heart.events(from - 500, from + span + 80);
  const shifted = Object.fromEntries(Object.entries(raw).map(([ch, list]) => [ch, list.map((e) => ({ ...e, t: e.t - from }))]));
  const events = withStimArtifacts(shifted, LIVE_CHANNELS);
  const iv = liveIntervals(heart.events(from, from + span));
  const rec = { events };

  assert.deepEqual(liveCalipers(events, {}), [], 'nothing selected: no calipers');

  const hvOnly = liveCalipers(events, { hv: true }, { from: 0, to: span });
  assert.deepEqual(hvOnly.map((c) => c.label), ['HV']);
  assert.equal(measure(rec, hvOnly[0]), iv.hv, 'HV caliper matches liveIntervals');
  assert.equal(hvOnly[0].row, 'his-d');

  const allOn = Object.fromEntries(LIVE_AUTO_INTERVALS.map((k) => [k, true]));
  const cals = liveCalipers(events, allOn, { from: 0, to: span });
  const byLabel = Object.fromEntries(cals.map((c) => [c.label, c]));
  assert.equal(measure(rec, byLabel.HV), iv.hv);
  assert.equal(measure(rec, byLabel.AH), iv.ah);
  assert.equal(measure(rec, byLabel.RR), iv.rr);
  assert.equal(measure(rec, byLabel.PP), iv.pp);
  assert.equal(byLabel.VA, undefined, 'no retrograde VA in sinus rhythm');
}

// ---- 2. liveCalipers during typical AVNRT (includes retrograde VA) ----
{
  const heart = createLiveHeart('avnrt-typical');
  heart.advanceTo(2000);
  heart.stimulate(planTrain({ site: 'hra', start: 2200, s1: 600, n: 8, extras: [370] }));
  heart.advanceTo(11000);
  const from = 8500, span = 2500;
  const raw = heart.events(from - 500, from + span + 80);
  const shifted = Object.fromEntries(Object.entries(raw).map(([ch, list]) => [ch, list.map((e) => ({ ...e, t: e.t - from }))]));
  const events = withStimArtifacts(shifted, LIVE_CHANNELS);
  const iv = liveIntervals(heart.events(from, from + span));
  const rec = { events };

  const allOn = Object.fromEntries(LIVE_AUTO_INTERVALS.map((k) => [k, true]));
  const cals = liveCalipers(events, allOn, { from: 0, to: span });
  const byLabel = Object.fromEntries(cals.map((c) => [c.label, c]));
  assert.ok(byLabel.HV && byLabel.AH && byLabel.VA && byLabel.RR && byLabel.PP, 'all 5 intervals built in AVNRT');
  assert.equal(measure(rec, byLabel.HV), iv.hv, 'AVNRT HV matches');
  assert.equal(measure(rec, byLabel.AH), iv.ah, 'AVNRT AH matches');
  assert.equal(measure(rec, byLabel.VA), iv.va, 'AVNRT VA matches');
  assert.equal(byLabel.VA.row, 'his-p', 'VA moves to His p when HV and AH share His d');

  const vaOnly = liveCalipers(events, { va: true }, { from: 0, to: span });
  assert.equal(vaOnly[0].row, 'his-d', 'VA stays on His d when selected alone');
}

// ---- 3. Panel: selectable auto-interval chips, 120 s history, natural slider, arrow keys ----
function makeFakeDoc() {
  const docListeners = new Map();
  const makeNode = (tag) => {
    const attrs = new Map();
    const listeners = new Map();
    const classes = new Set();
    const node = {
      tagName: tag.toUpperCase(),
      children: [],
      dataset: {},
      style: {},
      hidden: false,
      disabled: false,
      value: '',
      textContent: '',
      clientWidth: 800,
      clientHeight: 520,
      set className(v) { classes.clear(); for (const c of String(v).split(/\s+/).filter(Boolean)) classes.add(c); },
      get className() { return [...classes].join(' '); },
      classList: {
        add: (...c) => c.forEach((x) => classes.add(x)),
        remove: (...c) => c.forEach((x) => classes.delete(x)),
        toggle: (c, f) => (f === undefined ? (classes.has(c) ? classes.delete(c) : classes.add(c)) : f ? classes.add(c) : classes.delete(c)),
        contains: (c) => classes.has(c)
      },
      setAttribute(k, v) { attrs.set(k, String(v)); if (k === 'value') this.value = String(v); },
      getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
      hasAttribute(k) { return attrs.has(k); },
      append(...kids) { this.children.push(...kids); },
      replaceChildren(...kids) { this.children = [...kids]; },
      addEventListener(type, fn) { (listeners.get(type) ?? listeners.set(type, []).get(type)).push(fn); },
      fire(type, ev = {}) { for (const fn of listeners.get(type) || []) fn(ev); },
      getContext: () => null,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 520 }),
      closest: () => null
    };
    return node;
  };
  const findAll = (root, pred, out = []) => {
    if (pred(root)) out.push(root);
    for (const c of root.children || []) if (c && typeof c === 'object') findAll(c, pred, out);
    return out;
  };
  const doc = {
    createElement: makeNode,
    addEventListener(type, fn) { (docListeners.get(type) ?? docListeners.set(type, []).get(type)).push(fn); },
    fire(type, ev) { for (const fn of docListeners.get(type) || []) fn(ev); },
    find: (root, attr, val = null) => findAll(root, (n) => n.hasAttribute?.(attr) && (val == null || n.getAttribute(attr) === val))[0]
  };
  return doc;
}

{
  const doc = makeFakeDoc();
  const panel = createLivePanel(doc, { getLang: () => 'tr' });
  panel.setActive(true);
  panel.advance(40000);

  // Auto-interval chips: HV on by default, user can toggle any interval independently.
  assert.equal(panel.getState().autoIntervals.hv, true, 'HV enabled by default');
  assert.equal(panel.getState().autoIntervals.ah, false, 'AH off until user enables');
  const ahBtn = doc.find(panel.element, 'data-ep-live-auto', 'ah');
  const hvBtn = doc.find(panel.element, 'data-ep-live-auto', 'hv');
  assert.equal(hvBtn.getAttribute('aria-pressed'), 'true');
  assert.equal(ahBtn.getAttribute('aria-pressed'), 'false');
  ahBtn.fire('click');
  assert.equal(panel.getState().autoIntervals.ah, true, 'clicking AH enables it');
  assert.equal(ahBtn.getAttribute('aria-pressed'), 'true');
  hvBtn.fire('click');
  assert.equal(panel.getState().autoIntervals.hv, false, 'clicking HV turns it off');

  // Arrow keys do nothing while running.
  let prevented = false;
  doc.fire('keydown', { key: 'ArrowLeft', preventDefault() { prevented = true; } });
  assert.equal(prevented, false, 'arrow keys ignored while sweep is running');
  assert.equal(panel.getState().back, 0);

  // Freeze: review buffer reaches 30 s and slider sits at the right edge (now).
  const runBtn = doc.find(panel.element, 'data-ep-live-run');
  const review = doc.find(panel.element, 'data-ep-live-review');
  const pageAt = doc.find(panel.element, 'data-ep-live-page-at');
  runBtn.fire('click');
  assert.equal(panel.getState().running, false, 'frozen');
  assert.equal(panel.getState().maxBack, 30000, '30 s of review history available');
  assert.equal(review.max, '30000', 'slider max matches available history');
  assert.equal(review.value, '30000', 'right end of slider is now');
  assert.equal(pageAt.textContent, 'şimdi');

  // ArrowLeft moves back in time; Shift+ArrowLeft steps a full page; ArrowRight moves forward.
  prevented = false;
  doc.fire('keydown', { key: 'ArrowLeft', preventDefault() { prevented = true; } });
  assert.equal(prevented, true, 'ArrowLeft handled when frozen');
  const back1 = panel.getState().back;
  assert.ok(back1 > 0, `ArrowLeft scrolled back (${back1} ms)`);
  assert.equal(Number(review.value), 30000 - back1, 'slider tracks back naturally');
  assert.match(pageAt.textContent, /^\d+\.\d s geride$/);

  doc.fire('keydown', { key: 'ArrowLeft', shiftKey: true, preventDefault() {} });
  const back2 = panel.getState().back;
  assert.ok(back2 > back1 + back1, `Shift+ArrowLeft jumps a full page (${back2} > ${back1})`);

  doc.fire('keydown', { key: 'ArrowRight', preventDefault() {} });
  assert.ok(panel.getState().back < back2, 'ArrowRight moves forward toward now');

  doc.fire('keydown', { key: 'Home', preventDefault() {} });
  assert.equal(panel.getState().back, 30000, 'Home jumps to oldest recorded moment');
  assert.equal(review.value, '0', 'left end of slider is oldest');

  doc.fire('keydown', { key: 'End', preventDefault() {} });
  assert.equal(panel.getState().back, 0, 'End returns to now');
  assert.equal(pageAt.textContent, 'şimdi');

  // Arrow keys inside a number input (e.g. S1) are not hijacked.
  prevented = false;
  doc.fire('keydown', { key: 'ArrowLeft', target: { closest: () => ({}) }, preventDefault() { prevented = true; } });
  assert.equal(prevented, false, 'arrow keys inside inputs are left alone');
  assert.equal(panel.getState().back, 0);

  // Moving the slider updates both state.back and pageAt text.
  review.value = '20000';
  review.fire('input');
  assert.equal(panel.getState().back, 10000, 'slider input 10 s left of right end -> 10 s back');
  assert.equal(pageAt.textContent, '10.0 s geride', 'slider input updates pageAt readout');
}

console.log('PASS ep-live-review-auto: selectable auto-interval calipers (HV, AH, VA, RR, PP), 30 s history, natural slider direction and arrow-key navigation when frozen');
