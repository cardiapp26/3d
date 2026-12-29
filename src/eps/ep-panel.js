import { createApSignals } from './ap-signals.js';
import { EP_SECTIONS, EP_CASES, EP_CHANNELS, CS_OSTIUM_COMPARISON, epRecording, epClips, measure } from './ep-cases.js';
import { EP_TEXT, EP_CASE_TEXT, EP_CLIP_TEXT, EP_MANEUVERS, EP_ZONE_TEXT, EP_CITATION_NOTE, EP_COMPARE } from './ep-case-text.js';
import { drawEgm, selectableChannels, timeAtX, channelAtY, eventsNear } from './ep-egm.js';
import { activationSequence, drawActivationMap } from './ep-activation-map.js';
import { createSimPanel } from './ep-sim-panel.js';
import { createPacingPanel } from './ep-pacing-panel.js';
import { createTaskPanel } from './ep-task-panel.js';
import { createOriginPanel } from './ep-origin-panel.js';
import { createPviPanel } from './ep-pvi-panel.js';
import { createApAblationPanel } from './ap-ablation-panel.js';
import { apAblationTitle } from './ap-ablation-recordings.js';
import { createAtGuide } from './at-markowitz-guide.js';
import { createPharmaPanel } from './ep-pharma-panel.js';
import { createLessonList } from './ep-lesson-list.js';
import { createEpFullscreen } from './ep-fullscreen.js';
import { createLivePanel } from './ep-live-panel.js';
import { CALIPER_SNAP_MS, noCaliper, snapTime, placeCaliper, moveCaliper, caliperText } from './ep-user-caliper.js';
import { createSchematic } from './ep-schematic.js';
import { createNodalSchematic, nodalPresetFor } from './ep-nodal-schematic.js';
import { readFlag, writeFlag } from './view-prefs.js';
import { buildLadder, drawLadder, inferLadderEvents, LADDER_STYLE } from './ep-ladder.js';
import { createImpulseView } from './ep-impulse-view.js';
import { stripLinks } from './ep-strip-links.js';
import { createMappingPanel } from './amap-panel.js';
import { AMAP_TEXT } from './amap-text.js';
import { createPaceMapPanel } from './pmap-panel.js';
import { createSectionNav } from './ep-section-nav.js';
import { PMAP_TEXT } from './pmap-text.js';
import { createSubstratePanel } from './smap-panel.js';
import { SMAP_TEXT } from './smap-text.js';
import { createMappingBasicsPanel } from './emap-panel.js';
import { EMAP_TEXT } from './emap-text.js';
import { createAfMappingPanel } from './afmap-panel.js';
import { AFMAP_TEXT } from './afmap-text.js';
import { createVtMapLab } from './vt-map-lab.js';
import { createAblationLab } from './abl-bio-tools.js';
import { createAfEndpointLab } from './af-bench-tools.js';
import { createEgmBasicsPanel } from './egm-basics-panel.js';
import { BASICS_TEXT } from './egm-basics-text.js';
import { createRecordingPanel } from './recording-panel.js';
import { RECORDING_TEXT } from './recording-text.js';
import { createConductionPanel } from './conduction-panel.js';
import { CONDUCTION_TEXT } from './conduction-text.js';
import { createEam3dPanel } from './eam3d-panel.js';
import { EAM3D_TEXT } from './eam3d-text.js';
import { createSvtDxPanel } from './svt-dx-panel.js';
import { createStdEpsPanel, STD_EPS_TEXT } from './std-eps-panel.js';
import { SVT_DX_TEXT } from './svt-dx-text.js';
import { createWctDxPanel } from './wct-dx-panel.js';
import { WCT_DX_TEXT } from './wct-dx-text.js';
import { createWpwLocPanel } from './wpw-loc-panel.js';
import { WPW_LOC_TEXT } from './wpw-loc-text.js';
import { createVesLocPanel } from './ves-loc-panel.js';
import { VES_TEXT } from './ves-loc-text.js';
import { EP_REFERENCES, referenceHref } from './ep-references.js';

/*
 * Electrophysiological anatomy panel: Diagnosis / Maneuvers / Treatment tabs
 * over the synthetic case catalog (ep-cases.js). A diagnosis clip opens
 * neutrally (mechanism hidden, cases numbered) and "Show evidence" reveals
 * the reading; maneuver clips carry their card and validity; treatment clips
 * state the electrical endpoint. The recording lives on its own millisecond
 * timeline, so the heart clock draws no cursor over it. One view state
 * (visible channels, time zoom and pan, inspection cursor) is shared by the
 * panel canvas and the full-screen view and survives clip changes. In the
 * Maneuvers tab the learner can also deliver a maneuver (ep-sim-panel.js) or
 * run the atrial pacing laboratory (ep-pacing-panel.js); the Diagnosis tab
 * holds the hidden-case narrow QRS task (ep-task-panel.js) and the PAC / PVC
 * source-region exercise (ep-origin-panel.js). A delivered
 * recording replaces the clip until another clip is chosen. The zone, halo,
 * circuit, pacing routes and source region show on a 2D valve-plane
 * schematic (ep-schematic.js). Layout: the strip column (case, clips, view
 * bar, canvas) beside the side column (exercises, texts, schematic).
 */

// Short button labels for the clip row (titles live in ep-case-text.js).
const BTN = {
  sinus: { tr: 'Sinüs', en: 'Sinus' },
  'slow-target': { tr: 'Yavaş yol', en: 'Slow pathway' },
  'junctional-rf': { tr: 'RF junctional', en: 'RF junctional' },
  'junctional-va-block': { tr: 'VA blok', en: 'VA block' },
  'avnrt-typ-svt': { tr: 'Taşikardi', en: 'Tachycardia' },
  'avnrt-typ-hispvc': { tr: 'His-refrakter PVC', en: 'His-refractory PVC' },
  'avnrt-typ-vop': { tr: 'Overdrive', en: 'Overdrive' },
  'avnrt-typ-vop-noncapture': { tr: 'Yakalama yok', en: 'No capture' },
  'avnrt-atyp-svt': { tr: 'Taşikardi (uzun VA)', en: 'Tachycardia (long VA)' },
  'avnrt-atyp-post': { tr: 'Taşikardi (kısa VA)', en: 'Tachycardia (short VA)' },
  'avnrt-atyp-slowslow': { tr: 'Taşikardi (orta VA)', en: 'Tachycardia (intermediate VA)' },
  'avnrt-atyp-vablock': { tr: 'VA blok (atipik)', en: 'VA block (atypical)' },
  'ap-ll-svt': { tr: 'Taşikardi', en: 'Tachycardia' },
  'ap-ll-hispvc': { tr: 'His-refrakter PVC', en: 'His-refractory PVC' },
  'ap-ll-post-retro': { tr: 'Retrograd test', en: 'Retrograde test' },
  'ap-ips-svt': { tr: 'Taşikardi', en: 'Tachycardia' },
  'ap-ips-hispvc': { tr: 'His-refrakter PVC', en: 'His-refractory PVC' },
  'pjrt-svt': { tr: 'Taşikardi', en: 'Tachycardia' },
  'pjrt-vpace': { tr: 'İki hızda pacing', en: 'Two-rate pacing' },
  'avnrt-ah-jump': { tr: 'AH jump', en: 'AH jump' },
  'avnrt-jump-echo': { tr: 'Jump + echo', en: 'Jump + echo' },
  'ap-lm-sinus': { tr: 'Sinüs (delta)', en: 'Sinus (delta)' },
  'ap-lm-avrt': { tr: 'Taşikardi (dar QRS)', en: 'Tachycardia (narrow QRS)' },
  'af-preexcited': { tr: 'Taşikardi (düzensiz)', en: 'Tachycardia (irregular)' },
  'avnrt-typ-parahis': { tr: 'Para-Hisian', en: 'Para-Hisian' },
  'ap-ips-parahis': { tr: 'Para-Hisian', en: 'Para-Hisian' },
  'ap-lm-antidromic': { tr: 'Taşikardi (geniş QRS)', en: 'Tachycardia (wide QRS)' },
  'at-svt': { tr: 'Taşikardi', en: 'Tachycardia' },
  'at-vop': { tr: 'Overdrive (A-A-V)', en: 'Overdrive (A-A-V)' },
  'ap-lm-post': { tr: 'RF sonrası sinüs', en: 'Post-RF sinus' },
  'ap-lm-post-retro': { tr: 'Retrograd test', en: 'Retrograde test' },
  'at-vop-terminated': { tr: 'Overdrive (sonlandı)', en: 'Overdrive (terminated)' },
  'flutter-svt': { tr: 'Taşikardi', en: 'Tachycardia' },
  'flutter-entrain-cti': { tr: 'CTI entrainment', en: 'CTI entrainment' },
  'flutter-entrain-noncapture': { tr: 'Yakalama yok', en: 'No capture' },
  'flutter-entrain-terminated': { tr: 'Sonlandı', en: 'Terminated' },
  'cti-cs-pacing-before': { tr: 'CS pacing (öncesi)', en: 'CS pacing (before)' },
  'cti-cs-pacing-after': { tr: 'CS pacing (sonrası)', en: 'CS pacing (after)' },
  'cti-lowlat-pacing-after': { tr: 'Düşük lateral pacing', en: 'Low lateral pacing' },
  'ph-svt': { tr: 'Taşikardi', en: 'Tachycardia' },
  'ph-parahis-extranodal': { tr: 'Para-Hisian', en: 'Para-Hisian' },
  'ph-parahis-nodal-ha': { tr: 'Karşılaştırma (H-A)', en: 'Comparison (H-A)' },
  'ph-parahis-direct-a': { tr: 'Doğrudan A yakalama', en: 'Direct A capture' },
  'ph-post': { tr: 'RF sonrası sinüs', en: 'Post-RF sinus' },
  'ap-lm-uni-site1': { tr: 'Nokta 1 (uni rS)', en: 'Site 1 (uni rS)' },
  'ap-lm-uni-site2': { tr: 'Nokta 2 (uni QS)', en: 'Site 2 (uni QS)' },
  'pat-svt': { tr: 'Taşikardi', en: 'Tachycardia' },
  'pat-hispvc': { tr: 'His-refrakter PVC', en: 'His-refractory PVC' },
  'pat-vop-dissoc': { tr: 'Overdrive (dissosiye)', en: 'Overdrive (dissociated)' },
  'pat-ncc-map': { tr: 'NCC haritalama', en: 'NCC mapping' },
  'pat-post': { tr: 'İşlem sonrası sinüs', en: 'Post-procedure sinus' },
  'fvt-vt': { tr: 'Taşikardi', en: 'Tachycardia' },
  'fvt-entrain': { tr: 'RV entrainment', en: 'RV entrainment' },
  'fvt-post': { tr: 'RF sonrası sinüs', en: 'Post-RF sinus' },
  'bbr-sinus': { tr: 'Sinüs (uzun HV)', en: 'Sinus (long HV)' },
  'bbr-vt': { tr: 'Taşikardi', en: 'Tachycardia' },
  'bbr-hh-vv': { tr: 'H-H / V-V salınımı', en: 'H-H / V-V wobble' },
  'bbr-post': { tr: 'RB ablasyonu sonrası', en: 'After RB ablation' },
  'af-pvi-baseline': { tr: 'AF + PV potansiyelleri', en: 'AF + PV potentials' }
};

