import { EP_CASES, EP_CHANNELS, epRecording } from './ep-cases.js';
import { drawEgm, selectableChannels, timeAtX, channelAtY, eventsNear } from './ep-egm.js';
import { CALIPER_SNAP_MS, noCaliper, snapTime, placeCaliper, moveCaliper, caliperText } from './ep-user-caliper.js';
import { buildLadder, inferLadderEvents, drawLadder, LADDER_STYLE } from './ep-ladder.js';
import { stripLinks } from './ep-strip-links.js';
import { createImpulseView } from './ep-impulse-view.js';
import { createNodalSchematic, nodalPresetFor } from './ep-nodal-schematic.js';
import { EP_CLIP_TEXT } from './ep-case-text.js';
import { AVRT_LOCALIZATIONS, AVRT_LOCALIZATION_SOURCE, avrtLocalizationRecording, V_EXTRA_LOCALIZATIONS, vExtraRecording, vExtraMeasurements } from './svt-avrt-localizations.js';
import { STANDARD_EPS_EXAMPLES, STANDARD_EPS_TEXT, standardEpsRecording, standardEpsMeasurements } from './eps-standard-recordings.js';
import { ECTOR_EXAMPLE, ECTOR_SOURCE, ECTOR_TEXT, ectorRecording } from './avnrt-ector-recording.js';
import { AP_ABLATION_SOURCE, AP_ABLATION_TEXT, apAblationRecording } from './ap-ablation-recordings.js';
import { AT_EXAMPLES, AT_SOURCE, AT_RECORDING_TEXT, atRecording } from './at-markowitz-recordings.js';
import { CONCEALED_EXAMPLE, CONCEALED_SOURCE, CONCEALED_TEXT, concealedRecording } from './ap-concealed-recording.js';
import { WCT_EXAMPLES, WCT_TEXT, wctRecording, wctMeasurements } from './wct-entrain-recordings.js';
import { ATYPICAL_PHENOMENA_EXAMPLES, ATYPICAL_PHENOMENA_SOURCE, ATYPICAL_PHENOMENA_TEXT, atypicalPhenomenaRecording, atypicalPhenomenaMeasurements } from './atypical-ap-phenomena.js';
import { createReadingStepper } from './ep-task-panel.js';
import { READING_TEXT } from './ep-task-text.js';
import { makeCollapsibleList } from '../collapsible-list.js';

export const svtExampleRecording = (id) => epRecording(id) || avrtLocalizationRecording(id) || vExtraRecording(id) || standardEpsRecording(id) || ectorRecording(id) || apAblationRecording(id) || atRecording(id) || concealedRecording(id) || wctRecording(id) || atypicalPhenomenaRecording(id);

// The standard EPS strips (intervals, sinus node, AV block, gap) have their own tab (std-eps-panel.js, #/stdeps).
// A group's links lead to lesson clips of another tab (the maneuvers of the mechanism: Maneuvers tab) instead of
// repeating them here; each link names its tab and opens the clip there.
const freezeGroups = (groups) => Object.freeze(groups.map((g) => Object.freeze({
  ...g, items: Object.freeze(g.items.map(Object.freeze)), links: Object.freeze((g.links || []).map(Object.freeze))
})));

/** Groups of the Temel EPS tab: basic intervals, sinus node, AV block level and the gap phenomenon. */
export const STD_EPS_EXAMPLE_GROUPS = freezeGroups([
  { tr: 'Temel EPS ve İleti Blokları', en: 'Standard EPS and Conduction Blocks', items: STANDARD_EPS_EXAMPLES }
]);
export const STD_EPS_EXAMPLES = Object.freeze(STD_EPS_EXAMPLE_GROUPS.flatMap((g) => g.items));

