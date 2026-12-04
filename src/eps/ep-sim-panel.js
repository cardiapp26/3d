import { SIM_SITES, SIM_PARAHIS_OUTPUTS, SIM_VOD_VARIANTS, VOD_VARIANT_CASES, HIS_PVC_RANGE, PVC_SCAN, PVC_SCAN_SITES, PAC_RANGE, PAC_SITES, ANTIDROMIC_VARIANTS, defaultChoices, simulate, simMeasures, simManeuvers, simSupports, simTcl } from './ep-maneuver-sim.js';
import { EP_SIM_TEXT } from './ep-case-text.js';

/*
 * Controls of the interactive maneuver (ep-maneuver-sim.js): maneuver,
 * pacing site, stimulus timing, PVC coupling or pacing cycle length, output, and for AVNRT
 * overdrive the lower common pathway variant (Handbook 6.4D); on the antidromic case the PAC
 * site, timing against the septal A and antegrade limb (Handbook 6.8D); "Deliver"
 * builds the recording and hands it to the signal panel; the feedback lists
 * capture, refractoriness and entrainment, then the result and its reason.
 * "Try again" returns to the case's default choices.
 */


/**
 * @param {Document} doc
 * @param {{ getLang: () => string, onRecording: (recording: object|null) => void, scope?: string }} deps
 *   scope: attribute prefix of the root, controls and actions ('ep-sim' in the
 *   Maneuvers tab; another value keeps a second instance's selectors apart)
 */
