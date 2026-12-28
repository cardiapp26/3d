import { course } from './pathophysiology/valve-findings.js';
import { examFindings } from './valve-links.js';
import { createAcuteValves } from './exam-acute-valves.js';
import { BODY_TEXT, createBodyMap } from './exam-body-map.js';
import { createGuidePanel } from './exam-guide-panel.js';
import { linksFor } from './exam-lesion-links.js';
import { createNeckFigure, venousModel } from './exam-neck-card.js';
import { createExamPanel } from './exam-panel.js';
import { createJvpPanel } from './jvp-panel.js';
import { JVP_TEXT } from './jvp-content.js';

// Glue between the lesson UI, the 3D auscultation markers and the physical
// examination panels as four sub-tabs: auscultation, maneuvers (both on the
// auscultation panel), the jugular venous pulse and the bedside body map. Built the first time the mode is entered; lesson steps pick the
// finding, the maneuver and the auscultation area, or (`jvp`) the venous
// pattern, the breathing phase and a wave.

/**
 * @param {{ heart: object, mount: HTMLElement, getLang: () => 'tr'|'en', onArea?: (areaId: string) => void,
 *   onOpenCath?: (hemoScenario: string) => void }} deps
 *   onOpenCath: the JVP scenario's catheterization case is requested.
 */
const CROSSLINK_TEXT = Object.freeze({
  tr: 'Hemodinamide aynı lezyon: kateter basınç eğrileri →',
  en: 'The same lesion in Hemodynamics: catheter pressure tracings →'
});

