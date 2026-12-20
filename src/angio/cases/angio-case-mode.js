// Hidden-lesion case mode controller for the angiography studio.
// Owns the case session (case id, draft findings, view log, result), the ?case= URL parameter
// and the panel element. The studio asks it for lesions to draw and reports C-arm positions.

import {
  getCaseById, resolveCaseLesions, pickRandomCaseId, CASE_SYSTEMS, GRADE_BUCKETS
} from './angio-case-data.js';
import { addViewToLog, countViewsBySystem, scoreCase } from './angio-case-score.js';
import { loadCaseProgress, recordCaseResult } from './angio-case-store.js';
import { entryHtml, activeHtml, resultHtml, headerHtml, viewCountHtml } from './angio-case-view.js';
import './angio-case.css';

/** A C-arm position counts as an acquired view after it rests this long (ms). */
export const VIEW_DWELL_MS = 600;
export const CASE_URL_PARAM = 'case';
export const RANDOM_CASE = 'random';
const DEFAULT_GRADE = GRADE_BUCKETS[2];

const EMPTY_DRAFT = Object.freeze({ noSignificantLesion: false, findings: Object.freeze([]) });

function setUrlCase(caseId) {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  if (caseId) url.searchParams.set(CASE_URL_PARAM, caseId);
  else url.searchParams.delete(CASE_URL_PARAM);
  history.replaceState(null, '', url);
}

/**
 * @param {{ getLang: () => string, onChange: (info: {active: boolean, started: boolean}) => void, onJumpView: (viewId: string) => void }} options
 * @returns {object} case mode API used by the studio
 */
export function createAngioCaseMode({ getLang, onChange, onJumpView }) {
  const element = document.createElement('section');
  element.className = 'angio-case-panel';
  element.dataset.angioCase = '';
  let session = null; // { caseDef, lesions, draft, viewLog, result, error }
  let progress = loadCaseProgress();
  let dwellTimer = null;
  let pendingView = null;

  const caseSummary = () => ({ id: session.caseDef.id, difficulty: session.caseDef.difficulty });

  function render() {
    const lang = getLang();
    let body;
    if (!session) body = entryHtml({ lang, progress });
    else if (session.result) body = resultHtml({ lang, caseSummary: caseSummary(), lesions: session.lesions, result: session.result });
    else body = activeHtml({ lang, caseSummary: caseSummary(), draft: session.draft, counts: countViewsBySystem(session.viewLog), error: session.error });
    element.innerHTML = headerHtml(lang) + body;
    element.classList.toggle('is-active', Boolean(session));
  }

  function update(patch) {
    session = { ...session, ...patch };
    render();
  }

  function start(caseId) {
    const id = caseId === RANDOM_CASE ? pickRandomCaseId(Math.random, session?.caseDef.id) : caseId;
    const caseDef = getCaseById(id);
    if (!caseDef) return false;
    clearTimeout(dwellTimer);
    session = { caseDef, lesions: resolveCaseLesions(caseDef), draft: EMPTY_DRAFT, viewLog: Object.freeze([]), result: null, error: '' };
    setUrlCase(id);
    render();
    onChange({ active: true, started: true });
    return true;
  }

  function exit() {
    clearTimeout(dwellTimer);
    session = null;
    setUrlCase(null);
    render();
    onChange({ active: false, started: false });
  }

  function commitView() {
    if (!session || session.result || !pendingView) return;
    const next = addViewToLog(session.viewLog, pendingView);
    if (next === session.viewLog) return;
    session = { ...session, viewLog: next };
    const counter = element.querySelector('[data-case-views]');
    if (counter) counter.innerHTML = viewCountHtml({ lang: getLang(), counts: countViewsBySystem(next) });
  }

  /** Called on every C-arm or system change; a position is logged once it rests VIEW_DWELL_MS. */
  function noteView(system, alpha, beta) {
    if (!session || session.result || !CASE_SYSTEMS.includes(system)) return;
    pendingView = { system, alpha, beta };
    clearTimeout(dwellTimer);
    dwellTimer = setTimeout(commitView, VIEW_DWELL_MS);
  }

  function validate(draft) {
    if (draft.noSignificantLesion) return '';
    if (!draft.findings.length) return 'errEmpty';
    if (draft.findings.some(f => !f.vesselId)) return 'errSegment';
    const ids = draft.findings.map(f => f.vesselId);
    return new Set(ids).size === ids.length ? '' : 'errDuplicate';
  }

  function submit() {
    commitView();
    const error = validate(session.draft);
    if (error) { update({ error }); return; }
    const result = scoreCase(session.lesions, session.draft, session.viewLog);
    progress = recordCaseResult(session.caseDef.id, result.percent);
    update({ result, error: '' });
    onChange({ active: true, started: false });
  }

  function setFinding(index, field, value) {
    const findings = session.draft.findings.map((f, i) => (i === index
      ? { ...f, [field]: field === 'grade' ? Number(value) : value } : f));
    session = { ...session, draft: { ...session.draft, findings }, error: '' };
  }

  function onClick(event) {
    const target = event.target.closest('button');
    if (!target) return;
    const d = target.dataset;
    if ('caseRandom' in d) start(RANDOM_CASE);
    else if (d.caseStart) start(d.caseStart);
    else if ('caseExit' in d) exit();
    else if ('caseRetry' in d) start(session.caseDef.id);
    else if ('caseSubmit' in d) submit();
    else if (d.caseJump) onJumpView(d.caseJump);
    else if ('caseAdd' in d) {
      update({ draft: { ...session.draft, findings: [...session.draft.findings, { vesselId: '', grade: DEFAULT_GRADE }] }, error: '' });
    } else if (d.caseRemove !== undefined) {
      const index = Number(d.caseRemove);
      update({ draft: { ...session.draft, findings: session.draft.findings.filter((_, i) => i !== index) } });
    }
  }

  function onFormChange(event) {
    if (!session || session.result) return;
    const input = event.target;
    if (input.matches('[data-case-normal]')) {
      update({ draft: { ...session.draft, noSignificantLesion: input.checked }, error: '' });
      return;
    }
    const row = input.closest('[data-case-finding]');
    if (row && input.dataset.caseField) setFinding(Number(row.dataset.caseFinding), input.dataset.caseField, input.value);
  }

  element.addEventListener('click', onClick);
  element.addEventListener('change', onFormChange);
  render();

  return {
    element,
    render,
    start,
    exit,
    noteView,
    isActive: () => Boolean(session),
    /** True after submission: the studio may show the lesion marker again. */
    isRevealed: () => Boolean(session?.result),
    /** Lesions to draw (null outside a case, so the studio's own lesion picker applies). */
    getLesions: () => (session ? session.lesions : null),
    /** Public state for tests: never includes lesion data before submission. */
    getPublicState: () => (session ? {
      caseId: session.caseDef.id,
      views: countViewsBySystem(session.viewLog),
      submitted: Boolean(session.result),
      percent: session.result?.percent ?? null
    } : null),
    /** Starts a case from ?case=ca-003 or ?case=random; returns true when a case started. */
    startFromUrl() {
      if (typeof window === 'undefined') return false;
      const requested = new URLSearchParams(window.location.search).get(CASE_URL_PARAM);
      if (!requested) return false;
      if (start(requested)) {
        // A case link lands on the exercise, not on the atlas above it (after the first layout).
        window.requestAnimationFrame?.(() => element.scrollIntoView?.({ block: 'center' }));
        return true;
      }
      setUrlCase(null);
      return false;
    },
    dispose() { clearTimeout(dwellTimer); element.remove(); }
  };
}
