/*
 * Automated protocols of the live EP laboratory (ep-live-maneuvers.js plans and readouts): incremental atrial
 * pacing (AV WCL and its level, AH or HV block), incremental ventricular pacing from the RV apex (VA WCL, VH and
 * HA; Handbook 2.7A-B and 2.8), programmed atrial extrastimuli (ERP), the SNRT series (800-350 ms, TRT), SACT (single
 * HRA extrastimuli placed on the sinus rhythm; Handbook 2.2) and staged VT induction. A continuous plan (incremental
 * pacing) goes out as one train and is cut at the first block; the others run step by step.
 * The panel builds the box with createProtocolBox, calls tick() every simulation slice, reset() on a new case
 * and render() with the console.
 */
import { planProtocol, nextVtStep, analyzeStep, summarizeProtocol, gradeRefractory, placeSact, ERP_PROTOCOL_S1 } from './ep-live-maneuvers.js';
import { placeDrive, driveStart } from './ep-live-stim.js';

export const PROTOCOL_KINDS = Object.freeze(['avbcl', 'vabcl', 'erp', 'snrt', 'sact', 'vt']);
// Incremental pacing: the train stops at the first block (AV or VA Wenckebach point).
const INCREMENTAL = new Set(['avbcl', 'vabcl']);

/** Protocol pacing site: the RV apex for VT induction and incremental ventricular pacing, the HRA for SACT, else the chosen atrial site. */
export const protocolSite = (kind, chosen) => (kind === 'vt' || kind === 'vabcl' ? 'rv' : kind === 'sact' || chosen === 'rv' ? 'hra' : chosen);

/** Summary text of a finished protocol (t: LIVE_TEXT of the language). */
export function protocolSummaryText(t, kind, summary, drugs) {
  if (kind === 'vt') return t.sumVt(summary);
  if (kind === 'avbcl') return t.sumAvbcl(summary);
  if (kind === 'vabcl') return t.sumVabcl(summary);
  if (kind === 'erp') return t.sumErp(gradeRefractory(summary, { drive: ERP_PROTOCOL_S1, drugs }));
  if (kind === 'sact') return t.sumSact(summary);
  return t.sumSnrt(summary);
}

/**
 * @param {Document} doc
 * @param {{ el: Function, option: Function, text: Function, heart: Function, now: Function, site: Function, drugs: Function, wake: Function }} io
 *   text: LIVE_TEXT of the language; heart / now: the running heart and simulation time; site: the stimulator's
 *   site; drugs: the drugs given; wake: resume the monitor if it is frozen.
 */
export function createProtocolBox(doc, { el, option, text, heart, now, site, drugs, wake }) {
  let kind = 'avbcl', run = null, rows = [], summary = '';
  const box = el('section', 'ep-pace ep-live-protocols');
  const title = el('h4', 'ep-pace-title');
  const sel = el('select', '', { 'data-ep-live-protocol': '' });
  const btn = el('button', 'ep-pace-deliver', { type: 'button', 'data-ep-live-protocol-run': '' });
  const list = el('ol', 'ep-live-protocol-rows', { 'data-ep-live-protocol-rows': '' });
  const result = el('p', 'ep-pace-result', { 'aria-live': 'polite', 'data-ep-live-protocol-summary': '' });
  const actions = el('div', 'ep-pace-actions');
  actions.append(sel, btn);
  box.append(title, actions, list, result);

  // An SACT step is coupled to the sinus rhythm at the time it is delivered.
  function placed(index) {
    const step = run.steps[index];
    if (run.kind !== 'sact') return step;
    const t = now();
    run.steps[index] = placeSact(step, heart().events(t - 4000, t), t);
    return run.steps[index];
  }
  function start() {
    wake();
    // The basic sinus cycle the heart runs at now (a drug changes it): CSNRT, TRT and the SACT couplings.
    const steps = planProtocol(kind, { start: now() + 500, site: protocolSite(kind, site()), sinusCl: heart().param('sinusCl') });
    run = { kind, steps, index: 0 };
    rows = [];
    summary = text().protocolRunning;
    heart().stimulate(steps[0].continuous ? steps.flatMap((s) => s.stims) : placed(0).stims);
    render();
  }
  function finish() {
    if (!run) return;
    // CSNRT subtracts the sinus cycle the heart runs at now (a drug changes it), not the case table value.
    const sum = summarizeProtocol(run.kind, rows, { sinusCl: heart().param('sinusCl'), drugs: drugs() });
    summary = protocolSummaryText(text(), run.kind, sum, drugs());
    run = null;
    render();
  }
  function tick() {
    const t = now();
    if (!run || t < run.steps[run.index].end) return;
    const step = run.steps[run.index];
    const row = analyzeStep(run.kind, heart().events(step.stims[0].t - 3000, t), step);
    rows.push(row);
    run.index++;
    // An induced tachycardia ends the extrastimulus protocol; the first AV (or VA) block ends incremental
    // pacing, whose train is cut there.
    const blocked = INCREMENTAL.has(run.kind) && row.block;
    if (blocked) heart().stopPacing();
    const next = run.kind === 'vt' && nextVtStep(step, row);   // adaptive VT induction: none after VT or the sixth stage
    if (next) run.steps.push(placeDrive(next, driveStart(heart().events(t - 3000, t), t, 'rv', next.drive)));
    // SACT ends at the first extrastimulus that no longer captures the atrium.
    if (blocked || (run.kind === 'erp' && row.sustained) || (run.kind === 'sact' && !row.capture) || run.index >= run.steps.length) finish();
    else { if (!step.continuous) heart().stimulate(placed(run.index).stims); render(); }
  }
  function render() {
    const t = text();
    title.textContent = t.protocols;
    sel.replaceChildren(...PROTOCOL_KINDS.map((id) => option(id, t.protocolKinds[id])));
    sel.value = kind;
    sel.disabled = Boolean(run);
    btn.textContent = run ? t.protocolStop : t.protocolStart;
    btn.setAttribute('aria-pressed', String(Boolean(run)));
    const fmt = { avbcl: t.rowAvbcl, vabcl: t.rowVabcl, erp: t.rowErp, sact: t.rowSact, vt: t.rowVt }[run?.kind ?? kind] || t.rowSnrt;
    list.replaceChildren(...rows.map((r) => { const li = doc.createElement('li'); li.textContent = fmt(r); return li; }));
    list.hidden = !rows.length;
    result.textContent = summary;
  }
  sel.addEventListener('change', () => { kind = sel.value; rows = []; summary = ''; render(); });
  btn.addEventListener('click', () => { if (run) { heart().stopPacing(); finish(); } else start(); });

  return {
    element: box, tick, render,
    reset() { run = null; rows = []; summary = ''; },
    state: () => ({ running: Boolean(run), rows: rows.slice(), summary })
  };
}
