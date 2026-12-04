/*
 * Induced VT characterization in the live lab (Handbook 7.3, 7.3B, 7.4A and 8.4A). Once a sustained
 * monomorphic VT runs, a 12-lead snapshot is recorded (ecg12.js) and read: QRS width, the terminal QRS in
 * V1 (positive: RBBB morphology, negative: LBBB) and the frontal axis. It is set beside the patient's
 * stored spontaneous (clinical) VT and compared lead by lead with the pace-map correlation
 * (pmap-model.js compare); the learner classifies the induced VT as clinical or nonclinical. The same VT
 * resembles the clinical one in all 12 leads (the pace-mapping rule of 8.4A). A polymorphic run is never
 * recorded here (Handbook 7.2B). Schematic dipole lobes, never patient ECGs.
 * The panel builds the box with createVt12Box and calls reset() on a new case and render() with the console.
 */
import { LEADS, sampleLeads, vectorAt, drawEcg12 } from './ecg12.js';
import { compare } from './pmap-model.js';
import { VT_MORPH_TEXT } from './ves-loc-text.js';

export const LEAD_MATCH_R = 0.9;   // teaching value: a lead "resembles" at r >= 0.90 (the handbook gives no number)
const ONSET = 0.05;                // QRS onset and end: share of the peak heart vector (as pmap-model.js)
const WINDOW = Object.freeze({ from: -20, to: 240, step: 1 });
const AVF_GAIN = Math.sqrt(3) / 2; // ecg12.js: aVF = II - I/2 = 0.866 y

const lobe = (dir, t, sigma, amp) => Object.freeze({ dir, t, sigma, amp });
// The induced scar VT of the live model (ep-live-model.js QRS.vt: lead I and II negative, V1 positive): a left
// ventricular exit with RBBB morphology, a superior axis and a QRS over 140 ms. Teaching lobes.
export const INDUCED_VT = Object.freeze([lobe([-0.2, -0.5, 0.3], 35, 18, 0.5), lobe([-0.5, -0.75, 0.45], 80, 24, 1.4), lobe([-0.3, -0.3, 0.8], 128, 18, 0.7)]);
// The patient's spontaneous VT on record: the induced VT itself (recorded a little smaller, its terminal force a
// few ms later), a second left ventricular exit with the same RBBB name but an inferior axis, or a right
// ventricular one with LBBB morphology and a superior axis. Teaching lobes and cycle lengths.
export const CLINICAL_VTS = Object.freeze({
  same: { cl: 380, clinical: true, lobes: INDUCED_VT.map((l, i) => lobe(l.dir, l.t + (i === 2 ? 4 : 0), l.sigma, l.amp * 0.9)) },
  'rbbb-inferior': { cl: 420, clinical: false, lobes: [lobe([-0.1, 0.5, 0.3], 35, 18, 0.5), lobe([-0.45, 0.8, 0.4], 80, 24, 1.4), lobe([-0.3, 0.3, 0.8], 128, 18, 0.7)] },
  'lbbb-superior': { cl: 340, clinical: false, lobes: [lobe([0.3, -0.4, -0.3], 35, 18, 0.5), lobe([0.5, -0.7, -0.5], 80, 24, 1.4), lobe([0.4, -0.3, -0.7], 128, 18, 0.7)] }
});
export const CLINICAL_IDS = Object.freeze(Object.keys(CLINICAL_VTS));

/** The clinical record of a new case: the induced VT half the time, else one of the two others. */
export const pickClinical = (rand = Math.random) => (rand() < 0.5 ? 'same' : rand() < 0.5 ? 'rbbb-inferior' : 'lbbb-superior');

/** Sampled 12 leads of a VT beat with its QRS onset and end (sample indices) and width (ms). */
export function vtEcg(lobes) {
  const sampled = sampleLeads(lobes, WINDOW);
  const mag = sampled.t.map((t) => Math.hypot(...vectorAt(lobes, t)));
  const peak = Math.max(...mag);
  const onset = mag.findIndex((m) => m >= ONSET * peak);
  let end = mag.length - 1;
  while (end > onset && mag[end] < ONSET * peak) end--;
  return { sampled, onset, end, qrs: (end - onset) * WINDOW.step };
}

