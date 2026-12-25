import { createAcuteValves } from './exam-acute-valves.js';
import { BODY_TEXT, createBodyMap } from './exam-body-map.js';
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
export function createExamMode({ heart, mount, getLang, onArea, onView, onOpenCath }) {
  let panel = null, jvp = null, tabs = null, acute = null, figure = null, bodyMap = null;
  let jvpLesion = null, figureKey = '';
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
    mount.append(tabs, sections.auscultation, sections.acute, sections.jvp, sections.bedside);
    panel = createExamPanel(sections.auscultation, {
      lang: getLang(),
      getCycleState: () => heart.getCycleState(),
      onAreaFocus(areaId) {
        heart.highlightAuscultation(areaId);
        onArea?.(areaId);
      },
      onFindingChange: syncJvp,
      onOpenJvp() { showView('jvp'); onView?.('jvp'); }
    });
    // The acute valvular emergencies comparison sits under the auscultation tab; a row opens its finding.
    acute = createAcuteValves(sections.acute, {
      lang: getLang(),
      getCycleState: () => heart.getCycleState(),
      onSelect(findingId) {
        if (!panel.setFinding(findingId)) return;
        syncJvp(findingId);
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
    showView(view);
    return panel;
  }

  /** A new lesion opens its own venous pattern in the JVP tab (exam-lesion-links.js). */
  function syncJvp(lesionId) {
    if (!jvp || lesionId === jvpLesion) return;
    jvpLesion = lesionId;
    jvp.apply({ scenario: linksFor(lesionId).jvpScenario });
  }

  /** Move the reclined patient's venous column: the single beat curve, or the strip's pressure at its clock. */
  function drawFigure(state) {
    const js = jvp.getState(), strip = jvp.getStrip();
    const key = `${js.scenario}|${js.respiration}`;
    if (key !== figureKey) { figureKey = key; figure.set(venousModel(js)); }
    figure.draw(state, strip ? { pressure: strip.pressure?.(js.t) } : undefined);
  }

  /** The body map shows the lesion the auscultation panel holds. */
  function drawBodyMap() {
    bodyMap?.update(panel.getState(), getLang());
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
    sections.acute.hidden = id !== 'auscultation';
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
    },
    /**
     * Apply a lesson step: { finding, maneuver, area, title } or { jvp: { view, scenario, respiration, wave, response, peep, atrialRate } }.
     * `section` is the lesson section's panel tab ('auscultation' | 'maneuvers').
     */
    applyStep(step, section) {
      const p = ensurePanel();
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
      if (view === 'auscultation') { acute.setActive(panel.getFinding()); acute.draw(state); }
    },
    setLanguage(lang) {
      panel?.setLanguage(lang);
      acute?.setLanguage(lang);
      jvp?.setLanguage(lang);
      figure?.setLanguage(lang);
      drawBodyMap();
      showView(view);
    },
    getView: () => view,
    getJvp: () => jvp,
    getBodyMap: () => bodyMap,
    getAcute: () => acute,
    isActive: () => active
  };
}