export function createExamMode({ heart, mount, getLang, onArea, onView, onOpenCath }) {
  let panel = null, jvp = null, tabs = null, acute = null, figure = null, bodyMap = null, guide = null;
  let mechanismLink, mechanismText;
  let jvpLesion = null, figureKey = '', quizzing = false, concealed = false, crosslink = null, markerKey = null;
  let active = false, view = 'auscultation';
  const sections = {};

  function ensurePanel() {
    if (panel) return panel;
    tabs = document.createElement('div');
    tabs.className = 'exam-subtabs';
    tabs.setAttribute('role', 'tablist');
    for (const id of ['auscultation', 'maneuvers', 'jvp', 'bedside']) {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.setAttribute('role', 'tab');
      tab.dataset.examView = id;
      tab.addEventListener('click', () => { showView(id); onView?.(id); });
      tabs.append(tab);
    }
    for (const id of ['auscultation', 'acute', 'jvp', 'bedside']) {
      sections[id] = document.createElement('div');
      sections[id].className = `exam-view exam-view-${id}`;
    }
    const guideMount = document.createElement('div');
    guideMount.className = 'exam-guide-mount';
    mount.append(guideMount, tabs, sections.auscultation, sections.acute, sections.jvp, sections.bedside);
    panel = createExamPanel(sections.auscultation, {
      lang: getLang(),
      getCycleState: () => heart.getCycleState(),
      onAreaFocus(areaId) {
        heart.highlightAuscultation(areaId);
        onArea?.(areaId);
      },
      onFindingChange(lesionId) { syncJvp(lesionId); syncMarkers(); },
      onOpenJvp() { showView('jvp'); onView?.('jvp'); }
    });
    // The acute valvular emergencies comparison sits under the auscultation tab; a row opens its finding.
    acute = createAcuteValves(sections.acute, {
      lang: getLang(),
      getCycleState: () => heart.getCycleState(),
      onSelect(findingId) {
        if (!panel.setFinding(findingId)) return;
        syncJvp(findingId);
        syncMarkers();
        heart.highlightAuscultation(panel.getArea());
        onArea?.(panel.getArea());
      },
      onPlay: () => panel.setAudioEnabled(false)
    });
    // One sound at a time: turning on the panel's sound stops a playing row.
    panel.element.addEventListener('change', event => { if (event.target.closest('.exam-audio')?.querySelector('input')?.checked) acute.stopAudio(); });
    // The reclined patient above the JVP graph shows the same venous curve as a moving column.
    figure = createNeckFigure(sections.jvp, { lang: getLang() });
    jvp = createJvpPanel(sections.jvp, {
      getLang,
      getCycleState: () => heart.getCycleState(),
      onSeek: (phase, options) => heart.seekCycle(phase, options),
      onFreeze: frozen => heart.setBeating(!frozen),
      onSlow: slow => heart.setCycleSpeed(slow ? 0.35 : 1),
      onOpenCath
    });
    bodyMap = createBodyMap(sections.bedside, {
      lang: getLang(),
      onLesion(findingId) { if (panel.setFinding(findingId)) syncJvp(findingId); drawBodyMap(); },
      onChest() { showView('auscultation'); onView?.('auscultation'); }
    });
    // A lesion with its own catheterization scenario opens that case in the hemodynamics module.
    crosslink = document.createElement('button');
    crosslink.type = 'button';
    crosslink.className = 'exam-neck-open exam-crosslink';
    crosslink.hidden = true;
    crosslink.addEventListener('click', () => { const link = linksFor(panel.getFinding()); if (link.exact) onOpenCath?.(link.hemoScenario); });
    mechanismLink=document.createElement('a');
    mechanismLink.className='exam-neck-open exam-mechanism';
    mechanismLink.hidden=true;
    mechanismText=document.createElement('p');
    mechanismText.className='exam-mechanism-note';
    mechanismText.hidden=true;
    sections.auscultation.append(mechanismText,mechanismLink,crosslink);
    guide = createGuidePanel(guideMount, {
      lang: getLang(), getLesion: () => panel.getFinding(), onStep: applyTourStep, onMode: applyStudyMode, onCase: applyQuizCase
    });
    showView(view);
    return panel;
  }

  /** A new lesion opens its own venous pattern in the JVP tab (exam-lesion-links.js). */
  function syncJvp(lesionId) {
    if (!jvp || lesionId === jvpLesion || quizzing) return;
    jvpLesion = lesionId;
    jvp.apply({ scenario: linksFor(lesionId).jvpScenario });
    guide?.setLesion(lesionId);
  }

  /**
   * Test yourself hides what names the lesion: the JVP tab (its pattern list), the acute valve
   * comparison, and in the panels the list, the card and the response table (exam-panel.js setConcealed).
   */
  function applyStudyMode(mode) {
    quizzing = mode === 'quiz';
    mount.classList.toggle('is-quiz', quizzing);
    tabs.querySelector('[data-exam-view=jvp]').hidden = quizzing;
    if (quizzing && view === 'jvp') showView('auscultation');
    if (!quizzing) { concealed = false; panel.setConcealed(false); syncJvp(panel.getFinding()); }
    showView(view);
    syncMarkers();
  }

  /** A quiz case: the panels play the lesion from a neutral start, hidden until the answer. */
  function applyQuizCase(lesionId, { concealed: hide }) {
    if (!lesionId) return;
    concealed = hide;
    panel.setConcealed(concealed);
    if (concealed) {
      panel.setFinding(lesionId);
      panel.setManeuver('rest', { autoplay: false });
      panel.setArea('erb');
      panel.setPiece('diaphragm');
      panel.setPosition('supine');
      panel.setRespiration('normal');
      heart.highlightAuscultation(view === 'bedside' ? null : 'erb');
    }
    panel.draw(heart.getCycleState());
    syncMarkers();
    drawBodyMap();
  }

  /** A step of the guided tour (exam-tour.js): the panels take its lesion, tab, site, chest piece, position, breathing and maneuver. */
  function applyTourStep(step) {
    const { input } = step;
    if (panel.getFinding() !== input.lesionId && panel.setFinding(input.lesionId)) syncJvp(input.lesionId);
    showView(step.view);
    panel.setManeuver(input.maneuverId, { autoplay: false });
    panel.setArea(input.areaId);
    panel.setPiece(input.piece);
    panel.setPosition(input.position);
    panel.setRespiration(input.respiration);
    syncMarkers();
    if (step.view === 'bedside') { bodyMap.setStation(step.station); drawBodyMap(); return; }
    heart.highlightAuscultation(panel.getArea());
    panel.draw(heart.getCycleState());
  }

  /** Move the reclined patient's venous column: the single beat curve, or the strip's pressure at its clock. */
  function drawFigure(state) {
    const js = jvp.getState(), strip = jvp.getStrip();
    const key = `${js.scenario}|${js.respiration}`;
    if (key !== figureKey) { figureKey = key; figure.set(venousModel(js)); }
    figure.draw(state, strip ? { pressure: strip.pressure?.(js.t) } : undefined);
  }

  /**
   * The 3D markers and the catheterization link follow the examination state: the markers show the
   * relative loudness of the murmur at each site. Both go neutral while a quiz case is hidden.
   */
  function syncMarkers() {
    const st = panel?.getState(), lang = getLang();
    const key = concealed ? `hidden|${lang}` : st;
    if (!st || !crosslink || (key === markerKey && crosslink.lang === lang)) return;
    markerKey = key;
    const shown = !concealed && st.murmur.grade > 0;
    heart.setAuscultationLoudness(shown ? st.areaGain : null);
    const match=Object.entries(examFindings).find(([,finding])=>finding===st.input.lesionId);
    mechanismLink.hidden=mechanismText.hidden=concealed || !match;
    mechanismText.textContent='';
    mechanismLink.removeAttribute('href');
    if(!mechanismLink.hidden){
      const details=course[match[0]];
      const i=lang==='en'?1:0;
      mechanismText.textContent=details[i]+' '+details[i+2];
      mechanismLink.href='../pathophysiology/?lang='+lang+'&valve='+match[0]+'#valvular-heart-disease';
      mechanismLink.textContent=lang==='en'?'Why this finding? Cause and course':'Bu bulgu neden oluşur? Neden ve seyir';
    }
    crosslink.lang = lang;
    crosslink.hidden = concealed || !onOpenCath || !linksFor(st.input.lesionId).exact;
    crosslink.textContent = CROSSLINK_TEXT[lang === 'en' ? 'en' : 'tr'];
  }

  /** The body map shows the lesion the auscultation panel holds. */
  function drawBodyMap() {
    bodyMap?.update(panel.getState(), getLang(), { concealed });
  }

  function showView(id) {
    view = id;
    if (!tabs) return;
    const lang = getLang() === 'en' ? 'en' : 'tr';
    for (const tab of tabs.children) {
      const on = tab.dataset.examView === id;
      const key = tab.dataset.examView;
      tab.textContent = key === 'bedside' ? BODY_TEXT[lang].tab : JVP_TEXT[lang][key === 'jvp' ? 'tab' : key];
      tab.setAttribute('aria-selected', String(on));
    }
    sections.auscultation.hidden = id === 'jvp' || id === 'bedside';
    sections.bedside.hidden = id !== 'bedside';
    sections.jvp.hidden = id !== 'jvp';
    sections.acute.hidden = id !== 'auscultation' || quizzing;
    if (id !== 'auscultation') acute?.stopAudio();
    if (id === 'auscultation' || id === 'maneuvers') panel?.setSection(id);
    if (id === 'bedside') { panel?.setAudioEnabled?.(false); heart.highlightAuscultation(null); drawBodyMap(); }
    if (id === 'jvp') { panel?.setAudioEnabled?.(false); heart.highlightAuscultation(null); jvp.draw(heart.getCycleState()); drawFigure(heart.getCycleState()); }
    else jvp?.pause();
  }

  return {
    enter() {
      active = true;
      ensurePanel();
      mount.hidden = false;
    },
    exit() {
      active = false;
      mount.hidden = true;
      panel?.setAudioEnabled?.(false);
      acute?.stopAudio();
      jvp?.reset();
      heart.highlightAuscultation(null);
      heart.setAuscultationLoudness(null);
      markerKey = null;
    },
    /**
     * Apply a lesson step: { finding, maneuver, area, title } or { jvp: { view, scenario, respiration, wave, response, peep, atrialRate } }.
     * `section` is the lesson section's panel tab ('auscultation' | 'maneuvers').
     */
    applyStep(step, section) {
      const p = ensurePanel();
      // A lesson step would name or change the hidden lesion: the quiz ends first.
      if (quizzing) guide.setMode('free');
      if (step.jvp) {
        showView('jvp');
        jvp.apply(step.jvp);
        return;
      }
      if (section === 'bedside') {
        if (step.finding && p.setFinding(step.finding)) syncJvp(step.finding);
        showView('bedside');
        if (step.station) bodyMap.setStation(step.station);
        return;
      }
      showView(section === 'maneuvers' ? 'maneuvers' : 'auscultation');
      if (step.finding && p.setFinding(step.finding)) syncJvp(step.finding);
      if (step.maneuver) p.setManeuver(step.maneuver, { autoplay: false });
      if (step.area) p.setArea(step.area);
      // The 3D focus follows the panel: the step's area, else the finding's own area.
      heart.highlightAuscultation(p.getArea());
      p.setHint(step.title || '');
      p.draw(heart.getCycleState());
      syncMarkers();
    },
    /** A 3D auscultation marker was picked (pickId `ausc-<area>`). */
    focusArea(areaId) {
      if (!panel) return;
      if (view === 'jvp') showView('auscultation');
      panel.setArea(areaId);
      heart.highlightAuscultation(areaId);
    },
    tick(state) {
      if (!active || !panel) return;
      if (view === 'jvp') { jvp.draw(state); drawFigure(state); return; }
      if (view === 'bedside') { drawBodyMap(); return; }
      panel.draw(state);
      syncMarkers();
      if (view === 'auscultation') { acute.setActive(panel.getFinding()); acute.draw(state); }
    },
    setLanguage(lang) {
      panel?.setLanguage(lang);
      acute?.setLanguage(lang);
      jvp?.setLanguage(lang);
      figure?.setLanguage(lang);
      guide?.setLanguage(lang);
      if (panel) syncMarkers();
      drawBodyMap();
      showView(view);
    },
    getView: () => view,
    getJvp: () => jvp,
    getBodyMap: () => bodyMap,
    getGuide: () => guide,
    getAcute: () => acute,
    isActive: () => active
  };
}