/** Bundle branch name of a VT (Handbook 7.3B): the largest deflection of the last third of the QRS in V1. */
export function v1Terminal(ecg) {
  const tail = ecg.sampled.leads.V1.slice(ecg.end - Math.round((ecg.end - ecg.onset) / 3), ecg.end + 1);
  const ext = tail.reduce((a, v) => (Math.abs(v) > Math.abs(a) ? v : a), 0);
  return ext >= 0 ? 'rbbb' : 'lbbb';
}

/** Frontal QRS axis (degrees, -180 to 180) from the net areas of I and aVF; inferior when aVF is net positive. */
export function frontalAxis(ecg) {
  const area = (l) => ecg.sampled.leads[l].slice(ecg.onset, ecg.end + 1).reduce((s, v) => s + v, 0);
  const deg = Math.round((Math.atan2(area('aVF') / AVF_GAIN, area('I')) * 180) / Math.PI);
  return { deg, inferior: deg > 0 };
}

/** QRS width, V1 terminal name and axis of a VT beat, with its sampled leads. */
export function characterize(lobes) {
  const ecg = vtEcg(lobes);
  return { ecg, qrs: ecg.qrs, bundle: v1Terminal(ecg), axis: frontalAxis(ecg) };
}

const asQrs = (ecg) => ({ leads: LEADS.map((l) => ecg.sampled.leads[l]), onset: ecg.onset, duration: ecg.end - ecg.onset });
/** Lead-by-lead correlation of the induced VT with a clinical record; the same VT resembles it in all 12 leads. */
export function compareVt(induced, clinical) {
  const { perLead, score } = compare(asQrs(clinical), asQrs(induced));
  const mismatched = LEADS.filter((_, i) => perLead[i] < LEAD_MATCH_R);
  return { perLead, score: Math.round(score), matched: LEADS.length - mismatched.length, mismatched, same: !mismatched.length };
}

/** The learner's answer against the record: clinical only when the record is the induced VT itself. */
export function gradeVtAnswer(choice, clinicalId) {
  const truth = CLINICAL_VTS[clinicalId]?.clinical ? 'clinical' : 'nonclinical';
  return { choice, truth, correct: choice === truth };
}

const CANVAS_STYLE = 'display:block;width:100%;height:190px;border-radius:6px;margin:4px 0';

/**
 * The console box. lang(): 'tr' | 'en'; text(): the vt12 strings of ep-live-text.js; read(): { vtActive, rr }
 * of the live heart. Returns { element, render, reset, state, setClinical }.
 */