// Examples grouped by mechanism for the side list (AVNRT, AVRT, pathway site, pathway ablation, AT, atypical pathways);
// SVT_EXAMPLES is the same order, flat. The maneuvers of each mechanism are links to the Maneuvers section of
// the menu (ep-panel.js, #/maneuver), the one place that teaches the maneuvers case by case.
export const SVT_EXAMPLE_GROUPS = freezeGroups([
  { tr: 'AVNRT', en: 'AVNRT', items: [
    ['avnrt-ah-jump', 'AH jump', 'AH jump'],
    ['avnrt-jump-echo', 'AH jump + eko', 'AH jump + echo'],
    ['avnrt-typ-svt', 'Tipik AVNRT', 'Typical AVNRT'],
    ECTOR_EXAMPLE,
    ['avnrt-atyp-svt', 'Atipik AVNRT', 'Atypical AVNRT']
  ], links: [
    ['avnrt-typ-hispvc', 'His-refrakter PVC', 'His-refractory PVC'],
    ['avnrt-typ-vop', 'Ventriküler overdrive ve PPI', 'Ventricular overdrive and PPI']
  ] },
  { tr: 'AVRT', en: 'AVRT', items: [
    CONCEALED_EXAMPLE,
    ['ap-ll-svt', 'Ortodromik AVRT: concealed sol lateral yol', 'Orthodromic AVRT: concealed left lateral pathway'],
    ['ap-ips-svt', 'Ortodromik AVRT: concealed inferior paraseptal yol', 'Orthodromic AVRT: concealed inferior paraseptal pathway'],
    ['ph-svt', 'Ortodromik AVRT: concealed para-Hisian yol', 'Orthodromic AVRT: concealed para-Hisian pathway'],
    ...AVRT_LOCALIZATIONS.map((s) => [s.id, `Ortodromik AVRT: ${s.names[0]} yol`, `Orthodromic AVRT: ${s.names[1]} pathway`]),
    ['pjrt-svt', 'PJRT: concealed yavaş retrograd yol', 'PJRT: concealed slow retrograde pathway'],
    ['ap-lm-antidromic', 'Antidromik AVRT: sol lateral manifest yol', 'Antidromic AVRT: manifest left lateral pathway']
  ], links: [
    ['ap-ll-hispvc', 'His-refrakter PVC', 'His-refractory PVC'],
    ['ap-ips-cppi', 'Düzeltilmiş PPI (septal yol)', 'Corrected PPI (septal pathway)'],
    ['ph-parahis-extranodal', 'Para-Hisian pacing', 'Para-Hisian pacing']
  ] },
  // Handbook 5.3: retrograde S1/S2 patterns outside tachycardia, one strip per pathway location and a node-only comparison.
  { tr: 'Retrograd V ekstrastimulus: yol yeri', en: 'Retrograde V extrastimulus: pathway location', items: V_EXTRA_LOCALIZATIONS.map((s) => [s.id, s.names[0], s.names[1]]) },
  // Ablation of the pathway follows its diagnosis (AVRT) and its localization (retrograde S1/S2). Its strips
  // (local A/V, pathway potential, retrograde mapping) are in the Treatment tab's AP ablation panel: one link.
  { tr: 'Aksesuar yol ablasyonu', en: 'Accessory pathway ablation', items: [], links: [
    ['ap-lm-uni-site1', 'AP ablasyonu: aday noktalar ve elektriksel lokalizasyon', 'AP ablation: candidate sites and electrical localization']
  ] },
  { tr: 'Atriyal taşikardi ve flutter', en: 'Atrial tachycardia and flutter', items: [
    ['at-svt', 'Atriyal taşikardi', 'Atrial tachycardia'],
    ...AT_EXAMPLES,
    ['flutter-svt', 'Atriyal flutter', 'Atrial flutter']
  ], links: [
    ['at-vop', 'Ventriküler overdrive', 'Ventricular overdrive'],
    ['at-rf-accel-term', 'Sol AT: aktivasyon haritası ve RF', 'Left AT: activation map and RF'],
    ['flutter-entrain-cti', 'CTI\'den entrainment', 'Entrainment from the CTI']
  ] },
  { tr: 'Atipik Yollar ve Sıradışı Olgular', en: 'Atypical Pathways and Unusual Phenomena', items: [...ATYPICAL_PHENOMENA_EXAMPLES] }
]);
export const SVT_EXAMPLES = Object.freeze(SVT_EXAMPLE_GROUPS.flatMap((g) => g.items));

/**
 * Worked recordings of the wide QRS algorithm tab (wct-dx-panel.js, Figure 9c): VT versus aberrant SVT, scar VT,
 * the aberrant atrial tachycardia (Figure 9b) and the pre-excited tachycardias with the pathway as a bystander or
 * in the circuit (6.8B, 6.8E). The fascicular VT entrainment is a Maneuvers clip, linked.
 */
