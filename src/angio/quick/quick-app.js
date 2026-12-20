// Quick angio page: state and wiring of the two cine panes, the answer bar, the feedback and the
// session. The page state is an immutable object replaced on each change; the answer of the
// round stays inside the round object until "Check".

import { injectionSeconds } from '../fluoroscopy-sim.js';
import { STANDARD_ANGIO_VIEWS } from '../angio-data.js';
import { randomSeed } from '../virtual/virtual-rng.js';
import { clampAngles } from '../virtual/virtual-camera.js';
import { generateRound, answerSegments } from './quick-round.js';
import { scoreRound } from './quick-score.js';
import { buildFeedback, segmentInfo } from './quick-feedback.js';
import { newSession, recordResult, advance, isFinished, currentSeed, territoryTally } from './quick-session.js';
import { EMPTY_DRAFT, toggleNone, pickSegment, pickGrade, addSlot, removeSlot, activateSlot, isComplete, toAnswer } from './quick-answer.js';
import { loadStats, recordRound, recordSession, rememberLevel } from './quick-store.js';
import { quickQuery } from './quick-url.js';
import { textOf } from './quick-text.js';
import { createPane } from './quick-pane.js';
import { layoutHtml } from './quick-layout.js';
import { answerHtml, feedbackHtml } from './quick-view-answer.js';
import { barHtml, paneCaption, viewBarHtml, endHtml } from './quick-view-chrome.js';
import { getThoraxLayerStats } from '../fluoro-background.js';

const STATUS_MS = 2200;

const view = id => STANDARD_ANGIO_VIEWS.find(v => v.id === id);
const anglesOf = v => Object.freeze({ alpha: v.alpha, beta: v.beta });

/**
 * Mounts the page.
 * @param {{mount:HTMLElement, getLang:() => string, start:{level:string, baseSeed:number|null, daily:boolean}}} options
 * @returns {{render:() => void, destroy:() => void, debug:() => object}}
 */