const ZOOMS = [1, 2, 4];

const pick = (obj, lang) => (lang === 'en' ? obj.en : obj.tr);

export const EP_VIEWS = Object.freeze([...EP_SECTIONS, 'live', 'mapping', 'pacemap', 'substrate', 'mapbasics', 'afmap', 'basics', 'stdeps', 'svt', 'wct', 'wpw', 'ap-signals', 'ves', 'svt-practice', 'ves-practice', 'recording', 'conduction', 'eam3d']);

/**
 * @param {HTMLElement} mount
 * @param {{ getLang?: () => string, onScenario?: (id: string) => void,
 *   onSection?: (id: string) => void, initial?: string }} [options]
 *   initial: a lesson section or 'live'; onSection: called when the learner changes the tab
 */
export function createEpPanel(mount, { getLang, onScenario, onSection, initial = 'treatment' } = {}) {
  const doc = mount?.ownerDocument || globalThis.document;
  if (!mount || !doc) return null;
  let lang = (typeof getLang === 'function' && getLang()) === 'en' ? 'en' : 'tr';
  const state = { section: 'treatment', caseId: 'avnrt-typical', clipId: 'sinus', evidence: false, origin: false, sim: null, live: false, mapping: false, pacemap: false, substrate: false, mapbasics: false, afmap: false, basics: false, recording: false, conduction: false, eam3d: false, stdeps: false, svt: false, wct: false, wpw: false, apSignals: false, ves: false, practice: null };
  // View state shared with the full-screen view; channel overrides survive clip changes.
  // caliper: user calipers ({ a, b } ms) of `caliperFor`, the recording they were placed on.
  const view = { overrides: new Map(), zoom: 1, pan: 0, cursorMs: null, caliperOn: false, caliper: noCaliper(), caliperFor: null, waves: readFlag('waves'), ladder: readFlag('ladder'), links: readFlag('links'), impulse: readFlag('impulse', undefined, true) };

  const el = (tagName, className) => {
    const node = doc.createElement(tagName);
    if (className) node.className = className;
    return node;
  };
  const root = el('section', 'egm-panel');
  const tabs = el('div', 'ep-sections');
  tabs.setAttribute('role', 'tablist');
  const sectionButtons = EP_SECTIONS.map((id) => {
    const button = el('button');
    button.type = 'button';
    button.setAttribute('role', 'tab');
    button.setAttribute('data-ep-section', id);
    button.addEventListener('click', () => { showView(id); notifySection(); });
    tabs.appendChild(button);
    return button;
  });
  // Live recording system: its own tab after the lesson sections.
  const liveTab = el('button');
  liveTab.type = 'button';
  liveTab.setAttribute('role', 'tab');
  liveTab.setAttribute('data-ep-section', 'live');
  liveTab.addEventListener('click', () => { showView('live'); notifySection(); });
  tabs.appendChild(liveTab);
  // Activation mapping: its own tab after the live laboratory.
  const mapTab = el('button');
  mapTab.type = 'button';
  mapTab.setAttribute('role', 'tab');
  mapTab.setAttribute('data-ep-section', 'mapping');
  mapTab.addEventListener('click', () => { showView('mapping'); notifySection(); });
  tabs.appendChild(mapTab);
  const eam3dPanel = createEam3dPanel(doc, { getLang: () => lang });
  const ablationLab = createAblationLab(doc, () => lang);
  ablationLab.element.hidden = true;
  const openEam3d = (preset = {}) => {
    showView('eam3d');
    eam3dPanel.openPreset(preset);
    notifySection();
  };
  const mappingPanel = createMappingPanel(doc, { getLang: () => lang, onOpenEam3d: openEam3d });
  // Pace mapping: its own tab after activation mapping.
  const paceTab = el('button');
  paceTab.type = 'button';
  paceTab.setAttribute('role', 'tab');
  paceTab.setAttribute('data-ep-section', 'pacemap');
  paceTab.addEventListener('click', () => { showView('pacemap'); notifySection(); });
  tabs.appendChild(paceTab);
  const paceMapPanel = createPaceMapPanel(doc, { getLang: () => lang, onOpenEam3d: openEam3d });
  // Substrate mapping: voltage, late potentials, entrainment and ablation strategies in scar VT.
  const substrateTab = el('button');
  substrateTab.type = 'button';
  substrateTab.setAttribute('role', 'tab');
  substrateTab.setAttribute('data-ep-section', 'substrate');
  substrateTab.addEventListener('click', () => { showView('substrate'); notifySection(); });
  tabs.appendChild(substrateTab);
  const substratePanel = createSubstratePanel(doc, { getLang: () => lang, onOpenEam3d: openEam3d });
  const vtMapLab = createVtMapLab(doc, () => lang);
  vtMapLab.element.hidden = true;
  // Mapping basics: how catheter, contact, wavefront, point density and annotation shape a map.
  const mapBasicsTab = el('button');
  mapBasicsTab.type = 'button';
  mapBasicsTab.setAttribute('role', 'tab');
  mapBasicsTab.setAttribute('data-ep-section', 'mapbasics');
  mapBasicsTab.addEventListener('click', () => { showView('mapbasics'); notifySection(); });
  tabs.appendChild(mapBasicsTab);
  const mapBasicsPanel = createMappingBasicsPanel(doc, { getLang: () => lang });
  // AF mapping: rotor, phase singularities, dominant frequency and CFAE.
  const afMapTab = el('button');
  afMapTab.type = 'button';
  afMapTab.setAttribute('role', 'tab');
  afMapTab.setAttribute('data-ep-section', 'afmap');
  afMapTab.addEventListener('click', () => { showView('afmap'); notifySection(); });
  tabs.appendChild(afMapTab);
  const afMapPanel = createAfMappingPanel(doc, { getLang: () => lang, onOpenEam3d: openEam3d });
  const afEndpointLab = createAfEndpointLab(doc, () => lang);
  afEndpointLab.element.hidden = true;
  // Electrogram basics: the last tab, an interactive page.
  const basicsTab = el('button');
  basicsTab.type = 'button';
  basicsTab.setAttribute('role', 'tab');
  basicsTab.setAttribute('data-ep-section', 'basics');
  basicsTab.addEventListener('click', () => { showView('basics'); notifySection(); });
  tabs.appendChild(basicsTab);
  const basicsPanel = createEgmBasicsPanel(doc, { getLang: () => lang });
  const recordingTab = el('button');
  recordingTab.type = 'button';
  recordingTab.setAttribute('role', 'tab');
  recordingTab.setAttribute('data-ep-section', 'recording');
  recordingTab.addEventListener('click', () => { showView('recording'); notifySection(); });
  tabs.appendChild(recordingTab);
  const recordingPanel = createRecordingPanel(doc, { getLang: () => lang });
  // Conduction system anatomy: atlas heart, one beat from the SA node to the Purkinje network.
  const conductionTab = el('button');
  conductionTab.type = 'button';
  conductionTab.setAttribute('role', 'tab');
  conductionTab.setAttribute('data-ep-section', 'conduction');
  conductionTab.addEventListener('click', () => { showView('conduction'); notifySection(); });
  tabs.appendChild(conductionTab);
  const conductionPanel = createConductionPanel(doc, { getLang: () => lang });
  // 3D Electroanatomical Mapping & Whole-Heart Simulation workstation.
  const eam3dTab = el('button');
  eam3dTab.type = 'button';
  eam3dTab.setAttribute('role', 'tab');
  eam3dTab.setAttribute('data-ep-section', 'eam3d');
  eam3dTab.addEventListener('click', () => { showView('eam3d'); notifySection(); });
  tabs.appendChild(eam3dTab);
  const recordingEntry = el('a', 'recording-entry');
  recordingEntry.setAttribute('href', '#/recording');
  basicsPanel.element.appendChild(recordingEntry);
  // Standard EPS: baseline intervals, sinus node, AV block level and the gap phenomenon (not SVT content).
  const stdEpsTab = el('button');
  stdEpsTab.type = 'button';
  stdEpsTab.setAttribute('role', 'tab');
  stdEpsTab.setAttribute('data-ep-section', 'stdeps');
  stdEpsTab.addEventListener('click', () => { showView('stdeps'); notifySection(); });
  tabs.appendChild(stdEpsTab);
  const stdEpsPanel = createStdEpsPanel(doc, { getLang: () => lang });
  // SVT algorithm: findings narrow the list of mechanisms.
  const svtTab = el('button');
  svtTab.type = 'button';
  svtTab.setAttribute('role', 'tab');
  svtTab.setAttribute('data-ep-section', 'svt');
  svtTab.addEventListener('click', () => { showView('svt'); notifySection(); });
  tabs.appendChild(svtTab);
  // A worked list's link opens a lesson clip in its own tab (Maneuvers or Treatment) and leaves the list.
  const openClip = (id) => {
    const recording = epRecording(id);
    if (!recording) return;
    showView(recording.section);
    setClip(id);
    notifySection();
    root.scrollIntoView?.({ block: 'start' });
  };
  const svtPanel = createSvtDxPanel(doc, { getLang: () => lang, onPractice: () => { showView('svt-practice'); notifySection(); }, onOpenClip: openClip });
  // Wide QRS algorithm (handbook Figure 9c): VT, aberrant SVT or pre-excited tachycardia.
  const wctTab = el('button');
  wctTab.type = 'button';
  wctTab.setAttribute('role', 'tab');
  wctTab.setAttribute('data-ep-section', 'wct');
  wctTab.addEventListener('click', () => { showView('wct'); notifySection(); });
  tabs.appendChild(wctTab);
  const wctPanel = createWctDxPanel(doc, { getLang: () => lang, onOpenClip: openClip });
  // WPW localization: delta wave algorithm, coronary sinus sequence, ablation.
  const wpwTab = el('button');
  wpwTab.type = 'button';
  wpwTab.setAttribute('role', 'tab');
  wpwTab.setAttribute('data-ep-section', 'wpw');
  wpwTab.addEventListener('click', () => { showView('wpw'); notifySection(); });
  tabs.appendChild(wpwTab);
  const wpwPanel = createWpwLocPanel(doc, { getLang: () => lang });
  const signalTab = el('button');
  signalTab.type = 'button';
  signalTab.setAttribute('role', 'tab');
  signalTab.setAttribute('data-ep-section', 'ap-signals');
  signalTab.addEventListener('click', () => { showView('ap-signals'); notifySection(); });
  tabs.appendChild(signalTab);
  const signalPanel = createApSignals(doc);
  const vesTab = el('button');
  vesTab.type = 'button';
  vesTab.setAttribute('role', 'tab');
  vesTab.setAttribute('data-ep-section', 'ves');
  vesTab.addEventListener('click', () => { showView('ves'); notifySection(); });
  tabs.appendChild(vesTab);
  // The tabs, grouped in the collapsible left menu with the 3D EP anatomy lessons.
  const sectionNav = createSectionNav(doc, tabs, { getLang: () => lang });
  const vesPanel = createVesLocPanel(doc, { getLang: () => lang, onPractice: () => { showView('ves-practice'); notifySection(); } });
  const livePanel = createLivePanel(doc, { getLang: () => lang, onOpenEam3d: openEam3d });
  const caseRow = el('label', 'ep-case');
  const caseName = el('span');
  const caseSelect = el('select');
  caseSelect.setAttribute('data-ep-case', '');
  caseSelect.addEventListener('change', () => setCase(caseSelect.value));
  caseRow.append(caseName, caseSelect);
  const title = el('h3', 'egm-title');
  const row = el('div', 'egm-scenarios');
  row.setAttribute('role', 'group');
  const canvas = el('canvas', 'egm-canvas');
  canvas.setAttribute('role', 'img');
  const viewBar = el('div', 'ep-view');
  const channelBox = el('details', 'ep-channels');
  const channelSummary = el('summary');
  const channelList = el('div', 'ep-channel-list');
  channelBox.append(channelSummary, channelList);
  const zoomSelect = el('select');
  zoomSelect.setAttribute('data-ep-zoom', '');
  zoomSelect.addEventListener('change', () => { view.zoom = Number(zoomSelect.value) || 1; renderView(); });
  const panInput = el('input');
  panInput.type = 'range';
  panInput.min = '0'; panInput.max = '1000'; panInput.step = '1';
  panInput.setAttribute('data-ep-pan', '');
  panInput.addEventListener('input', () => { view.pan = Number(panInput.value) / 1000; renderView(); });
  const fullBtn = el('button', 'ep-size');
  fullBtn.type = 'button';
  fullBtn.setAttribute('data-ep-fullscreen-open', '');
  fullBtn.addEventListener('click', () => fullscreen().open(fullBtn));
  const caliperBtn = el('button', 'ep-size');
  caliperBtn.type = 'button';
  caliperBtn.setAttribute('data-ep-caliper', '');
  caliperBtn.addEventListener('click', () => {
    view.caliperOn = !view.caliperOn;
    view.caliper = noCaliper();
    renderView();
  });
  const wavesBtn = el('button', 'ep-size');
  wavesBtn.type = 'button';
  wavesBtn.setAttribute('data-ep-waves', '');
  wavesBtn.addEventListener('click', () => { view.waves = !view.waves; writeFlag('waves', view.waves); renderView(); });
  const ladderBtn = el('button', 'ep-size');
  ladderBtn.type = 'button';
  ladderBtn.setAttribute('data-ep-ladder', '');
  ladderBtn.addEventListener('click', () => { view.ladder = !view.ladder; writeFlag('ladder', view.ladder); renderView(); });
  const linksBtn = el('button', 'ep-size');
  linksBtn.type = 'button';
  linksBtn.setAttribute('data-ep-links', '');
  linksBtn.addEventListener('click', () => { view.links = !view.links; writeFlag('links', view.links); renderView(); });
  const impulseBtn = el('button', 'ep-size');
  impulseBtn.type = 'button';
  impulseBtn.setAttribute('data-ep-impulse', '');
  impulseBtn.addEventListener('click', () => { view.impulse = !view.impulse; writeFlag('impulse', view.impulse); renderView(); });
  viewBar.append(channelBox, zoomSelect, panInput, caliperBtn, wavesBtn, ladderBtn, linksBtn, impulseBtn, fullBtn);
  // The heart that follows the impulse shares the strip cursor (its playback moves the cursor, a click on the strip moves it).
  const impulse = createImpulseView(doc, { getLang: () => lang, onTime: (ms) => { if (view.caliperOn) return; view.cursorMs = ms; redraw(); showCursor(); } });
  let impulseFor = null;
  // Ladder diagram under the strip, on the same time axis.
  const ladderCanvas = el('canvas', 'egm-ladder');
  ladderCanvas.setAttribute('role', 'img');
  ladderCanvas.setAttribute('data-ep-ladder-canvas', '');
  const inspect = el('p', 'ep-inspect');
  const stripTime = (event) => {
    const rect = canvas.getBoundingClientRect?.();
    if (!rect || !lastDrawn) return null;
    return timeAtX(event.clientX - rect.left, lastDrawn);
  };
  // A line snaps to the events of the row under the pointer (all rows outside them).
  const snapped = (t, event) => {
    const rect = canvas.getBoundingClientRect();
    const ch = channelAtY(event.clientY - rect.top, lastDrawn);
    // Radius: at least 8 ms, or 6 px on a narrow strip.
    const radius = Math.max(CALIPER_SNAP_MS, (6 * (lastDrawn.to - lastDrawn.from)) / lastDrawn.plotW);
    return snapTime(current(), t, ch ? [ch] : visibleChannels(current()), radius);
  };
  // Calipers: a click places the next line; pressing near a line drags it.
  let dragEnd = null, dragged = false;
  canvas.addEventListener('pointerdown', (event) => {
    if (!view.caliperOn || !lastDrawn) return;
    const rect = canvas.getBoundingClientRect();
    const msPerPx = (lastDrawn.to - lastDrawn.from) / lastDrawn.plotW;
    const t = timeAtX(event.clientX - rect.left, lastDrawn);
    dragEnd = t == null ? null : ['a', 'b'].find((end) => view.caliper[end] != null && Math.abs(view.caliper[end] - t) <= 6 * msPerPx) || null;
    dragged = false;
    if (dragEnd) canvas.setPointerCapture?.(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!dragEnd) return;
    const t = stripTime(event);
    if (t == null) return;
    dragged = true;
    view.caliper = moveCaliper(view.caliper, dragEnd, snapped(t, event));
    renderView();
  });
  canvas.addEventListener('pointerup', () => { dragEnd = null; });
  canvas.addEventListener('click', (event) => {
    if (dragged) { dragged = false; return; }
    const t = stripTime(event);
    if (view.caliperOn) {
      if (t != null) view.caliper = placeCaliper(view.caliper, snapped(t, event));
    } else {
      view.cursorMs = t == null ? null : Math.round(t);
      if (view.cursorMs != null) { impulse.pause(); impulse.setTime(view.cursorMs); }
    }
    renderView();
  });
  const measures = el('p', 'ep-measures');
  // In the Maneuvers list layout the laboratories sit below the reading: a delivered recording brings the strip into view.
  const revealStrip = (recording) => {
    if (recording && lessonBox.getAttribute?.('data-layout') === 'list') canvas.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  };
  const simPanel = createSimPanel(doc, {
    getLang: () => lang,
    onRecording(recording) { state.sim = recording; view.cursorMs = null; render(); revealStrip(recording); }
  });
  const pacingPanel = createPacingPanel(doc, {
    getLang: () => lang,
    onRecording(recording) { state.sim = recording; view.cursorMs = null; render(); revealStrip(recording); },
    // Answering shows the test beat's routes on the schematic.
    onAnswer() { render(); }
  });
  const pharmaPanel = createPharmaPanel(doc, {
    getLang: () => lang,
    onRecording(recording) { state.sim = recording; view.cursorMs = null; render(); revealStrip(recording); }
  });
  const taskPanel = createTaskPanel(doc, {
    getLang: () => lang,
    // A task clears the source-region marker and any evidence view left from a clip.
    onRecording(recording) { Object.assign(state, { sim: recording, origin: false, evidence: false }); view.cursorMs = null; render(); },
    // Answering reveals the case and its zone.
    onAnswer() { render(); },
    caseName: (id) => pick(EP_CASE_TEXT[id], lang).name
  });
  // state.origin: the source-region exercise owns the Diagnosis view (its schematic marker may show).
  const originPanel = createOriginPanel(doc, {
    getLang: () => lang,
    onRecording(recording) { Object.assign(state, { sim: recording, origin: true, evidence: false }); view.cursorMs = null; render(); },
    // Answering puts an atrial focus's catheter activation on the strip and shows the source region on the schematic.
    onAnswer(recording) { Object.assign(state, { sim: recording, origin: true }); view.cursorMs = null; render(); }
  });
  // Pulmonary vein isolation exercise (Treatment tab, case 'af-pvi') with its
  // 2D lesion map (pvi-map.js).
  const pviPanel = createPviPanel(doc, {
    getLang: () => lang,
    onRecording(recording) { state.sim = recording; view.cursorMs = null; render(); }
  });
  const apPanel = createApAblationPanel(doc, {
    getLang: () => lang,
    onRecording(recording) { state.sim = recording; view.cursorMs = null; render(); }
  });
  const apTitle = () => apAblationTitle(state.sim?.id, lang);
  const atGuide = createAtGuide(doc, () => lang);
  const compareBox = el('div', 'ep-compare-card');
  const mapBox = el('div', 'ep-map');
  const mapTitle = el('p', 'ep-map-title');
  const mapCanvas = el('canvas', 'ep-map-canvas');
  mapCanvas.setAttribute('role', 'img');
  mapBox.append(mapTitle, mapCanvas);
  const evidenceBtn = el('button', 'ep-evidence');
  evidenceBtn.type = 'button';
  evidenceBtn.setAttribute('data-ep-evidence', '');
  evidenceBtn.addEventListener('click', () => { state.evidence = !state.evidence; render(); });
  const result = el('p', 'ep-result');
  const text = el('p', 'egm-text');
  const card = el('dl', 'ep-card');
  const zoneLine = el('p', 'ep-zone');
  const compare = el('p', 'ep-compare');
  const endpoint = el('p', 'ep-endpoint');
  const sources = el('p', 'ep-sources');
  const schematic = createSchematic(doc);
  const nodalSchematic = createNodalSchematic(doc);
  // The strip column (case, clips, view bar, canvas) fills the screen; the
  // interactive panels (task, source region, maneuver, pharmacology, pacing,
  // PVI) and the reading sit beside it, so a delivered maneuver's recording
  // stays in view next to its controls. In the Maneuvers tab the pacing laboratory (stimulator settings
  // and pace buttons together) leads the laboratories, then the maneuver and the drug challenge,
  // as in the live console. The lesson content sits in one box
  // so the live laboratory can replace it as a whole.
  const stripCol = el('div', 'ep-strip');
  // A laboratory-only case has no strip until the first delivery: a note in its place says where the recording comes from.
  const emptyStrip = el('p', 'ep-empty-strip');
  emptyStrip.setAttribute('data-ep-empty-strip', '');
  emptyStrip.hidden = true;
  stripCol.append(caseRow, title, row, viewBar, canvas, emptyStrip, ladderCanvas, inspect, measures);
  const sideCol = el('div', 'ep-side');
  // Practice of the SVT and PAC / PVC tabs on this strip: a bar names it and leads back to its tab.
  const practiceBar = el('div', 'ep-practice');
  practiceBar.setAttribute('data-ep-practice', '');
  const practiceBack = el('button', 'amap-toggle');
  practiceBack.type = 'button';
  practiceBack.setAttribute('data-ep-practice-back', '');
  practiceBack.addEventListener('click', () => { showView(state.practice === 'ves' ? 'ves' : 'svt'); notifySection(); });
  practiceBar.append(practiceBack);
  sideCol.append(practiceBar, taskPanel.element, originPanel.element, atGuide.element, evidenceBtn, result, impulse.element, text, card, compareBox, schematic.element, nodalSchematic.element, zoneLine, mapBox, compare, endpoint, sources);
  // Diagnosis, Maneuvers and Treatment tabs: a grouped list of the recordings on the left (as in the SVT tab), a reading
  // column (heart, strip, text) and, on wide screens, the laboratories in a right column (below the reading on narrower
  // ones). Other lesson tabs keep strip and side columns: the body boxes are transparent to their grid (lesson.css).
  const labPanels = [pacingPanel, simPanel, pharmaPanel, pviPanel, apPanel];
  const labCol = el('div', 'ep-lesson-labs');
  labCol.append(...labPanels.map((p) => p.element));
  const lessonList = createLessonList(doc, {
    onClip: (id) => { setClip(id); if (typeof onScenario === 'function') onScenario(id); },
    onLab: (caseId) => {
      if (caseId !== state.caseId) setCase(caseId);
      const lab = labPanels.map((p) => p.element).find((node) => !node.hidden);
      // A folded laboratory (PVI, ablation site) opens when its entry is chosen.
      if (lab && 'open' in lab) lab.open = true;
      lab?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    }
  });
  const lessonBody = el('div', 'ep-lesson-body');
  const readCol = el('div', 'ep-lesson-read');
  readCol.append(stripCol, sideCol);
  lessonBody.append(readCol, labCol);
  const lessonBox = el('div', 'ep-lesson');
  lessonBox.append(lessonList.element, lessonBody);
  root.append(sectionNav.element, lessonBox, livePanel.element, mappingPanel.element, paceMapPanel.element, substratePanel.element, vtMapLab.element, mapBasicsPanel.element, afMapPanel.element, afEndpointLab.element, basicsPanel.element, stdEpsPanel.element, svtPanel.element, wctPanel.element, wpwPanel.element, signalPanel.element, vesPanel.element, recordingPanel.element, conductionPanel.element, eam3dPanel.element, ablationLab.element);
  mount.appendChild(root);

  let lastDrawn = null;
  let fs = null;
  const fullscreen = () => (fs ??= createEpFullscreen(doc, {
    getLang: () => lang,
    getView: () => ({ zoom: view.zoom, pan: view.pan }),
    setView: (patch) => { Object.assign(view, patch); renderView(); },
    draw: (target) => drawRecording(target),
    describe: () => title.textContent
  }));
  const clipsOf = (caseId, section) => epClips(caseId, section);
  // A practice view shows only its own exercise's recording, never the Diagnosis clip underneath.
  const current = () => state.sim || (!state.practice && state.clipId && epRecording(state.clipId)) || null;
  const visibleChannels = (recording) => selectableChannels(recording)
    .filter((ch) => (view.overrides.has(ch) ? view.overrides.get(ch) : recording.channels.includes(ch)));
  const currentCase = () => EP_CASES.find((c) => c.id === state.caseId);
  // A case belongs to a section when it has clips there; the Maneuvers tab also lists the pacing laboratory's and the drug challenge's cases (every case).
  const inSection = (caseId, section) => clipsOf(caseId, section).length > 0 || (section === 'maneuver' && (pacingPanel.supports(caseId) || pharmaPanel.supports(caseId))) || (section === 'treatment' && pviPanel.supports(caseId));
  // A laboratory-only case of the Maneuvers or Treatment tab opens on its baseline: the case's first Diagnosis
  // strip (tachycardia, sinus or AF), shown with its evidence text, so the strip is never empty before a delivery.
  const baselineOf = (caseId, section) => (section !== 'diagnosis' && !clipsOf(caseId, section).length && inSection(caseId, section)
    ? clipsOf(caseId, 'diagnosis')[0] || null : null);
  const shownClips = (caseId, section) => { const own = clipsOf(caseId, section); const base = baselineOf(caseId, section); return own.length || !base ? own : [base]; };

  function setSection(section) {
    if (!EP_SECTIONS.includes(section) || section === state.section) return;
    state.section = section;
    if (!inSection(state.caseId, section)) {
      state.caseId = EP_CASES.find((c) => inSection(c.id, section))?.id || state.caseId;
    }
    state.clipId = shownClips(state.caseId, section)[0] || null;
    state.evidence = false;
    state.sim = null;
    state.origin = false;
    render();
  }

  function setCase(caseId) {
    if (!EP_CASES.some((c) => c.id === caseId)) return;
    state.caseId = caseId;
    state.clipId = shownClips(caseId, state.section)[0] || null;
    state.evidence = false;
    state.sim = null;
    state.origin = false;
    render();
  }

  function setClip(id) {
    const recording = epRecording(id);
    if (!recording) return;
    // A baseline strip stays in the tab that shows it; any other clip opens its own tab.
    const section = baselineOf(recording.caseId, state.section) === id ? state.section : recording.section;
    Object.assign(state, { section, caseId: recording.caseId, clipId: id, sim: null, origin: false });
    view.cursorMs = null;
    render();
  }

  function drawRecording(target) {
    const recording = current();
    if (!recording) return null;
    const clipText = EP_CLIP_TEXT[state.clipId];
    const heading = state.sim?.lab === 'ap-ablation' ? apTitle() : state.sim?.lab === 'pharma' ? pharmaPanel.stripTitle(lang) : state.sim ? pick(EP_MANEUVERS[state.sim.maneuver] || { tr: '', en: '' }, lang).name || ''
      : state.section === 'diagnosis' && !state.evidence ? EP_TEXT[lang][recording.maneuver === 'a-extra' ? 'extrastimulusTitle' : 'neutralTitle']
        : (clipText && pick(clipText, lang).title) || '';
    return drawEgm(target, recording, { lang, title: heading, channels: visibleChannels(recording), zoom: view.zoom, pan: view.pan, cursorMs: view.cursorMs, caliper: view.caliperOn ? view.caliper : null, waves: view.waves, links: view.links ? linksOf(recording) : null, linkStyles: LADDER_STYLE });
  }

  // The ladder names the mechanism: it waits until the reading is open
  // (neutral diagnosis, an unanswered task or pacing-laboratory question).
  function ladderLocked() {
    const lab = state.sim?.lab;
    if (lab === 'task') return !taskPanel.isAnswered();
    if (lab === 'pacing') return !pacingPanel.getScene();
    if (lab === 'origin') return !originPanel.getScene();
    return state.section === 'diagnosis' && !state.evidence;
  }
  // Catalogue recordings carry no origins: inferred once per recording from its events and the case mechanism.
  const ladders = new WeakMap();
  function ladderOf(recording) {
    if (!ladders.has(recording)) {
      const mechanism = recording.mechanism || EP_CASES.find((c) => c.id === (recording.caseId || state.caseId))?.mechanism || null;
      ladders.set(recording, buildLadder(inferLadderEvents(recording.events, { mechanism }), { until: recording.windowMs }));
    }
    return ladders.get(recording);
  }
  // Ladder on the channels: the activations are joined at any time; the conduction lines wait like the ladder.
  const stripLadders = new WeakMap();
  function linksOf(recording) {
    if (!stripLadders.has(recording)) stripLadders.set(recording, stripLinks(recording.events, ladderOf(recording)));
    const links = stripLadders.get(recording);
    return ladderLocked() ? { ...links, conduction: [] } : links;
  }

  function redraw() {
    if (state.apSignals) return;
    if (state.recording) { recordingPanel.draw(); return; }
    if (state.conduction) { conductionPanel.draw(); return; }
    if (state.eam3d) { eam3dPanel.draw(); return; }
    lastDrawn = drawRecording(canvas) || lastDrawn;
    const recording = current();
    const show = Boolean(view.ladder && recording && lastDrawn && !ladderLocked());
    ladderCanvas.hidden = !show;
    if (show) drawLadder(ladderCanvas, ladderOf(recording), lastDrawn, { lang });
    syncImpulse(recording);
    if (fs?.isOpen()) fs.render();
  }

  // Like the ladder, the impulse names the mechanism: it waits until the reading is open.
  function syncImpulse(recording) {
    const show = Boolean(view.impulse && recording && !ladderLocked());
    impulse.element.hidden = !show;
    if (!show) { impulse.pause(); return; }
    if (impulseFor === recording) return;
    impulseFor = recording;
    const known = EP_CASES.find((c) => c.id === (recording.caseId || state.caseId));
    impulse.show({ recording, ladder: ladderOf(recording), mechanism: recording.mechanism || known?.mechanism || null, pathwayZone: known?.pathwayZone || null });
    if (view.cursorMs != null) impulse.setTime(view.cursorMs);
  }
  function showCursor() {
    const recording = current();
    if (!recording || view.cursorMs == null) return;
    const near = eventsNear(recording, view.cursorMs, visibleChannels(recording));
    const label = (ch) => EP_CHANNELS.find((c) => c.id === ch)?.label || ch;
    inspect.textContent = `t = ${view.cursorMs} ms${near.length ? `: ${near.slice(0, 6).map((e) => `${label(e.ch)} ${e.type} ${Math.round(e.t)}`).join(' · ')}` : ''}`;
  }

  // Case sources: each R number links to its publication, the full citation in the tooltip.
  function renderSources(ids) {
    const parts = [`${EP_TEXT[lang].sources}: `];
    ids.forEach((id, i) => {
      const href = referenceHref(id);
      const ref = EP_REFERENCES[id];
      if (i) parts.push(', ');
      if (!href) { parts.push(id); return; }
      const link = el('a', 'ep-ref');
      link.href = href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = id;
      link.title = ref.cite;
      parts.push(link);
    });
    parts.push(`. ${pick(EP_CITATION_NOTE, lang)}`);
    sources.replaceChildren(...parts);
  }

  // Channel chooser, zoom, pan and the inspection readout.
  function renderView() {
    const recording = current();
    // A pacing-only case in the Maneuvers tab has no clip until the first delivery: show no stale strip.
    for (const node of [viewBar, canvas, inspect]) node.hidden = !recording;
    emptyStrip.hidden = Boolean(recording) || !labPanels.some((p) => !p.element.hidden);
    emptyStrip.textContent = lang === 'en'
      ? 'This case has no ready recording. Deliver a maneuver or a stimulus in its laboratory; the recording appears here.'
      : 'Bu olgunun hazır kaydı yok. Laboratuvarında bir manevra ya da uyarı uygulayın; kayıt burada çıkar.';
    if (!recording) { lastDrawn = null; return; }
    // Calipers belong to the recording they were placed on.
    if (view.caliperFor !== recording) { view.caliper = noCaliper(); view.caliperFor = recording; }
    const shown = new Set(visibleChannels(recording));
    channelSummary.textContent = `${lang === 'en' ? 'Channels' : 'Kanallar'} (${shown.size})`;
    channelList.replaceChildren(...selectableChannels(recording).map((ch) => {
      const label = el('label', 'ep-channel');
      const box = el('input');
      box.type = 'checkbox';
      box.checked = shown.has(ch);
      box.setAttribute('data-ep-channel', ch);
      box.addEventListener('change', () => {
        // Keep at least one row.
        if (!box.checked && shown.size <= 1) { box.checked = true; return; }
        view.overrides.set(ch, box.checked);
        renderView();
      });
      const name = el('span');
      name.textContent = EP_CHANNELS.find((c) => c.id === ch)?.label || ch;
      label.append(box, name);
      return label;
    }));
    zoomSelect.replaceChildren(...ZOOMS.map((z) => { const o = doc.createElement('option'); o.value = String(z); o.textContent = `${z}×`; return o; }));
    zoomSelect.value = String(view.zoom);
    zoomSelect.setAttribute('aria-label', lang === 'en' ? 'Time zoom' : 'Zaman yakınlaştırma');
    panInput.disabled = view.zoom <= 1;
    panInput.value = String(Math.round(view.pan * 1000));
    panInput.setAttribute('aria-label', lang === 'en' ? 'Move in time' : 'Zamanda kaydır');
    fullBtn.textContent = lang === 'en' ? 'Full screen' : 'Tam ekran';
    caliperBtn.textContent = lang === 'en' ? 'Calipers' : 'Kaliper';
    caliperBtn.setAttribute('aria-pressed', String(view.caliperOn));
    wavesBtn.textContent = lang === 'en' ? 'Wave names' : 'Dalga adları';
    wavesBtn.setAttribute('aria-pressed', String(view.waves));
    const locked = ladderLocked();
    ladderBtn.textContent = lang === 'en' ? 'Ladder diagram' : 'Ladder diyagram';
    ladderBtn.setAttribute('aria-pressed', String(view.ladder && !locked));
    ladderBtn.disabled = locked;
    ladderBtn.title = locked ? (lang === 'en' ? 'Shown once the reading is open (it names the mechanism).' : 'Yorum açılınca gösterilir (mekanizmayı açık eder).') : '';
    linksBtn.textContent = lang === 'en' ? 'Ladder on channels' : 'Kanalda ladder';
    linksBtn.setAttribute('aria-pressed', String(view.links));
    linksBtn.title = lang === 'en' ? 'Joins the HRA, His, CS and RV signals of each activation; the conduction lines show once the reading is open.' : 'Her aktivasyonun HRA, His, CS ve RV sinyallerini birleştirir; iletim çizgileri yorum açılınca gösterilir.';
    ladderCanvas.setAttribute('aria-label', lang === 'en' ? 'Ladder diagram of the recording' : 'Kaydın ladder diyagramı');
    if (view.caliperOn) inspect.textContent = caliperText(view.caliper, lang);
    else if (view.cursorMs == null) {
      if (view.links && locked) {
        inspect.textContent = lang === 'en'
          ? "Conduction ladder lines and Ladder diagram unlock when you click 'Show evidence'."
          : "İletim çizgileri ve Ladder diyagramı 'Kanıtı göster' butonuna tıklayınca açılır.";
      } else {
        inspect.textContent = lang === 'en' ? 'Click the strip to inspect a moment.' : 'Bir anı incelemek için şeride tıklayın.';
      }
    }
    else showCursor();
    impulseBtn.textContent = lang === 'en' ? 'Follow the impulse' : 'Uyarıyı izle';
    impulseBtn.setAttribute('aria-pressed', String(view.impulse && !locked));
    impulseBtn.disabled = locked;
    impulseBtn.title = ladderBtn.title;
    impulse.render();
    redraw();
  }

  // Strips of ep-cases-dx.js carry their short label in the clip text (btn), neutral in diagnosis.
  const clipLabel = (id) => (BTN[id] ? pick(BTN[id], lang) : (EP_CLIP_TEXT[id] && pick(EP_CLIP_TEXT[id], lang).btn) || id);
  const baselineLabel = (id) => `${lang === 'en' ? 'Baseline' : 'Bazal'}: ${clipLabel(id)}`;

  // Each list tab's laboratories: a group ends with a lab entry when its case has one.
  const LIST_LABS = Object.freeze({
    diagnosis: () => false,
    maneuver: (caseId) => simPanel.supports(caseId) || pacingPanel.supports(caseId) || pharmaPanel.supports(caseId),
    treatment: (caseId) => pviPanel.supports(caseId) || caseId.startsWith('ap-')
  });

  /** Diagnosis, Maneuvers and Treatment tabs (outside a practice view): the grouped list layout; other tabs keep the two columns. */
  function renderLessonList() {
    const hasLab = LIST_LABS[state.section];
    const listMode = Boolean(hasLab) && !state.practice;
    lessonBox.setAttribute('data-layout', listMode ? 'list' : 'columns');
    lessonList.element.hidden = !listMode;
    if (!listMode) return;
    // As in the case select, diagnosis numbers its cases so the group names do not give the answer away.
    const groups = EP_CASES.filter((c) => inSection(c.id, state.section)).map((c, i) => ({
      caseId: c.id,
      name: state.section === 'diagnosis'
        ? `${EP_TEXT[lang].caseLabel} ${String(i + 1).padStart(2, '0')}`
        : pick(EP_CASE_TEXT[c.id], lang).name,
      clips: shownClips(c.id, state.section).map((id) => ({ id, label: baselineOf(c.id, state.section) === id ? baselineLabel(id) : clipLabel(id) })),
      lab: hasLab(c.id)
    }));
    lessonList.render({ groups, lang, section: state.section, activeClip: state.sim ? null : state.clipId, activeCase: state.caseId });
  }

  function render() {
    const t = EP_TEXT[lang];
    const recording = current();
    sectionNav.render();
    sectionButtons.forEach((button, i) => {
      button.textContent = t.sections[EP_SECTIONS[i]];
      button.setAttribute('aria-selected', String(!state.live && !state.mapping && !state.pacemap && !state.substrate && !state.mapbasics && !state.afmap && !state.basics && !state.recording && !state.conduction && !state.eam3d && !state.stdeps && !state.svt && !state.wct && !state.wpw && !state.apSignals && !state.ves && !state.practice && EP_SECTIONS[i] === state.section));
    });
    liveTab.textContent = lang === 'en' ? 'Live recording' : 'Canlı kayıt';
    liveTab.setAttribute('aria-selected', String(state.live));
    mapTab.textContent = AMAP_TEXT[lang].tab;
    mapTab.setAttribute('aria-selected', String(state.mapping));
    paceTab.textContent = PMAP_TEXT[lang].tab;
    paceTab.setAttribute('aria-selected', String(state.pacemap));
    substrateTab.textContent = SMAP_TEXT[lang].tab;
    substrateTab.setAttribute('aria-selected', String(state.substrate));
    mapBasicsTab.textContent = EMAP_TEXT[lang].tab;
    mapBasicsTab.setAttribute('aria-selected', String(state.mapbasics));
    afMapTab.textContent = AFMAP_TEXT[lang].tab;
    afMapTab.setAttribute('aria-selected', String(state.afmap));
    basicsTab.textContent = BASICS_TEXT[lang].tab;
    basicsTab.setAttribute('aria-selected', String(state.basics));
    stdEpsTab.textContent = STD_EPS_TEXT[lang].tab;
    stdEpsTab.setAttribute('aria-selected', String(state.stdeps));
    svtTab.textContent = SVT_DX_TEXT[lang].tab;
    svtTab.setAttribute('aria-selected', String(state.svt || state.practice === 'svt'));
    wctTab.textContent = WCT_DX_TEXT[lang].tab;
    wctTab.setAttribute('aria-selected', String(state.wct));
    wpwTab.textContent = WPW_LOC_TEXT[lang].tab;
    wpwTab.setAttribute('aria-selected', String(state.wpw));
    vesTab.textContent = VES_TEXT[lang].tab;
    vesTab.setAttribute('aria-selected', String(state.ves || state.practice === 'ves'));
    lessonBox.hidden = state.live || state.mapping || state.pacemap || state.substrate || state.mapbasics || state.afmap || state.basics || state.recording || state.conduction || state.eam3d || state.stdeps || state.svt || state.wct || state.wpw || state.apSignals || state.ves;
    livePanel.setActive(state.live);
    mappingPanel.setActive(state.mapping);
    paceMapPanel.setActive(state.pacemap);
    substratePanel.setActive(state.substrate);
    vtMapLab.element.hidden = !state.substrate;
    if (state.substrate) vtMapLab.render();
    mapBasicsPanel.setActive(state.mapbasics);
    afMapPanel.setActive(state.afmap);
    afEndpointLab.element.hidden = !state.afmap;
    if (state.afmap) afEndpointLab.render();
    basicsPanel.setActive(state.basics);
    recordingTab.textContent = RECORDING_TEXT[lang].tab;
    recordingTab.setAttribute('aria-selected', String(state.recording));
    recordingEntry.textContent = `${RECORDING_TEXT[lang].title} →`;
    recordingPanel.setActive(state.recording);
    conductionTab.textContent = CONDUCTION_TEXT[lang].tab;
    conductionTab.setAttribute('aria-selected', String(state.conduction));
    conductionPanel.setActive(state.conduction);
    eam3dTab.textContent = EAM3D_TEXT[lang].tab;
    eam3dTab.setAttribute('aria-selected', String(state.eam3d));
    eam3dPanel.setActive(state.eam3d);
    ablationLab.element.hidden = !state.eam3d;
    if (state.eam3d) ablationLab.render();
    stdEpsPanel.setActive(state.stdeps);
    svtPanel.setActive(state.svt);
    wctPanel.setActive(state.wct);
    wpwPanel.setActive(state.wpw);
    signalTab.textContent = lang === 'en' ? 'AP potential · 3D' : 'AP potansiyeli · 3B';
    signalTab.setAttribute('aria-selected', String(state.apSignals));
    signalPanel.setActive(state.apSignals,lang);
    vesPanel.setActive(state.ves);
    // In diagnosis the case names stay hidden (numbered cases) until the evidence view.
    const cases = EP_CASES.filter((c) => inSection(c.id, state.section));
    caseName.textContent = t.caseLabel;
    caseSelect.replaceChildren(...cases.map((c, i) => {
      const option = doc.createElement('option');
      option.value = c.id;
      option.textContent = state.section === 'diagnosis'
        ? `${t.caseLabel} ${String(i + 1).padStart(2, '0')}`
        : pick(EP_CASE_TEXT[c.id], lang).name;
      return option;
    }));
    caseSelect.value = state.caseId;
    const clips = shownClips(state.caseId, state.section);
    row.replaceChildren(...clips.map((id) => {
      const button = el('button');
      button.type = 'button';
      button.setAttribute('data-egm-scenario', id);
      button.setAttribute('aria-pressed', String(!state.sim && id === state.clipId));
      button.textContent = baselineOf(state.caseId, state.section) === id ? baselineLabel(id) : clipLabel(id);
      button.addEventListener('click', () => {
        setClip(id);
        if (typeof onScenario === 'function') onScenario(id);
      });
      return button;
    }));
    // The drug challenge panel sits below the strip; a chip in the maneuver row leads to it.
    if (state.section === 'maneuver' && pharmaPanel.supports(state.caseId)) {
      const jump = el('button', 'egm-jump');
      jump.type = 'button';
      jump.setAttribute('data-ep-pharma-jump', '');
      jump.textContent = lang === 'en' ? 'Atropine / Isuprel ↓' : 'Atropin / Isuprel ↓';
      jump.addEventListener('click', () => {
        pharmaPanel.element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        pharmaPanel.element.querySelector('[data-ep-pharma-control="drug"]')?.focus({ preventScroll: true });
      });
      row.append(jump);
    }
    const clipText = state.clipId && EP_CLIP_TEXT[state.clipId] ? pick(EP_CLIP_TEXT[state.clipId], lang) : null;
    const diagnosis = state.section === 'diagnosis';
    const revealed = !diagnosis || state.evidence;
    const caseText = pick(EP_CASE_TEXT[state.caseId], lang);
    const task = state.sim?.lab === 'task';
    const origin = state.sim?.lab === 'origin';
    const pvi = state.sim?.lab === 'pvi';
    const pharma = state.sim?.lab === 'pharma';
    const ap = state.sim?.lab === 'ap-ablation';
    const simName = state.sim && !task && !origin && !pvi && !pharma && !ap ? pick(EP_MANEUVERS[state.sim.maneuver], lang).name : '';
    const clipTitle = clipText?.title || '';
    // Do not repeat the case name when the clip title already starts with it.
    // A task recording keeps the case hidden: task number and evidence kind only.
    title.textContent = state.practice && !state.sim ? (lang === 'en' ? 'Catheter recording: for an atrial focus it appears here after your answer.' : 'Kateter kaydı: atriyal odakta, yanıttan sonra burada görünür.') : ap ? apTitle() : task ? taskPanel.title(lang) : origin ? originPanel.stripTitle(lang) : pvi ? pviPanel.stripTitle(lang) : pharma ? pharmaPanel.stripTitle(lang) : state.sim ? `${caseText.name}: ${simName}` : revealed ? (!clipTitle || clipTitle.startsWith(caseText.name) ? clipTitle || caseText.name : `${caseText.name}: ${clipTitle}`) : t[recording?.maneuver === 'a-extra' ? 'extrastimulusTitle' : 'neutralTitle'];
    simPanel.setCase(state.caseId);
    simPanel.element.hidden = state.section !== 'maneuver' || !simPanel.supports(state.caseId);
    pacingPanel.setCase(state.caseId);
    pacingPanel.element.hidden = state.section !== 'maneuver' || !pacingPanel.supports(state.caseId);
    pharmaPanel.setCase(state.caseId);
    pharmaPanel.element.hidden = state.section !== 'maneuver' || !pharmaPanel.supports(state.caseId);
    pharmaPanel.setActive(pharma && state.sim === pharmaPanel.getRecording());
    // Each panel shows its result only while its own recording is on the strip.
    simPanel.setActive(Boolean(state.sim) && state.sim === simPanel.getLast());
    pacingPanel.setActive(Boolean(state.sim) && state.sim === pacingPanel.getLast());
    // The PVI exercise owns the Treatment tab of its case; its lesion map takes clicks only there.
    pviPanel.element.hidden = !(state.section === 'treatment' && pviPanel.supports(state.caseId));
    pviPanel.setVisible(!pviPanel.element.hidden);
    apPanel.element.hidden = state.section !== 'treatment' || !state.caseId.startsWith('ap-');
    apPanel.render();
    // The laboratory column takes room only when a laboratory is shown.
    lessonBody.setAttribute('data-labs', String(labPanels.some((p) => !p.element.hidden)));
    atGuide.element.hidden = !['focal-at', 'at-parahisian', 'flutter-cti'].includes(state.caseId);
    atGuide.render();
    // The two exercises live in the SVT and PAC / PVC tabs (practice views), not in the Diagnosis case list.
    taskPanel.element.hidden = state.practice !== 'svt';
    originPanel.element.hidden = state.practice !== 'ves';
    if (state.practice === 'svt') taskPanel.element.open = true;
    if (state.practice === 'ves') originPanel.element.open = true;
    practiceBar.hidden = !state.practice;
    practiceBack.textContent = state.practice === 'ves' ? `← ${VES_TEXT[lang].tab}` : `← ${SVT_DX_TEXT[lang].tab}`;
    caseRow.hidden = Boolean(state.practice);
    row.hidden = Boolean(state.practice);
    // No recording yet in a practice view (a PVC question): the exercise takes the whole width.
    const noStrip = Boolean(state.practice) && !state.sim;
    stripCol.hidden = noStrip;
    lessonBox.setAttribute('data-side-only', String(noStrip));
    renderLessonList();
    if (!originPanel.element.hidden) originPanel.draw();
    taskPanel.setActive(task && taskPanel.owns(state.sim));
    evidenceBtn.hidden = !diagnosis || task || origin || Boolean(state.practice);
    evidenceBtn.textContent = state.evidence ? t.evidenceHide : t.evidenceShow;
    text.textContent = state.sim ? '' : clipText ? (diagnosis ? (state.evidence ? clipText.evidence : clipText.neutral) : clipText.text ?? clipText.evidence) : '';
    text.textContent += !state.sim && diagnosis && !state.evidence ? ` ${t[recording?.maneuver === 'a-extra' ? 'extrastimulusPrompt' : 'neutralPrompt']}` : '';
    text.hidden = !text.textContent;
    // Measurements come from the events themselves.
    measures.textContent = recording && recording.calipers.length
      ? `${t.measures}: ${recording.calipers.map((c) => `${c.label} ${measure(recording, c)} ms`).join(' · ')}`
      : '';
    measures.hidden = !measures.textContent;
    // Maneuver card and validity.
    const maneuver = revealed && recording?.maneuver && EP_MANEUVERS[recording.maneuver];
    card.replaceChildren();
    if (maneuver) {
      const m = pick(maneuver, lang);
      for (const key of ['goal', 'precondition', 'expected', 'inference', 'pitfall']) {
        const dt = el('dt');
        dt.textContent = t.maneuverFields[key];
        const dd = el('dd');
        dd.textContent = m[key];
        card.append(dt, dd);
      }
    }
    card.hidden = !maneuver;
    result.textContent = revealed && recording?.result && !state.sim ? `${maneuver ? pick(maneuver, lang).name : ''}: ${t.results[recording.result]}` : '';
    result.hidden = !result.textContent;
    result.dataset.result = recording?.result || '';
    // The anatomical zone (and the schematic zone) stays hidden while the diagnosis is neutral.
    const taskZone = () => (taskPanel.isAnswered() ? EP_CASES.find((c) => c.id === state.sim.caseId)?.pathwayZone || null : null);
    // A pacing-laboratory comparison substrate names its own zone, once the route question is answered.
    const variantZone = state.sim?.lab === 'pacing' && state.sim.choices.variant !== state.sim.caseId ? pacingPanel.getScene()?.zone ?? null : undefined;
    const zoneId = variantZone !== undefined ? variantZone : task ? taskZone() : origin || state.origin || pharma || ap ? null : revealed ? currentCase()?.pathwayZone : null;
    const zoneText = zoneId && EP_ZONE_TEXT[zoneId];
    zoneLine.textContent = zoneText ? `${lang === 'en' ? 'Zone' : 'Zon'}: ${pick(zoneText, lang).name}. ${pick(zoneText, lang).risk}` : '';
    zoneLine.hidden = !zoneLine.textContent;
    const halo = Boolean(recording && (recording.catheters || []).includes('halo'));
    // A pacing laboratory recording shows its conduction routes only once the learner answered.
    const pacing = state.sim?.lab === 'pacing' ? pacingPanel.getScene() : null;
    const circuit = state.sim?.lab === 'pacing' ? pacing?.circuit || null : revealed ? recording?.circuit || null : null;
    const originMark = diagnosis && state.origin ? originPanel.getScene()?.origin || null : null;
    schematic.update({ zone: zoneId && EP_ZONE_TEXT[zoneId] ? zoneId : null, halo: Boolean(zoneId) && halo, circuit, paths: pacing?.paths || [], origin: originMark }, lang);
    const nodalPreset = ap || origin || state.origin || pharma ? null
      : task ? (taskPanel.isAnswered() ? nodalPresetFor({ caseId: state.sim?.caseId }) : null)
        : !revealed ? null
          : variantZone !== undefined ? (variantZone ? nodalPresetFor({ caseId: state.sim?.choices?.variant }) : null)
            : nodalPresetFor({ id: state.sim ? '' : state.clipId, caseId: state.caseId, mechanism: currentCase()?.mechanism, maneuver: recording?.maneuver, variant: state.sim?.choices?.variant });
    nodalSchematic.update(nodalPreset, lang);
    // Annotated comparison card (focal AT against AVNRT/AVRT, antidromic AVRT against VT).
    const cmp = revealed && !state.sim && EP_COMPARE[state.clipId];
    compareBox.replaceChildren();
    if (cmp) {
      const c = pick(cmp, lang);
      const head = el('p', 'ep-compare-title');
      head.textContent = c.title;
      const table = el('table');
      const tr = (cells, tag) => { const row = el('tr'); for (const cell of cells) { const td = el(tag); td.textContent = cell; row.append(td); } return row; };
      table.append(tr(c.head, 'th'), ...c.rows.map((r) => tr(r, 'td')));
      compareBox.append(head, table);
    }
    compareBox.hidden = !cmp;
    // Atrial activation sequence of a tachycardia beat, once the evidence is open.
    const seq = diagnosis && state.evidence && !task && !origin && recording && !recording.maneuver ? activationSequence(recording, 1) : [];
    mapBox.hidden = seq.length < 3;
    if (!mapBox.hidden) {
      mapTitle.textContent = lang === 'en' ? 'Atrial activation sequence (schematic channel map, not an electroanatomical map)' : 'Atriyal aktivasyon dizisi (şematik kanal haritası, elektroanatomik harita değil)';
      mapCanvas.setAttribute('aria-label', seq.map((r) => `${r.label} ${r.rel} ms`).join(', '));
      drawActivationMap(mapCanvas, seq, { lang });
    }
    compare.textContent = diagnosis && CS_OSTIUM_COMPARISON.includes(state.clipId) ? t.csCompare : '';
    compare.hidden = !compare.textContent;
    endpoint.textContent = state.section === 'treatment' ? `${t.endpointLabel}: ${caseText.endpoint}` : '';
    endpoint.hidden = !endpoint.textContent;
    renderSources(currentCase()?.citations || []);
    schematic.element.hidden = sources.hidden = ap;
    canvas.setAttribute('aria-label', `${lang === 'en' ? 'Electrogram strip' : 'Elektrogram şeridi'}: ${title.textContent}`);
    if (ap) {
      for (const node of [schematic.element, zoneLine, mapBox, card, compare, endpoint, sources]) node.hidden = true;
    }
    renderView();
  }

  /** Show a lesson section or an independent laboratory/workbook tab. */
  // Strip of each practice view, kept while the learner visits other tabs.
  const practiceSims = { svt: null, ves: null };
  function showView(id) {
    if (!EP_VIEWS.includes(id)) return;
    const practice = id === 'svt-practice' ? 'svt' : id === 'ves-practice' ? 'ves' : null;
    const wasPractice = state.practice;
    if (wasPractice && wasPractice !== practice) {
      practiceSims[wasPractice] = state.sim;
      Object.assign(state, { practice: null, sim: null, origin: false });
    }
    view.waves = readFlag('waves');   // the live monitor may have changed the shared choices
    view.ladder = readFlag('ladder');
    view.links = readFlag('links');
    const wasLab = state.live || state.mapping || state.pacemap || state.substrate || state.mapbasics || state.afmap || state.basics || state.recording || state.conduction || state.eam3d || state.stdeps || state.svt || state.wct || state.wpw || state.apSignals || state.ves;
    state.live = id === 'live';
    state.mapping = id === 'mapping';
    state.pacemap = id === 'pacemap';
    state.substrate = id === 'substrate';
    state.mapbasics = id === 'mapbasics';
    state.afmap = id === 'afmap';
    state.basics = id === 'basics';
    state.recording = id === 'recording';
    state.conduction = id === 'conduction';
    state.eam3d = id === 'eam3d';
    state.stdeps = id === 'stdeps';
    state.svt = id === 'svt';
    state.wct = id === 'wct';
    state.wpw = id === 'wpw';
    state.apSignals = id === 'ap-signals';
    state.ves = id === 'ves';
    const lab = state.live || state.mapping || state.pacemap || state.substrate || state.mapbasics || state.afmap || state.basics || state.recording || state.conduction || state.eam3d || state.stdeps || state.svt || state.wct || state.wpw || state.apSignals || state.ves;
    if (practice) {
      // A practice view is the Diagnosis strip with one exercise: resume it, or start one.
      setSection('diagnosis');
      if (state.practice !== practice) {
        state.practice = practice;
        const saved = practiceSims[practice];
        Object.assign(state, { sim: saved, origin: practice === 'ves' && Boolean(saved), evidence: false });
        if (!saved) { if (practice === 'svt') taskPanel.start(); else originPanel.show(); }
      }
      render();
      return;
    }
    if (!lab) setSection(id);
    if (lab || wasLab || wasPractice) render();
  }
  const currentView = () => (state.live ? 'live' : state.mapping ? 'mapping' : state.pacemap ? 'pacemap' : state.substrate ? 'substrate' : state.mapbasics ? 'mapbasics' : state.afmap ? 'afmap' : state.basics ? 'basics' : state.recording ? 'recording' : state.conduction ? 'conduction' : state.eam3d ? 'eam3d' : state.stdeps ? 'stdeps' : state.svt ? 'svt' : state.wct ? 'wct' : state.wpw ? 'wpw' : state.apSignals ? 'ap-signals' : state.ves ? 'ves' : state.practice ? `${state.practice}-practice` : state.section);
  const notifySection = () => { if (typeof onSection === 'function') onSection(currentView()); };

  if (EP_SECTIONS.includes(initial) && initial !== state.section) setSection(initial);
  state.live = initial === 'live';
  state.mapping = initial === 'mapping';
  state.pacemap = initial === 'pacemap';
  state.substrate = initial === 'substrate';
  state.mapbasics = initial === 'mapbasics';
  state.afmap = initial === 'afmap';
  state.basics = initial === 'basics';
  state.recording = initial === 'recording';
  state.conduction = initial === 'conduction';
  state.eam3d = initial === 'eam3d';
  state.stdeps = initial === 'stdeps';
  state.svt = initial === 'svt';
  state.wct = initial === 'wct';
  state.wpw = initial === 'wpw';
  state.apSignals = initial === 'ap-signals';
  state.ves = initial === 'ves';
  if (String(initial).endsWith('-practice')) showView(initial); else render();
  return {
    element: root,
    /** Open a clip by id (lesson steps use the legacy scenario ids). */
    setScenario: setClip,
    openLesson: setClip,
    getScenario: () => state.clipId,
    getState: () => ({ section: state.section, caseId: state.caseId, clipId: state.clipId, evidence: state.evidence, live: state.live }),
    showView,
    openEam3d,
    getActiveView: currentView,
    schematic,
    nodalSchematic,
    live: livePanel,
    mapping: mappingPanel,
    pacemap: paceMapPanel,
    substrate: substratePanel,
    mapbasics: mapBasicsPanel,
    afmap: afMapPanel,
    basics: basicsPanel,
    recording: recordingPanel,
    conduction: conductionPanel,
    eam3d: eam3dPanel,
    stdeps: stdEpsPanel,
    svt: svtPanel,
    wct: wctPanel,
    wpw: wpwPanel,
    ves: vesPanel,
    /** View state (channels shown, zoom, pan, inspection cursor) and the delivered maneuver, if any. */
    getView: () => ({ channels: current() ? visibleChannels(current()) : [], zoom: view.zoom, pan: view.pan, cursorMs: view.cursorMs, caliper: view.caliperOn ? { ...view.caliper } : null, waves: view.waves, ladder: view.ladder && !ladderLocked(), links: view.links, sim: state.sim ? state.sim.choices : null }),
    getRecording: () => current(),
    sim: simPanel,
    task: taskPanel,
    origin: originPanel,
    pacing: pacingPanel,
    pvi: pviPanel,
    pharma: pharmaPanel,
    fullscreen: () => fullscreen(),
    /** Zone of the active case; null while the diagnosis view is still neutral. */
    getZone: () => (['pharma', 'ap-ablation'].includes(state.sim?.lab) || (state.section === 'diagnosis' && !state.evidence) ? null : currentCase()?.pathwayZone || null),
    setLanguage(next) {
      lang = next === 'en' ? 'en' : 'tr';
      render();
      taskPanel.render();
      originPanel.render();
      pviPanel.render();
    },
    /** The recording has its own millisecond timeline: the heart clock draws no cursor. */
    draw() { redraw(); },
    show() { root.hidden = false; redraw(); },
    hide() { root.hidden = true; }
  };
}