export const WCT_EXAMPLE_GROUPS = freezeGroups([
  { tr: 'Geniş QRS ve Skar VT', en: 'Wide QRS and Scar VT', items: [
    ...WCT_EXAMPLES,
    ['wct-rspv-at', 'Aberan geniş QRS: sol atriyal taşikardi (sağ üst PV)', 'Aberrant wide QRS: left atrial tachycardia (right upper PV)'],
    ['ap-lm-byst-avnrt', 'Preeksite AVNRT: seyirci sol lateral yol', 'Pre-excited AVNRT: bystander left lateral pathway'],
    ['ap-p2p', 'Yoldan yola taşikardi: iki yol', 'Pathway-to-pathway tachycardia: two pathways']
  ], links: [
    ['fvt-entrain', 'Fasiküler VT: RV\'den entrainment', 'Fascicular VT: entrainment from the RV']
  ] }
]);
export const WCT_EXAMPLE_NOTE = Object.freeze({
  tr: 'Sentetik öğretim kayıtları. Aşağıdaki geniş QRS bulguları taşikardiye uygulanır. Örnek seçimi bulguları değiştirmez. Ladder yolları örneğin bilinen mekanizmasını gösterir.',
  en: 'Synthetic teaching recordings. Wide QRS findings below apply to tachycardia. Example selection does not set findings. Ladder routes illustrate the known example mechanism.'
});

/** Tab names of the lesson sections, for the group links. */
const LINK_TAB = Object.freeze({
  maneuver: { tr: 'Manevralar', en: 'Maneuvers' },
  treatment: { tr: 'Tedavi', en: 'Treatment' },
  diagnosis: { tr: 'Tanı', en: 'Diagnosis' }
});

const SVT_NOTE = {
  tr: 'Sentetik öğretim kayıtları. Aşağıdaki SVT bulguları taşikardiye uygulanır. Örnek seçimi bulguları değiştirmez. Ladder yolları örneğin bilinen mekanizmasını gösterir.',
  en: 'Synthetic teaching recordings. SVT findings below apply to tachycardia. Example selection does not set findings. Ladder routes illustrate the known example mechanism.'
};

/**
 * Worked recordings with a grouped side list.
 * @param {Document} doc
 * @param {() => string} getLang
 * @param {{ groups?: ReadonlyArray<{tr: string, en: string, items: ReadonlyArray<string[]>}>, prefix?: string, note?: {tr: string, en: string} }} [options]
 *   groups: side list (SVT groups by default); prefix: data attribute prefix (data-<prefix>-strip ...), distinct per instance on a page;
 *   onOpenClip: opens a lesson clip in its own tab (the group links); without it the links stay hidden.
 */