export function createSimPanel(doc, { getLang, onRecording, scope = 'ep-sim' }) {
  const el = (tag, cls, attrs = {}) => {
    const node = doc.createElement(tag);
    if (cls) node.className = cls;
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    return node;
  };
  let caseId = 'avnrt-typical';
  let choices = defaultChoices(caseId);
  let last = null;
  let active = true;   // false while another recording (clip, pacing laboratory) is on the strip

  const root = el('section', 'ep-sim', { [`data-${scope}`]: '' });
  const heading = el('h4', 'ep-sim-title');
  const field = (key, tag = 'select') => {
    const label = el('label', 'ep-sim-field');
    const name = el('span');
    const input = el(tag, '', { [`data-${scope}-control`]: key });
    label.append(name, input);
    return { label, name, input };
  };
  const maneuver = field('maneuver'), site = field('site'), output = field('output'), variant = field('variant');
  const timing = field('timing', 'input'), pcl = field('pcl', 'input'), coupling = field('coupling', 'input');
  timing.input.type = 'range';
  pcl.input.type = 'range';
  coupling.input.type = 'range';
  const timingValue = el('output'), pclValue = el('output'), couplingValue = el('output');
  timing.label.append(timingValue);
  pcl.label.append(pclValue);
  coupling.label.append(couplingValue);
  const deliver = el('button', 'ep-sim-deliver', { type: 'button', [`data-${scope}-action`]: 'deliver' });
  const retry = el('button', 'ep-sim-retry', { type: 'button', [`data-${scope}-action`]: 'retry' });
  const actions = el('div', 'ep-sim-actions');
  actions.append(deliver, retry);
  const feedback = el('ul', 'ep-sim-feedback', { 'aria-live': 'polite' });
  const result = el('p', 'ep-sim-result');
  const reason = el('p', 'ep-sim-reason');
  root.append(heading, maneuver.label, site.label, timing.label, pcl.label, coupling.label, output.label, variant.label, actions, feedback, result, reason);

  maneuver.input.addEventListener('change', () => { choices = { ...defaultChoices(caseId, maneuver.input.value) }; last = null; render(); onRecording(null); });
  site.input.addEventListener('change', () => { choices.site = site.input.value; render(); });
  output.input.addEventListener('change', () => { choices.output = output.input.value; render(); });
  variant.input.addEventListener('change', () => { choices.variant = variant.input.value; render(); });
  timing.input.addEventListener('input', () => { choices.timing = Number(timing.input.value); render(); });
  pcl.input.addEventListener('input', () => { choices.pcl = Number(pcl.input.value); render(); });
  coupling.input.addEventListener('input', () => { choices.coupling = Number(coupling.input.value); render(); });
  deliver.addEventListener('click', () => { last = simulate({ ...choices }); render(); onRecording(last); });
  retry.addEventListener('click', () => { choices = defaultChoices(caseId, choices.maneuver); last = null; render(); onRecording(null); });

  const options = (select, items) => {
    const key = items.map(([v, l]) => `${v}:${l}`).join('|');
    if (select.dataset?.key === key) return;
    select.replaceChildren(...items.map(([value, label]) => { const o = doc.createElement('option'); o.value = value; o.textContent = label; return o; }));
    if (select.dataset) select.dataset.key = key;
  };

  function render() {
    const lang = getLang() === 'en' ? 'en' : 'tr';
    const t = EP_SIM_TEXT[lang];
    const tcl = simTcl(caseId), pac = choices.maneuver === 'pac-antidromic';
    heading.textContent = `${t.heading} (${t.tcl} ${tcl} ms)`;
    maneuver.name.textContent = t.maneuver;
    options(maneuver.input, simManeuvers(caseId).map((m) => [m, t.maneuvers[m]]));
    maneuver.input.value = choices.maneuver;
    site.name.textContent = t.site;
    options(site.input, (pac ? PAC_SITES : choices.maneuver === 'pvc-scan' ? PVC_SCAN_SITES : SIM_SITES).map((s) => [s, t.sites[s]]));
    site.input.value = choices.site;
    output.name.textContent = t.output;
    options(output.input, SIM_PARAHIS_OUTPUTS.map((o) => [o, t.outputs[o]]));
    output.input.value = choices.output;
    variant.name.textContent = pac ? t.pacVariant : t.variant;
    options(variant.input, pac ? ANTIDROMIC_VARIANTS.map((v) => [v, t.pacVariants[v]]) : SIM_VOD_VARIANTS.map((v) => [v, t.variants[v]]));
    variant.input.value = choices.variant;
    const range = pac ? PAC_RANGE : HIS_PVC_RANGE, sign = choices.timing >= 0 ? '+' : '';
    timing.name.textContent = pac ? t.pacTiming : t.timing;
    Object.assign(timing.input, { min: range.min, max: range.max, step: range.step });
    timing.input.value = String(choices.timing);
    timingValue.textContent = pac ? `His A${sign}${choices.timing} ms` : `H${sign}${choices.timing} ms`;
    pcl.name.textContent = t.pcl;
    Object.assign(pcl.input, { min: tcl - 120, max: tcl + 40, step: 10 });
    pcl.input.value = String(choices.pcl);
    pclValue.textContent = `${choices.pcl} ms`;
    coupling.name.textContent = t.coupling;
    Object.assign(coupling.input, { min: tcl - PVC_SCAN.maxPrem, max: tcl - PVC_SCAN.minPrem, step: PVC_SCAN.step });
    coupling.input.value = String(choices.coupling);
    couplingValue.textContent = `${choices.coupling} ms, TCL - V-S = ${tcl - choices.coupling} ms`;
    coupling.label.hidden = choices.maneuver !== 'pvc-scan';
    site.label.hidden = !['v-overdrive', 'pvc-scan', 'pac-antidromic'].includes(choices.maneuver);
    pcl.label.hidden = choices.maneuver !== 'v-overdrive';
    timing.label.hidden = !['his-pvc', 'pac-antidromic'].includes(choices.maneuver);
    output.label.hidden = choices.maneuver !== 'para-his';
    variant.label.hidden = !pac && (choices.maneuver !== 'v-overdrive' || !VOD_VARIANT_CASES.includes(caseId));
    deliver.textContent = t.deliver;
    retry.textContent = t.retry;
    feedback.replaceChildren();
    result.textContent = '';
    reason.textContent = '';
    result.hidden = reason.hidden = feedback.hidden = !last || !active;
    if (!last || !active) return;
    for (const [key, value] of Object.entries(last.feedback)) {
      const li = el('li');
      li.textContent = `${t.feedback[key]}: ${value ? t.feedback.yes : t.feedback.no}`;
      li.dataset.state = String(value);
      feedback.append(li);
    }
    const m = simMeasures(last);
    const extra = [];
    if (m.PPI != null && m.TCL != null) extra.push(`PPI-TCL ${m.PPI - m.TCL} ms`);
    if (m.SA != null && m.VA != null) extra.push(`SA-VA ${m.SA - m.VA} ms`);
    if (m.PCL != null && m['A-A'] != null) extra.push(`PCL ${m.PCL} ms · A-A ${m['A-A']} ms`);
    if (m['V-S'] != null && m.TCL != null) extra.push(`${t.prematurity} ${m.TCL - m['V-S']} ms`);
    if (m['A-A (His)'] != null && m['V-V'] != null) extra.push(`${t.vAdvance} ${m.TCL - m['V-V']} ms · ${t.septalAdvance} ${m.TCL - m['A-A (His)']} ms`);
    if (last.pei != null) extra.push(`PEI${last.choices.site === 'lv' ? ' (LV)' : ''} ${last.pei} ms`);
    result.textContent = `${t.results[last.result]}${extra.length ? ` · ${extra.join(' · ')}` : ''}`;
    result.dataset.result = last.result;
    reason.textContent = t.reasons[last.reason] || '';
  }

  render();
  return {
    element: root,
    /** Case of the signal panel; resets the choices when it changes. */
    setCase(id) {
      if (!simSupports(id)) { root.hidden = true; return; }
      root.hidden = false;
      if (id !== caseId) { caseId = id; choices = defaultChoices(id, choices.maneuver); last = null; }
      render();
    },
    render,
    /** Show the feedback only while this panel's recording is on the strip. */
    setActive(flag) { if (Boolean(flag) !== active) { active = Boolean(flag); render(); } },
    getChoices: () => ({ ...choices }),
    getLast: () => last,
    supports: simSupports
  };
}