export function createVt12Box(doc, { lang, text, read }) {
  const el = (tag, cls, attrs = {}) => { const n = doc.createElement(tag); if (cls) n.className = cls; for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); return n; };
  let st = { clinicalId: pickClinical(), snap: null, shown: null, answer: null, message: '' };
  const box = el('section', 'ep-pace ep-live-vt12', { 'data-ep-live-vt12': '' });
  const title = el('h4', 'ep-pace-title');
  const snapBtn = el('button', 'ep-pace-deliver', { type: 'button', 'data-ep-live-vt12-snap': '' });
  const msg = el('p', 'ep-pace-note', { 'data-ep-live-vt12-msg': '' });
  const view = el('div', '', { 'data-ep-live-vt12-view': '' });
  const canvases = ['induced', 'clinical'].map((k) => el('canvas', 'ecg12-canvas', { role: 'img', style: CANVAS_STYLE, 'data-ep-live-vt12-ecg': k }));
  const readout = el('p', 'ep-pace-note', { 'data-ep-live-vt12-readout': '' });
  const question = el('p', 'ep-pace-title');
  const actions = el('div', 'ep-pace-actions');
  const compareBtn = el('button', 'ep-pace-retry', { type: 'button', 'data-ep-live-vt12-compare': '' });
  const answerBtns = ['clinical', 'nonclinical'].map((k) => el('button', 'ep-pace-retry', { type: 'button', 'data-ep-live-vt12-answer': k }));
  const result = el('p', 'ep-pace-result', { 'aria-live': 'polite', 'data-ep-live-vt12-result': '' });
  const card = el('details', 'ep-live-vt12-card', { 'data-ep-live-vt12-card': '' });
  const cardTitle = el('summary'); const cardList = el('ul', 'ep-live-hints'); const cardSource = el('p', 'ep-pace-note');
  actions.append(compareBtn, ...answerBtns);
  view.append(canvases[0], readout, canvases[1], question, actions, result);
  card.append(cardTitle, cardList, cardSource);
  box.append(title, snapBtn, msg, view, card);

  const comparison = () => compareVt(st.snap.ecg, vtEcg(CLINICAL_VTS[st.clinicalId].lobes));
  snapBtn.addEventListener('click', () => {
    const live = read();
    st = live.vtActive ? { ...st, snap: { ...characterize(INDUCED_VT), cl: live.rr }, shown: null, answer: null, message: '' } : { ...st, snap: null, shown: null, answer: null, message: 'needVt' };
    render();
  });
  compareBtn.addEventListener('click', () => { st = { ...st, shown: comparison() }; render(); });
  answerBtns.forEach((b) => b.addEventListener('click', () => { st = { ...st, shown: comparison(), answer: gradeVtAnswer(b.dataset.epLiveVt12Answer, st.clinicalId) }; render(); }));

  function render() {
    const t = text(), card = VT_MORPH_TEXT[lang()], snap = st.snap;
    title.textContent = t.title; snapBtn.textContent = t.snap; compareBtn.textContent = t.compare; question.textContent = t.question;
    answerBtns.forEach((b) => { const k = b.dataset.epLiveVt12Answer; b.textContent = t[k]; b.setAttribute('aria-pressed', String(st.answer?.choice === k)); b.className = st.answer?.truth === k ? 'ep-pace-retry is-correct' : 'ep-pace-retry'; });
    msg.textContent = st.message ? t[st.message] : snap ? '' : t.idle;
    view.hidden = !snap;
    readout.textContent = snap ? t.readout(snap) : '';
    const shown = st.shown, verdict = st.answer ? `${st.answer.correct ? t.correct : t.wrong} ${t.verdict[st.clinicalId]}` : '';
    result.textContent = shown ? [verdict, t.compared(shown)].filter(Boolean).join(' ') : '';
    cardTitle.textContent = card.title; cardSource.textContent = card.source;
    cardList.replaceChildren(...card.points.map((p) => { const li = el('li'); li.textContent = p; return li; }));
    if (!snap) return;
    const rec = CLINICAL_VTS[st.clinicalId];
    canvases[0].setAttribute('aria-label', t.inducedTitle(snap.cl)); canvases[1].setAttribute('aria-label', t.clinicalTitle(rec.cl));
    drawEcg12(canvases[0], snap.ecg.sampled, { lang: lang(), title: t.inducedTitle(snap.cl) });
    drawEcg12(canvases[1], vtEcg(rec.lobes).sampled, { lang: lang(), title: t.clinicalTitle(rec.cl) });
  }

  return {
    element: box,
    render,
    reset() { st = { clinicalId: pickClinical(), snap: null, shown: null, answer: null, message: '' }; },
    setClinical(id) { if (CLINICAL_VTS[id]) { st = { ...st, clinicalId: id, shown: null, answer: null }; render(); } },
    state: () => ({ clinicalId: st.clinicalId, answer: st.answer, shown: st.shown && { score: st.shown.score, matched: st.shown.matched, mismatched: st.shown.mismatched, same: st.shown.same },
      snap: st.snap && { cl: st.snap.cl, qrs: st.snap.qrs, bundle: st.snap.bundle, axis: st.snap.axis }, message: st.message })
  };
}
