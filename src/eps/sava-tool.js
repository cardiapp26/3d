import { SAVA_CASES, SAVA_CASE_IDS, DIAGNOSES, savaTimeline, savaCriteria, savaVerdict, savaPitfalls } from './sava-model.js';
import { SAVA_TEXT, SAVA_LINKS } from './sava-text.js';
import { renderMiniEgm, domKit } from './ep-mini-egm.js';

/*
 * SA-VA workbench: choose a tachycardia, set the RV pacing cycle, read the
 * schematic recording with calipers (or measure it yourself), and see how the
 * three published criteria and their pitfalls behave. Logic: sava-model.js.
 */
const CALIPERS = ['tcl', 'va', 'sa', 'ppi'];

export function createSavaTool(doc, getLang = () => 'tr') {
  const { el, svg, button, list, links } = domKit(doc);
  const T = () => SAVA_TEXT[getLang() === 'en' ? 'en' : 'tr'];
  const state = { caseId: 'ortSeptal', faster: 20, calipers: new Set(['va', 'sa']), measure: false, revealed: false, quiz: null, score: { right: 0, total: 0 } };

  const root = el('section', 'ep-bench', { 'data-sava': '' });
  const title = el('h4'), intro = el('p', 'amap-note');
  const how = el('details', 'ep-bench-how'), howSummary = el('summary'), howList = el('ul');
  how.append(howSummary, howList);
  const caseRow = el('div', 'amap-toggles', { 'data-sava-cases': '' });
  const caseButtons = new Map(SAVA_CASE_IDS.map((id) => {
    const b = button('amap-toggle', { 'data-sava-case': id }, () => { state.caseId = id; state.quiz = null; state.revealed = false; render(); });
    caseRow.append(b); return [id, b];
  }));
  const pclLabel = el('label', 'amap-field ep-bench-slider');
  const pclName = el('span'), pclOut = el('output', '', { 'data-sava-pcl-out': '' });
  const pcl = el('input', '', { type: 'range', min: '0', max: '60', step: '5', 'data-sava-pcl': '' });
  pcl.addEventListener('input', () => { state.faster = Number(pcl.value); render(); });
  pclLabel.append(pclName, pcl, pclOut);
  const windowNote = el('p', 'ep-bench-window', { 'data-sava-window': '' });
  const recording = svg('mini-egm', { 'data-sava-egm': '' });
  const caliperRow = el('div', 'amap-toggles', { 'data-sava-calipers': '' });
  const caliperButtons = new Map(CALIPERS.map((id) => {
    const b = button('amap-toggle', { 'data-sava-caliper': id }, () => {
      const next = new Set(state.calipers);
      if (next.has(id)) next.delete(id); else next.add(id);
      state.calipers = next; render();
    });
    caliperRow.append(b); return [id, b];
  }));
  const showAll = button('amap-toggle', { 'data-sava-all': '' }, () => { state.calipers = new Set(CALIPERS); render(); });
  const measure = button('amap-toggle', { 'data-sava-measure': '' }, () => { state.measure = !state.measure; state.revealed = false; render(); });
  const reveal = button('amap-toggle', { 'data-sava-reveal': '' }, () => { state.revealed = true; render(); });
  caliperRow.append(showAll, measure, reveal);
  const caption = el('p', 'amap-note');
  const layout = el('div', 'ep-bench-layout');
  const readout = el('dl', 'amap-readout', { 'data-sava-readout': '' });
  const side = el('div', 'ep-bench-side');
  const critTitle = el('h5'), critList = el('ul', 'ep-bench-criteria', { 'data-sava-criteria': '' });
  const verdict = el('p', 'svt-verdict', { role: 'status', 'data-sava-verdict': '' });
  side.append(critTitle, critList, verdict);
  layout.append(readout, side);
  const pitTitle = el('h5'), pitList = el('ul', 'ep-bench-pitfalls', { 'data-sava-pitfalls': '' });
  const quizBox = el('section', 'ep-bench-quiz', { 'data-sava-quiz': '' });
  const quizTitle = el('h5'), quizStatus = el('p', 'svt-verdict', { role: 'status', 'data-sava-quiz-status': '' });
  const quizStart = button('amap-toggle', { 'data-sava-quiz-start': '' }, () => {
    const pool = SAVA_CASE_IDS.filter((id) => id !== state.quiz?.caseId);
    const caseId = pool[Math.floor(Math.random() * pool.length)];
    state.quiz = { caseId, answer: null }; state.caseId = caseId; state.faster = 20; state.measure = false; state.calipers = new Set(CALIPERS);
    render();
  });
  const quizScore = el('span', 'wpw-bw-score', { 'data-sava-score': '' });
  const quizAnswers = el('div', 'amap-toggles', { 'data-sava-answers': '' });
  const answerButtons = new Map(DIAGNOSES.map((d) => {
    const b = button('amap-toggle', { 'data-sava-answer': d }, () => answer(d));
    quizAnswers.append(b); return [d, b];
  }));
  const quizHead = el('div', 'amap-toggles'); quizHead.append(quizStart, quizScore);
  quizBox.append(quizTitle, quizHead, quizAnswers, quizStatus);
  const source = el('p', 'amap-source');
  root.append(title, intro, how, caseRow, pclLabel, windowNote, caliperRow, recording, caption, layout, pitTitle, pitList, quizBox, source);

  function answer(d) {
    const q = state.quiz;
    if (!q || q.answer) return;
    const right = SAVA_CASES[q.caseId].truth === d;
    state.quiz = { ...q, answer: d, right };
    state.score = { right: state.score.right + (right ? 1 : 0), total: state.score.total + 1 };
    render();
  }

  function render() {
    const t = T();
    const c = SAVA_CASES[state.caseId];
    const quizOpen = Boolean(state.quiz && !state.quiz.answer);
    const hide = (state.measure && !state.revealed) || quizOpen;
    title.textContent = t.title; intro.textContent = t.intro; howSummary.textContent = t.howTitle; list(howList, t.how);
    for (const [id, b] of caseButtons) { b.textContent = t.cases[id]; b.setAttribute('aria-pressed', String(id === state.caseId && !state.quiz)); b.disabled = quizOpen; }
    caseRow.hidden = quizOpen;
    const pacing = c.tcl - state.faster;
    pcl.value = String(state.faster);
    pclName.textContent = t.pclLabel;
    pclOut.textContent = `${pacing} ms (${state.faster} ms ${t.faster}, TCL ${c.tcl} ms)`;
    const tl = savaTimeline(state.caseId, pacing);
    const m = tl.measure;
    windowNote.textContent = t.window[m.check.status];
    windowNote.setAttribute('data-status', m.check.status);

    // Recording with calipers.
    const k = tl.marks;
    const geometry = {
      tcl: { ch: 'surf', from: 0, to: c.tcl }, va: { ch: 'hra', from: k.vaBeat, to: k.vaBeat + c.va },
      sa: { ch: 'hra', from: k.lastS, to: k.lastA }, ppi: { ch: 'rva', from: k.lastS, to: m.applicable ? k.ret : k.lastS }
    };
    const valueOf = { tcl: c.tcl, va: m.va, sa: m.sa, ppi: m.ppi };
    const calipers = CALIPERS.filter((id) => state.calipers.has(id) && (id !== 'ppi' || m.applicable))
      .map((id) => ({ id, ...geometry[id], active: true, label: hide ? `${t.calipers[id]} = ?` : `${t.calipers[id]} ${valueOf[id]}` }));
    renderMiniEgm(doc, recording, {
      title: t.recording, timeLabel: t.time, span: tl.span,
      channels: ['surf', 'hra', 'his', 'rva'].map((id) => ({ id, label: t.channels[id] })),
      events: tl.events, calipers,
      bands: [{ from: k.lastS - 3 * pacing - 10, to: k.lastS + 20, label: `RVA ${pacing} ms`, tone: 'paced' }]
    });
    recording.setAttribute('data-case', quizOpen ? 'hidden' : state.caseId);
    caption.textContent = t.recording;
    for (const [id, b] of caliperButtons) { b.textContent = `${t.calipers[id]}: ${t.steps[id]}`; b.setAttribute('aria-pressed', String(state.calipers.has(id))); }
    showAll.textContent = t.showAll; measure.textContent = t.measureMode; measure.setAttribute('aria-pressed', String(state.measure));
    reveal.textContent = t.reveal; reveal.hidden = !state.measure || state.revealed || quizOpen;

    // Readout.
    const r = t.readout;
    const num = (v) => (hide ? '?' : `${v} ms`);
    const rows = [[r.va, num(m.va)], [r.sa, num(m.sa)], [r.saVa, num(m.saVa)], [r.ppiTcl, num(m.ppiTcl)], [r.deltaAh, num(m.deltaAh)], [r.cppiTcl, num(m.cppiTcl)], [r.response, t.responses[m.response]]];
    readout.replaceChildren(...rows.flatMap(([a, b]) => { const dt = el('dt'); dt.textContent = a; const dd = el('dd'); dd.textContent = b; return [dt, dd]; }));

    // Criteria and verdict (hidden while the learner measures or answers).
    critTitle.textContent = t.criteriaTitle;
    const crit = savaCriteria(m);
    const truthSide = c.truth;
    critList.replaceChildren(...(hide ? [] : crit).map((row) => {
      const li = el('li', '', { 'data-sava-criterion': row.id, 'data-says': row.says });
      const ok = row.says === truthSide || (truthSide === 'ort' && (row.says === 'septal' || row.says === 'freeWall'));
      li.setAttribute('data-correct', String(ok));
      li.textContent = `${t.criteria[row.id]}: ${row.value} ms → ${t.says[row.says]}`;
      return li;
    }));
    const v = savaVerdict(m);
    verdict.hidden = hide;
    verdict.setAttribute('data-verdict', v);
    verdict.setAttribute('data-state', v === truthSide ? 'single' : 'conflict');
    verdict.textContent = !m.applicable ? t.notApplicable
      : `${t.verdict}: ${t.diagnoses[v]}. ${t.truth}: ${t.diagnoses[truthSide]}. ${v === truthSide ? t.agree : t.disagree}`;

    const pits = hide ? [] : savaPitfalls(state.caseId, m);
    pitTitle.textContent = t.pitfallsTitle; pitTitle.hidden = !pits.length;
    pitList.replaceChildren(...pits.map((p) => { const li = el('li', '', { 'data-sava-pitfall': p }); li.textContent = t.pitfalls[p]; return li; }));

    // Quiz.
    const q = state.quiz;
    quizTitle.textContent = t.quiz.title; quizStart.textContent = t.quiz.start;
    quizScore.textContent = `${t.quiz.score}: ${state.score.right} / ${state.score.total}`;
    quizAnswers.hidden = !quizOpen;
    for (const [d, b] of answerButtons) b.textContent = t.diagnoses[d];
    quizStatus.hidden = !q;
    quizStatus.setAttribute('data-state', !q ? 'open' : !q.answer ? 'open' : q.right ? 'single' : 'conflict');
    quizStatus.textContent = !q ? '' : !q.answer ? t.quiz.ask : q.right ? `${t.quiz.right} ${t.cases[q.caseId]}` : `${t.quiz.wrong} ${t.cases[q.caseId]}`;
    links(source, t.source, SAVA_LINKS);
  }

  render();
  return {
    element: root, render,
    getState: () => ({ ...state, calipers: [...state.calipers] }),
    set(patch) { Object.assign(state, patch); render(); },
    startQuiz(caseId) { state.quiz = { caseId, answer: null }; state.caseId = caseId; state.faster = 20; state.calipers = new Set(CALIPERS); render(); },
    answer
  };
}
