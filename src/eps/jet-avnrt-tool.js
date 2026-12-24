import { JET_CASES, JET_CASE_IDS, PAC_RANGE, PAC_ZONES, overdrive, overdriveReading, overdriveTimeline, pacEffect, pacReading, pacTimeline } from './jet-avnrt-model.js';
import { JET_TEXT, JET_LINKS } from './jet-avnrt-text.js';
import { renderMiniEgm, domKit } from './ep-mini-egm.js';

/*
 * JT vs AVNRT workbench: three unnamed cases, two atrial maneuvers
 * (overdrive pacing and one PAC). The true diagnosis stays hidden until the
 * user asks, so the maneuver is read first. Logic: jet-avnrt-model.js.
 */
export function createJetAvnrtTool(doc, getLang = () => 'tr') {
  const { el, svg, button, list, links } = domKit(doc);
  const T = () => JET_TEXT[getLang() === 'en' ? 'en' : 'tr'];
  const state = { caseId: 'avnrt', maneuver: 'overdrive', fasterBy: 20, p: -130, revealed: false };
  const root = el('section', 'ep-bench', { 'data-jet': '' });
  const title = el('h4'), intro = el('p', 'amap-note');
  const how = el('details', 'ep-bench-how'), howSummary = el('summary'), howList = el('ul');
  how.append(howSummary, howList);
  const caseRow = el('div', 'amap-toggles');
  const caseButtons = new Map(JET_CASE_IDS.map((id) => {
    const b = button('amap-toggle', { 'data-jet-case': id }, () => { state.caseId = id; state.revealed = false; render(); });
    caseRow.append(b); return [id, b];
  }));
  const manRow = el('div', 'amap-toggles');
  const manButtons = new Map(['overdrive', 'pac'].map((id) => {
    const b = button('amap-toggle', { 'data-jet-maneuver': id }, () => { state.maneuver = id; render(); });
    manRow.append(b); return [id, b];
  }));
  const slider = el('label', 'amap-field ep-bench-slider');
  const sName = el('span'), sOut = el('output', '', { 'data-jet-out': '' });
  const sIn = el('input', '', { type: 'range', 'data-jet-range': '' });
  sIn.addEventListener('input', () => {
    if (state.maneuver === 'overdrive') state.fasterBy = Number(sIn.value); else state.p = Number(sIn.value);
    render();
  });
  slider.append(sName, sIn, sOut);
  const zone = el('p', 'ep-bench-window', { 'data-jet-zone': '' });
  const recording = svg('mini-egm', { 'data-jet-egm': '' });
  const caption = el('p', 'amap-note');
  const layout = el('div', 'ep-bench-layout');
  const readout = el('dl', 'amap-readout', { 'data-jet-readout': '' });
  const side = el('div', 'ep-bench-side');
  const reading = el('p', 'svt-verdict', { role: 'status', 'data-jet-reading': '' });
  const verdict = el('p', 'amap-note', { 'data-jet-verdict': '' });
  const revealBtn = button('amap-toggle', { 'data-jet-reveal': '' }, () => { state.revealed = true; render(); });
  const truth = el('p', 'amap-note', { 'data-jet-truth': '' });
  side.append(reading, verdict, revealBtn, truth);
  layout.append(readout, side);
  const pitTitle = el('h5'), pitList = el('ul', 'ep-bench-pitfalls', { 'data-jet-pitfalls': '' });
  const source = el('p', 'amap-source');
  root.append(title, intro, how, caseRow, manRow, slider, zone, recording, caption, layout, pitTitle, pitList, source);

  const rows = (pairs) => readout.replaceChildren(...pairs.flatMap(([a, b]) => {
    const dt = el('dt'); dt.textContent = a; const dd = el('dd'); dd.textContent = b; return [dt, dd];
  }));
  const channels = (t) => ['surf', 'hra', 'his'].map((id) => ({ id, label: t.channels[id] }));

  function renderOverdrive(t, c) {
    sIn.setAttribute('min', '0'); sIn.setAttribute('max', '60'); sIn.setAttribute('step', '5');
    sIn.value = String(state.fasterBy);
    const r = overdrive(state.caseId, state.fasterBy);
    sName.textContent = t.pclLabel; sOut.textContent = t.pclOut(r.pcl, state.fasterBy, c.tcl);
    zone.textContent = r.valid ? t.how.overdrive[0] : t.readings[r.reason];
    zone.setAttribute('data-status', r.valid ? 'ok' : 'tooFast');
    const tl = overdriveTimeline(state.caseId, state.fasterBy);
    renderMiniEgm(doc, recording, {
      title: t.recording, timeLabel: t.time, span: tl.span, channels: channels(t), events: tl.events,
      markers: [{ t: 0, label: 'stop' }],
      calipers: r.valid ? [{ id: 'vaP', ch: 'his', from: tl.marks.lastV, to: tl.marks.aFirst, label: `VA ${r.vaP}`, active: true }] : []
    });
    rows([[t.readout.response, r.valid ? t.responses[r.response] : '-'], [t.readout.vaT, `${r.vaT} ms`],
      [t.readout.vaP, r.valid ? `${r.vaP} ms` : '-'], [t.readout.diff, r.valid ? `${r.diff} ms` : '-']]);
    return overdriveReading(r);
  }

  function renderPac(t) {
    sIn.setAttribute('min', String(PAC_RANGE[0])); sIn.setAttribute('max', String(PAC_RANGE[1])); sIn.setAttribute('step', '5');
    sIn.value = String(state.p);
    const e = pacEffect(state.caseId, state.p);
    sName.textContent = t.pLabel; sOut.textContent = t.pOut(state.p);
    zone.textContent = t.zones[e.zone];
    zone.setAttribute('data-status', e.zone === 'middle' ? 'tooSlow' : 'ok');
    const tl = pacTimeline(state.caseId, state.p);
    renderMiniEgm(doc, recording, {
      title: t.recording, timeLabel: t.time, span: tl.span, channels: channels(t), events: tl.events,
      bands: [{ from: PAC_ZONES.hisRefractory, to: PAC_RANGE[1], label: t.zones.hisRefractory, tone: 'ok' }],
      markers: [{ t: 0, label: 'H' }]
    });
    rows([[t.readout.zone, t.zones[e.zone]], [t.readout.next, e.outcome === 'terminate' ? '-' : t.nextH(e.shift)], [t.readout.outcome, t.outcomes[e.outcome]]]);
    return pacReading(e);
  }

  function render() {
    const t = T();
    const c = JET_CASES[state.caseId];
    title.textContent = t.title; intro.textContent = t.intro; howSummary.textContent = t.howTitle;
    list(howList, t.how[state.maneuver]);
    for (const [id, b] of caseButtons) { b.textContent = t.cases[id]; b.setAttribute('aria-pressed', String(id === state.caseId)); }
    for (const [id, b] of manButtons) { b.textContent = t.maneuvers[id]; b.setAttribute('aria-pressed', String(id === state.maneuver)); }
    const rd = state.maneuver === 'overdrive' ? renderOverdrive(t, c) : renderPac(t);
    recording.setAttribute('data-case', state.caseId);
    caption.textContent = t.recording;
    reading.textContent = t.readings[rd.key];
    reading.setAttribute('data-reading', rd.key);
    reading.setAttribute('data-state', rd.verdict === 'none' ? 'open' : 'single');
    verdict.textContent = t.verdicts[rd.verdict];
    verdict.setAttribute('data-verdict', rd.verdict);
    revealBtn.textContent = t.reveal; revealBtn.hidden = state.revealed;
    truth.hidden = !state.revealed;
    const match = rd.verdict === 'none' ? 'open' : rd.verdict === c.truth ? 'yes' : 'no';
    truth.textContent = `${t.truths[c.truth]}. ${t.truthFor[state.caseId]} ${t.match[match]}`;
    truth.setAttribute('data-match', match);
    const pits = state.maneuver === 'overdrive' ? ['capture', 'lastCaptured'] : ['sensitivity'];
    if (state.revealed && state.caseId === 'avnrtDouble') pits.push('double');
    if (state.revealed && c.truth === 'jt') pits.push('iso');
    pitTitle.textContent = t.pitfallsTitle;
    pitList.replaceChildren(...pits.map((p) => { const li = el('li', '', { 'data-jet-pitfall': p }); li.textContent = t.pitfalls[p]; return li; }));
    links(source, t.source, JET_LINKS);
  }
  render();
  return { element: root, render, getState: () => ({ ...state }), set(patch) { Object.assign(state, patch); render(); } };
}