export function createSvtRecordings(doc, getLang, { groups = SVT_EXAMPLE_GROUPS, prefix = 'svt', note: noteText = SVT_NOTE, onOpenClip = null } = {}) {
  const examples = groups.flatMap((g) => g.items);
  const el = (tag, cls, attr) => {
    const n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (attr) n.setAttribute(attr.replace(/^data-svt-/, `data-${prefix}-`), '');
    return n;
  };
  const root = el('section', 'basics-card svt-recordings', 'data-svt-recordings');
  const title = el('h4');
  const label = el('label', 'amap-field');
  const labelText = el('span');
  const select = el('select', '', 'data-svt-example');
  const options = examples.map(([id]) => {
    const o = el('option'); o.value = id; select.append(o); return o;
  });
  const controls = el('div', 'amap-toggles');
  const flags = { waves: true, links: true, ladder: true, impulse: true };
  let id = examples[0][0], active = false, lastAxis = null, caliperOn = false, caliper = noCaliper(), cursorMs = null;
  const buttons = Object.keys(flags).map((key) => {
    const b = el('button', 'amap-toggle');
    b.type = 'button'; b.setAttribute(`data-${prefix}-display`, key);
    b.addEventListener('click', () => { flags[key] = !flags[key]; render(); });
    controls.append(b); return b;
  });
  const caliperBtn = el('button', 'amap-toggle', 'data-svt-caliper');
  caliperBtn.type = 'button';
  caliperBtn.addEventListener('click', () => {
    caliperOn = !caliperOn;
    caliper = noCaliper();
    render();
  });
  controls.append(caliperBtn);
  // Reading order (Handbook 9.1): the interpretation stays hidden until the seven steps are answered, and
  // the transitions are marked on the strip once the last step is.
  let readingOn = false;
  const readingBtn = el('button', 'amap-toggle', 'data-svt-reading');
  readingBtn.type = 'button';
  const reading = createReadingStepper(doc, { getLang, onChange: () => render() });
  readingBtn.addEventListener('click', () => {
    readingOn = !readingOn;
    if (readingOn) reading.setRecording(data().recording);
    render();
  });
  controls.append(readingBtn);
  // While the reading is open the interpretation, its source, the impulse steps and the strip title would give the answer away.
  const answerHidden = () => readingOn && !reading.isDone();
  // The heart that follows the impulse shares the strip cursor: its playback moves the cursor, a click on the strip moves the heart.
  const impulse = createImpulseView(doc, { getLang, onTime: (ms) => { if (caliperOn) return; cursorMs = ms; draw(); showInspect(); } });
  const nodalSchematic = createNodalSchematic(doc);
  let impulseFor = null;
  const scroll = el('div', 'svt-recording-scroll');
  const strip = el('canvas', 'svt-recording-strip', 'data-svt-strip');
  const ladderCanvas = el('canvas', 'egm-ladder', 'data-svt-ladder');
  strip.setAttribute('role', 'img'); ladderCanvas.setAttribute('role', 'img');
  const inspect = el('p', 'ep-inspect', 'data-svt-inspect');
  const readout = el('p', 'amap-verdict', 'data-svt-measures');
  const note = el('p', 'amap-note');
  const interpretation = el('p', 'amap-note', 'data-svt-interpretation');
  const legend = el('p', 'amap-note', 'data-svt-signal-legend');
  const stages = el('ol', 'basics-lines', 'data-svt-induction-stages');
  const source = el('a', 'amap-source', 'data-svt-localization-source');
  source.setAttribute('href', AVRT_LOCALIZATION_SOURCE);
  source.setAttribute('target', '_blank');
  source.setAttribute('rel', 'noopener noreferrer');
  // Side list of examples (desktop); the select stays as the compact picker on phones.
  const list = el('nav', 'svt-example-list', 'data-svt-example-list');
  const items = new Map();
  // Foldable like the section menu; folded, its toggle names the open example.
  const { body: listBody } = makeCollapsibleList(doc, list, {
    key: `${prefix}-examples`, label: { tr: 'Örnekler', en: 'Examples' }, getLang,
    current: () => items.get(id)?.textContent || ''
  });
  const groupHeads = [];
  const links = [];
  for (const group of groups) {
    const head = el('p', 'svt-example-group'); groupHeads.push([head, group]); listBody.append(head);
    for (const [exampleId] of group.items) {
      const b = el('button', 'svt-example-item');
      b.type = 'button'; b.setAttribute(`data-${prefix}-example-item`, exampleId);
      b.addEventListener('click', () => choose(exampleId));
      items.set(exampleId, b); listBody.append(b);
    }
    for (const link of group.links) {
      const b = el('button', 'svt-example-item svt-example-link');
      b.type = 'button'; b.setAttribute(`data-${prefix}-example-link`, link[0]);
      b.hidden = typeof onOpenClip !== 'function' || !epRecording(link[0]);
      b.addEventListener('click', () => onOpenClip?.(link[0]));
      links.push([b, link]); listBody.append(b);
    }
  }
  const main = el('div', 'svt-recording-main');
  const layout = el('div', 'svt-recording-layout');
  label.append(labelText, select); scroll.append(strip, ladderCanvas);
  main.append(label, controls, reading.element, impulse.element, nodalSchematic.element, scroll, inspect, readout, interpretation, stages, legend, source, note);
  layout.append(list, main);
  root.append(title, layout);
  select.value = id;
  function choose(next) {
    if (!examples.some((example) => example[0] === next)) return;
    id = next; select.value = next; caliper = noCaliper(); cursorMs = null;
    if (readingOn) reading.setRecording(data().recording);
    render();
  }
  select.addEventListener('change', () => choose(select.value));
  const cache = new Map();
  function data() {
    if (!cache.has(id)) {
      const recording = svtExampleRecording(id);
      const known = EP_CASES.find((c) => c.id === recording.caseId);
      const mechanism = recording.mechanism || known?.mechanism;
      const ladder = buildLadder(inferLadderEvents(recording.events, { mechanism }), { until: recording.windowMs });
      const available = selectableChannels(recording);
      const channels = recording.preserveChannelOrder
        ? [...recording.channels, ...available.filter((ch) => !recording.channels.includes(ch))] : available;
      cache.set(id, { recording, ladder, links: stripLinks(recording.events, ladder), channels, mechanism, pathwayZone: known?.pathwayZone || null });
    }
    return cache.get(id);
  }
  const stripTime = (event) => {
    const rect = strip.getBoundingClientRect?.();
    if (!rect || !lastAxis) return null;
    return timeAtX(event.clientX - rect.left, lastAxis);
  };
  const snapped = (t, event) => {
    const rect = strip.getBoundingClientRect();
    const ch = channelAtY(event.clientY - rect.top, lastAxis);
    const { recording, channels } = data();
    const radius = Math.max(CALIPER_SNAP_MS, (6 * (lastAxis.to - lastAxis.from)) / lastAxis.plotW);
    return snapTime(recording, t, ch ? [ch] : channels, radius);
  };
  let dragEnd = null, dragged = false;
  strip.addEventListener('pointerdown', (event) => {
    if (!caliperOn || !lastAxis) return;
    const rect = strip.getBoundingClientRect();
    const msPerPx = (lastAxis.to - lastAxis.from) / lastAxis.plotW;
    const t = timeAtX(event.clientX - rect.left, lastAxis);
    dragEnd = t == null ? null : ['a', 'b'].find((end) => caliper[end] != null && Math.abs(caliper[end] - t) <= 6 * msPerPx) || null;
    dragged = false;
    if (dragEnd) strip.setPointerCapture?.(event.pointerId);
  });
  strip.addEventListener('pointermove', (event) => {
    if (!dragEnd) return;
    const t = stripTime(event);
    if (t == null) return;
    dragged = true;
    caliper = moveCaliper(caliper, dragEnd, snapped(t, event));
    render();
  });
  strip.addEventListener('pointerup', () => { dragEnd = null; });
  strip.addEventListener('click', (event) => {
    if (dragged) { dragged = false; return; }
    const t = stripTime(event);
    if (caliperOn) {
      if (t != null) caliper = placeCaliper(caliper, snapped(t, event));
    } else {
      cursorMs = t == null ? null : Math.round(t);
      if (cursorMs != null) { impulse.pause(); impulse.setTime(cursorMs); }
    }
    render();
  });
  // The transitions of a completed reading as dashed strip markers (Handbook 9.1: watch the transitions).
  const withTransitions = (recording) => {
    const changes = readingOn ? reading.transitions() : [];
    if (!changes.length) return recording;
    const name = (c, lang) => `${READING_TEXT[lang].transition} ${c.beat}`;
    // A stimulus marker just before the beat takes the transition into its label instead of a second, overlapping tag.
    const near = (m) => changes.filter((c) => c.t - m.t >= 0 && c.t - m.t <= 80);
    const markers = recording.markers.map((m) => (near(m).length
      ? { ...m, label: Object.fromEntries(['tr', 'en'].map((lang) => [lang, [typeof m.label === 'string' ? m.label : m.label[lang], ...near(m).map((c) => name(c, lang))].join(' · ')])) }
      : m));
    const merged = new Set(recording.markers.flatMap(near));
    return { ...recording, markers: [...markers, ...changes.filter((c) => !merged.has(c)).map((c) => ({ t: c.t, label: { tr: name(c, 'tr'), en: name(c, 'en') } }))] };
  };
  function draw() {
    if (!active) return;
    const { ladder, links, channels } = data();
    const recording = withTransitions(data().recording);
    strip.style && (strip.style.height = `${Math.max(480, channels.length * 48 + 34)}px`);
    const axis = drawEgm(strip, recording, { lang: getLang(), channels, waves: flags.waves,
      cursorMs: caliperOn ? null : cursorMs, caliper: caliperOn ? caliper : null,
      title: answerHidden() ? READING_TEXT[getLang() === 'en' ? 'en' : 'tr'].heading : options[examples.findIndex((e) => e[0] === id)].textContent,
      links: flags.links ? links : null, linkStyles: LADDER_STYLE });
    lastAxis = axis || lastAxis;
    ladderCanvas.hidden = !flags.ladder;
    if (flags.ladder && axis) drawLadder(ladderCanvas, ladder, axis, { lang: getLang() });
  }
  function render() {
    const en = getLang() === 'en';
    title.textContent = en ? 'Worked recordings: signals and ladder' : 'Örnek kayıtlar: sinyaller ve ladder';
    labelText.textContent = en ? 'Example' : 'Örnek';
    options.forEach((o, i) => { o.textContent = examples[i][en ? 2 : 1]; });
    list.setAttribute('aria-label', en ? 'Examples' : 'Örnekler');
    for (const [head, group] of groupHeads) head.textContent = group[en ? 'en' : 'tr'];
    for (const [b, [clipId, tr, enName]] of links) {
      const tab = LINK_TAB[epRecording(clipId)?.section]?.[en ? 'en' : 'tr'] || '';
      b.textContent = `${tab}: ${en ? enName : tr} →`;
    }
    examples.forEach(([exampleId, tr, enName]) => {
      const b = items.get(exampleId);
      b.textContent = en ? enName : tr;
      b.setAttribute('aria-pressed', String(exampleId === id));
    });
    buttons.forEach((b, i) => {
      const key = Object.keys(flags)[i];
      b.textContent = (en ? ['Wave names', 'Ladder on channels', 'Ladder diagram', 'Follow the impulse'] : ['Dalga adları', 'Kanalda ladder', 'Ladder diyagram', 'Uyarıyı izle'])[i];
      b.setAttribute('aria-pressed', String(flags[key]));
    });
    caliperBtn.textContent = en ? 'Calipers' : 'Kaliper';
    caliperBtn.setAttribute('aria-pressed', String(caliperOn));
    readingBtn.textContent = READING_TEXT[en ? 'en' : 'tr'].toggle;
    readingBtn.setAttribute('aria-pressed', String(readingOn));
    reading.element.hidden = !readingOn;
    if (readingOn) reading.render();
    const hideAnswer = answerHidden();
    const { recording, ladder, channels, mechanism, pathwayZone } = data();
    showInspect();
    impulse.element.hidden = !flags.impulse || hideAnswer;
    if (!flags.impulse || hideAnswer) impulse.pause();
    if (impulseFor !== id) { impulseFor = id; impulse.show({ recording, ladder, mechanism, pathwayZone }); } else impulse.render();
    nodalSchematic.update(hideAnswer ? null : nodalPresetFor({ id, caseId: recording.caseId, mechanism }), en ? 'en' : 'tr');
    root.setAttribute('data-recording', id);
    strip.setAttribute('aria-label', `${options[examples.findIndex((e) => e[0] === id)].textContent}: ${channels.join(', ')}`);
    ladderCanvas.setAttribute('aria-label', en ? 'A, AV and V conduction ladder' : 'A, AV ve V iletim ladder diyagramı');
    const wct = WCT_TEXT[id];
    const atypical = ATYPICAL_PHENOMENA_TEXT[id];
    readout.textContent = `${en ? 'Channels' : 'Kanallar'}: ${channels.length} · ${Object.entries({ ...standardEpsMeasurements(recording), ...wctMeasurements(recording), ...atypicalPhenomenaMeasurements(recording), ...vExtraMeasurements(recording) }).map(([label, value]) => `${label} ${value ?? (en ? 'n/a' : 'yok')} ms`).join(' · ')}`;
    const text = EP_CLIP_TEXT[id]?.[en ? 'en' : 'tr'];
    const localization = AVRT_LOCALIZATIONS.find((s) => s.id === id);
    const vExtra = V_EXTRA_LOCALIZATIONS.find((s) => s.id === id);
    const standard = STANDARD_EPS_TEXT[id];
    const ap = AP_ABLATION_TEXT[id]?.[en ? 'en' : 'tr'];
    const at = AT_RECORDING_TEXT[id]?.[en ? 'en' : 'tr'];
    const ector = id === ECTOR_EXAMPLE[0] ? ECTOR_TEXT[en ? 'en' : 'tr'] : null;
    const concealed = id === CONCEALED_EXAMPLE[0] ? CONCEALED_TEXT[en ? 'en' : 'tr'] : null;
    legend.hidden = stages.hidden = !ector;
    legend.textContent = ector?.legend || '';
    stages.replaceChildren(...(ector?.stages || []).map((text) => { const li = el('li'); li.textContent = text; return li; }));
    interpretation.textContent = vExtra?.notes[en ? 1 : 0] || concealed || at || ap || ector?.description || standard?.[en ? 'en' : 'tr'] || wct?.[en ? 'en' : 'tr'] || atypical?.[en ? 'en' : 'tr'] || (localization
      ? `${localization.notes[en ? 1 : 0]} ${en ? 'Illustrative catheter positions and timings; exact localization requires mapping and maneuvers.' : 'Kateter konumları ve süreler örnek amaçlıdır; kesin lokalizasyon haritalama ve manevra gerektirir.'}`
      : text?.evidence || text?.text || text?.neutral || '');
    source.hidden = hideAnswer || (!localization && !standard && !ector && !ap && !at && !concealed && !wct && !atypical);
    interpretation.hidden = hideAnswer;
    if (hideAnswer) legend.hidden = stages.hidden = true;
    // A WCT strip drawn after the handbook has no link (source null) and names the book section instead.
    const href = concealed ? CONCEALED_SOURCE : at ? AT_SOURCE : ap ? AP_ABLATION_SOURCE : ector ? ECTOR_SOURCE : standard ? standard.source : wct ? wct.source : atypical ? ATYPICAL_PHENOMENA_SOURCE : AVRT_LOCALIZATION_SOURCE;
    if (href) source.setAttribute('href', href); else source.removeAttribute('href');
    source.textContent = concealed ? 'Brugada et al. 2019 ESC SVT guidelines, doi:10.1093/eurheartj/ehz467' : at ? 'Markowitz et al. 2019, doi:10.15420/aer.2019.17.2' : ap ? 'Prystowsky & Padanilam 2025, doi:10.1016/j.hrthm.2025.02.023' : ector ? 'Ector et al. 2020, Figure 3, p. 4 (doi:10.1093/ehjcr/ytaa129)' : standard ? (en ? 'Source: EPS measurement' : 'Kaynak: EPS ölçümü') : wct ? (wct.label?.[en ? 'en' : 'tr'] ?? 'Ho RT 2019 / Stevenson WG 1993, doi:10.1161/01.cir.88.4.1647') : atypical ? 'Sternick EB 2022 / Ho RT 2019, doi:10.15420/aer.2022.12' : (en ? 'Source: retrograde atrial activation and pathway localization' : 'Kaynak: retrograd atriyal aktivasyon ve yol lokalizasyonu');
    note.textContent = noteText[en ? 'en' : 'tr'];
    draw();
  }
  function showInspect() {
    const en = getLang() === 'en';
    const { recording, channels } = data();
    if (caliperOn) inspect.textContent = caliperText(caliper, en ? 'en' : 'tr');
    else if (cursorMs == null) inspect.textContent = en ? 'Click the strip to inspect a moment.' : 'Bir anı incelemek için şeride tıklayın.';
    else {
      const near = eventsNear(recording, cursorMs, channels);
      const chLabel = (ch) => EP_CHANNELS.find((c) => c.id === ch)?.label || ch;
      inspect.textContent = `t = ${cursorMs} ms${near.length ? `: ${near.slice(0, 6).map((e) => `${chLabel(e.ch)} ${e.type} ${Math.round(e.t)}`).join(' · ')}` : ''}`;
    }
  }
  const Resize = doc.defaultView?.ResizeObserver;
  if (Resize) new Resize(draw).observe(root);
  return { element: root, render, impulse, setActive(flag) { active = Boolean(flag); if (active) render(); else impulse.pause(); } };
}
