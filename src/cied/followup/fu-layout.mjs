/**
 * Static layout of the follow-up console (cied/#/followup): heading, start card, console bar,
 * sweep card, device panel slots, test bar, dialogs. Texts are bound through `bind` so a language
 * switch rewrites them; the panel fills the dynamic parts.
 */
import { h } from './fu-dom.mjs';

export const SPEEDS = Object.freeze([1, 2, 4]);
export const TEST_IDS = Object.freeze([['threshold', 'a'], ['sensing', 'a'], ['threshold', 'v'], ['sensing', 'v']]);

/**
 * @param {Document} doc
 * @param {(node: Element, get: () => string, attr?: string) => Element} bind text binding
 * @param {() => object} t texts of the current language
 * @returns {Record<string, Element|Element[]>} named nodes
 */
export function buildLayout(doc, bind, t) {
  const button = (attrs, get) => bind(h(doc, 'button', { type: 'button', ...attrs }), get);
  const root = h(doc, 'section', { class: 'fu-lab', 'data-fu': '' });
  root.hidden = true;
  const heading = h(doc, 'header', { class: 'fu-heading' }, [
    bind(h(doc, 'h2'), () => t().title), bind(h(doc, 'p'), () => t().intro),
    bind(h(doc, 'p', { class: 'fu-disclaimer', 'data-fu-disclaimer': '' }), () => t().disclaimer)
  ]);

  // Start card: task, goals, random case and the numbered list.
  const goals = h(doc, 'ol', { class: 'fu-goals' });
  const caseList = h(doc, 'div', { class: 'fu-case-list', 'data-fu-case-list': '' });
  const random = button({ class: 'fu-primary', 'data-fu-random': '' }, () => t().random);
  const start = h(doc, 'section', { class: 'fu-card fu-start', 'data-fu-start': '' }, [
    bind(h(doc, 'h3'), () => t().taskTitle), bind(h(doc, 'p'), () => t().task), goals,
    h(doc, 'div', { class: 'fu-actions' }, [random]), bind(h(doc, 'h4'), () => t().list), caseList
  ]);

  // Console bar.
  const caseLabel = h(doc, 'strong', { class: 'fu-case-label', 'data-fu-case-label': '' });
  const vignette = h(doc, 'p', { class: 'fu-vignette', 'data-fu-vignette': '' });
  const interrogate = button({ class: 'fu-primary', 'data-fu-interrogate': '' }, () => t().interrogate);
  const settings = button({ 'data-fu-settings-open': '' }, () => t().settings);
  const end = button({ 'data-fu-end': '' }, () => t().endCheck);
  const back = button({ 'data-fu-back': '' }, () => t().back);
  const emergency = button({ class: 'fu-emergency', 'data-fu-emergency': '' }, () => t().emergency);
  const status = h(doc, 'p', { class: 'fu-status', 'data-fu-status': '', 'aria-live': 'polite' });
  const bar = h(doc, 'div', { class: 'fu-bar-row' }, [h(doc, 'div', { class: 'fu-case-head' }, [caseLabel, vignette]), h(doc, 'div', { class: 'fu-actions' }, [interrogate, settings, end, back, emergency])]);

  // Sweep card.
  const canvas = h(doc, 'canvas', { class: 'fu-sweep', 'data-fu-sweep': '', role: 'img' });
  const freeze = button({ 'data-fu-freeze': '', 'aria-pressed': 'false' }, () => t().freeze);
  const pause = button({ 'data-fu-pause': '', 'aria-pressed': 'false' }, () => t().pause);
  const speedButtons = SPEEDS.map((x) => h(doc, 'button', { type: 'button', 'data-fu-speed': x, 'aria-pressed': String(x === 1), text: `x${x}` }));
  const speedGroup = h(doc, 'div', { class: 'fu-segment', role: 'group' }, speedButtons);
  const sweepCard = h(doc, 'section', { class: 'fu-card fu-sweep-card' }, [canvas, h(doc, 'div', { class: 'fu-actions' }, [freeze, pause, bind(h(doc, 'span', { class: 'fu-note' }), () => t().speed), speedGroup])]);

  // Tests.
  const testButtons = TEST_IDS.map(([kind, ch]) => h(doc, 'button', { type: 'button', 'data-fu-test': `${kind}-${ch}` }));
  const stop = button({ class: 'fu-stop', 'data-fu-stop': '' }, () => t().stop);
  const running = h(doc, 'p', { class: 'fu-running', 'data-fu-running': '', 'aria-live': 'polite' });
  const pauseText = h(doc, 'p', { class: 'fu-note', 'data-fu-pause-text': '' });
  const results = h(doc, 'div', { 'data-fu-results-slot': '' });
  const tests = h(doc, 'section', { class: 'fu-card fu-tests', 'data-fu-tests': '' }, [bind(h(doc, 'h3'), () => t().tests), h(doc, 'div', { class: 'fu-actions' }, [...testButtons, stop]), running, pauseText, results]);

  const panels = h(doc, 'div', { class: 'fu-grid', 'data-fu-device': '' });
  const consoleEl = h(doc, 'div', { class: 'fu-console', 'data-fu-console': '' }, [bar, status, sweepCard, tests, panels]);
  consoleEl.hidden = true;
  const endDialog = h(doc, 'div', { class: 'fu-dialog fu-end', role: 'dialog', 'aria-modal': 'false', 'data-fu-endcheck': '' });
  endDialog.hidden = true;
  const reveal = h(doc, 'section', { class: 'fu-card fu-reveal', 'data-fu-reveal': '', 'aria-live': 'polite' });
  reveal.hidden = true;
  root.append(heading, start, consoleEl, endDialog, reveal);
  return { root, goals, caseList, random, start, caseLabel, vignette, interrogate, settings, end, back, emergency, status, canvas, freeze, pause, speedButtons, speedGroup,
    testButtons, stop, running, pauseText, results, tests, panels, console: consoleEl, endDialog, reveal };
}