export function createQuickApp({ mount, getLang, start }) {
  mount.innerHTML = layoutHtml();
  const q = sel => mount.querySelector(sel);
  const ui = {
    bar: q('[data-qa-bar]'), play: q('[data-qa-play]'), hint: q('[data-qa-hint]'), viewbar: q('[data-qa-viewbar]'),
    answer: q('[data-qa-answer]'), end: q('[data-qa-end]'), live: q('[data-qa-live]'),
    selectBtns: [...mount.querySelectorAll('[data-qa-select]')], canvases: [...mount.querySelectorAll('[data-qa-cine]')]
  };
  let s = Object.freeze({
    lang: getLang(), session: null, round: null, angles: [], selected: 0, draft: EMPTY_DRAFT, phase: 'answer',
    fb: null, stats: loadStats()
  });
  let statusTimer = 0;

  const paneState = i => ({
    vesselTrees: s.round.tree, system: s.round.system, alpha: s.angles[i].alpha, beta: s.angles[i].beta,
    activeLesions: s.round.rendererLesions, hideLesionMarkers: s.phase !== 'feedback', showLabels: s.phase === 'feedback',
    catheterRoute: 'femoral', isTr: s.lang !== 'en'
  });
  const panes = ui.canvases.map((canvas, index) => createPane({
    index, canvas, getState: () => paneState(index), getAngles: () => s.angles[index],
    onSelect: i => { if (s.selected !== i) set({ selected: i }); },
    onAngles: (i, a) => setAngles(i, a)
  }));

  function set(patch) {
    s = Object.freeze({ ...s, ...patch });
    render();
  }

  function setAngles(i, a) {
    const next = s.angles.map((x, k) => (k === i ? Object.freeze({ ...a }) : x));
    s = Object.freeze({ ...s, angles: next });
    renderPanes();
    keepFocus(renderViewBar);
  }

  /** Runs a redraw and puts keyboard focus back on the control that had it (the markup is rebuilt). */
  function keepFocus(draw) {
    const key = mount.contains(document.activeElement) ? document.activeElement.dataset?.qaKey : null;
    draw();
    if (key) mount.querySelector(`[data-qa-key="${key}"]`)?.focus({ preventScroll: true });
  }

  function render() {
    keepFocus(draw);
  }

  function draw() {
    const tx = textOf(s.lang);
    const ended = s.phase === 'end';
    ui.play.hidden = ended;
    ui.end.hidden = !ended;
    q('[data-qa-heading]').textContent = tx.heading;
    q('[data-qa-lead]').textContent = tx.lead;
    q('[data-qa-disclaimer-inline]').textContent = tx.disclaimer;
    ui.bar.innerHTML = barHtml({ session: s.session, system: s.round.system, tx });
    ui.hint.textContent = tx.dragHint;
    if (ended) renderEnd(tx);
    else { renderPanes(); renderViewBar(); renderAnswer(tx); }
  }

  function renderPanes() {
    const tx = textOf(s.lang);
    s.angles.forEach((angles, i) => {
      const cap = paneCaption({ index: i, angles, selected: s.selected === i, tx });
      ui.selectBtns[i].textContent = cap.text;
      ui.selectBtns[i].setAttribute('aria-pressed', String(cap.pressed));
      ui.canvases[i].setAttribute('aria-label', cap.text);
      ui.canvases[i].closest('.qa-pane').classList.toggle('is-selected', cap.pressed);
    });
  }

  function renderViewBar() {
    const tx = textOf(s.lang);
    ui.viewbar.innerHTML = viewBarHtml({ system: s.round.system, selected: s.selected, angles: s.angles[s.selected], suggested: s.round.views[s.selected], tx });
  }

  function renderAnswer(tx) {
    if (s.phase === 'feedback') {
      ui.answer.innerHTML = feedbackHtml({ fb: s.fb, tx, last: s.session.index + 1 >= s.session.length, seed: s.round.seed });
    } else {
      const segments = answerSegments(s.round.tree, s.round.system).map(v => ({ id: v.id, aha: segmentInfo(s.round.tree, v.id, s.lang).aha }));
      ui.answer.innerHTML = answerHtml({ draft: s.draft, segments, tx, lang: s.lang });
    }
  }

  function renderEnd(tx) {
    ui.end.innerHTML = endHtml({ session: s.session, tally: territoryTally(s.session), stats: s.stats, tx });
  }

  function writeUrl() {
    const search = quickQuery({ level: s.session.level, daily: s.session.daily, seed: s.round.seed });
    history.replaceState(null, '', `${location.pathname}${search}`);
  }

  function loadRound(session) {
    const round = generateRound(currentSeed(session), session.level);
    s = Object.freeze({ ...s, session, round, angles: round.views.map(anglesOf), selected: 0, draft: EMPTY_DRAFT, phase: 'answer', fb: null });
    panes.forEach(p => p.cine.setPlaying(true));
    injectAll();
    writeUrl();
    render();
  }

  function startSession({ level, baseSeed, daily }) {
    rememberLevel(level);
    loadRound(newSession({ level, baseSeed: baseSeed ?? randomSeed() % 1000000, daily }));
  }

  function injectAll() {
    const seconds = injectionSeconds(s.round.system, s.round.rendererLesions, s.round.tree);
    panes.forEach(p => p.cine.inject(seconds));
  }

  function check() {
    if (!isComplete(s.draft)) return;
    const tx = textOf(s.lang);
    const answer = toAnswer(s.draft);
    const result = scoreRound(s.round, answer);
    const fb = buildFeedback({ round: s.round, answer, result, angles: s.angles, lang: s.lang });
    const session = recordResult(s.session, s.round, result);
    const stats = recordRound({ verdict: result.verdict, streak: session.streak });
    s = Object.freeze({ ...s, session, stats, phase: 'feedback', fb });
    render();
    ui.live.textContent = tx.liveVerdict(tx.verdict[result.verdict]);
    ui.answer.querySelector('[data-qa-key="next"]')?.focus({ preventScroll: true });
  }

  function next() {
    const session = advance(s.session);
    if (!isFinished(session)) { loadRound(session); focusAnswerStart(); return; }
    const stats = recordSession({ level: session.level, score: session.score });
    panes.forEach(p => p.cine.setPlaying(false));
    s = Object.freeze({ ...s, session, stats, phase: 'end' });
    render();
    ui.end.querySelector('[data-qa-end-title]')?.focus();
  }

  function focusAnswerStart() {
    ui.answer.querySelector('[data-qa-key="none"]')?.focus({ preventScroll: true });
  }

  function status(text) {
    const el = ui.answer.querySelector('[data-qa-status]');
    if (!el) return;
    el.textContent = text;
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => { el.textContent = ''; }, STATUS_MS);
  }

  async function copyLink() {
    const tx = textOf(s.lang);
    try { await navigator.clipboard.writeText(location.href); status(tx.copied); } catch { status(tx.copyFailed); }
  }

  const actions = {
    none: () => set({ draft: toggleNone(s.draft) }),
    add: () => set({ draft: addSlot(s.draft) }),
    check, next, copy: copyLink,
    again: () => startSession({ level: s.session.level, baseSeed: null, daily: false }),
    inject: injectAll,
    suggested: () => setAngles(s.selected, anglesOf(s.round.views[s.selected]))
  };

  const onClick = e => {
    const t = e.target.closest('button');
    if (!t || !mount.contains(t) || t.disabled) return;
    const d = t.dataset;
    if (d.qaSelect !== undefined) set({ selected: Number(d.qaSelect) });
    else if (d.qaSeg) set({ draft: pickSegment(s.draft, d.qaSeg) });
    else if (d.qaGrade) set({ draft: pickGrade(s.draft, Number(d.qaGrade)) });
    else if (d.qaSlot !== undefined) set({ draft: activateSlot(s.draft, Number(d.qaSlot)) });
    else if (d.qaRemove !== undefined) set({ draft: removeSlot(s.draft, Number(d.qaRemove)) });
    else if (d.qaView) { const v = view(d.qaView); if (v) setAngles(s.selected, clampAngles(v.alpha, v.beta)); }
    else if (d.qaLevel) startSession({ level: d.qaLevel, baseSeed: null, daily: false });
    else if (d.qaAct) actions[d.qaAct]?.();
  };
  mount.addEventListener('click', onClick);

  startSession(start);

  return {
    render: () => { s = Object.freeze({ ...s, lang: getLang() }); render(); },
    destroy: () => { mount.removeEventListener('click', onClick); panes.forEach(p => p.dispose()); },
    debug: () => ({
      phase: s.phase, index: s.session.index, level: s.session.level, system: s.round.system, selected: s.selected,
      angles: s.angles.map(a => ({ ...a })), draft: s.draft, score: s.session.score, streak: s.session.streak,
      daily: s.session.daily, baseSeed: s.session.baseSeed, stats: s.stats,
      cine: panes.map(p => p.cine.frameStats()), layers: getThoraxLayerStats(),
      // The round (and with it the answer) is exposed only after "Check".
      reveal: s.phase === 'feedback' || s.phase === 'end' ? { seed: s.round.seed, lesions: s.round.lesions, views: s.round.views, verdict: s.fb?.verdict } : null
    })
  };
}
