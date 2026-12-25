// Markup of the status bar, the view bar of the selected pane and the end screen.
// HTML builders (strings), no state.

import { QUICK_ANGIO } from './quick-descriptor.js';
import { TERRITORIES, accuracyPct } from './quick-session.js';
import { angleLabel } from '../virtual/virtual-camera.js';
import { viewsOfSystem } from '../angio-data.js';
import { esc } from './quick-view-answer.js';

const pressed = on => `aria-pressed="${on ? 'true' : 'false'}"`;
const formatScore = n => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/**
 * Status bar: level switch, round counter, score, streak, injected system.
 * @param {{session:object, system:string, tx:object}} input
 * @returns {string}
 */
export function barHtml({ session, system, tx }) {
  const levels = QUICK_ANGIO.levels.map(id => `<button type="button" class="qa-seg-btn" data-qa-key="level:${id}" data-qa-level="${id}" ${pressed(session.level === id)}>${esc(tx.levels[id])}</button>`).join('');
  const daily = session.daily ? `<span class="qa-tag">${esc(tx.daily)}</span>` : '';
  return `
    <div class="qa-bar-group" role="group" aria-label="${esc(tx.level)}"><span class="qa-label">${esc(tx.level)}</span><div class="qa-seg">${levels}</div>${daily}</div>
    <div class="qa-bar-group">
      <strong class="qa-round">${esc(tx.round(Math.min(session.index + 1, session.length), session.length))}</strong>
      <span>${esc(tx.score)} <strong data-qa-score>${esc(formatScore(session.score))}</strong></span>
      <span>${esc(tx.streak)} <strong data-qa-streak>${session.streak}</strong></span>
    </div>
    <div class="qa-bar-group"><span class="qa-system" data-qa-system="${system}">${esc(tx.systems[system])}</span></div>`;
}

/** Caption of a pane (the selection button). */
export function paneCaption({ index, angles, selected, tx }) {
  const name = tx.paneName(index);
  return { text: tx.paneLabel(name, angleLabel(angles.alpha, angles.beta)), pressed: selected, name };
}

/**
 * View bar of the selected pane: standard projections, back to the suggested view, inject.
 * @param {{system:string, selected:number, angles:{alpha:number, beta:number}, suggested:{alpha:number, beta:number}, tx:object}} input
 * @returns {string}
 */
export function viewBarHtml({ system, selected, angles, suggested, tx }) {
  const same = (a, b) => a.alpha === b.alpha && a.beta === b.beta;
  const buttons = viewsOfSystem(system).map(v => `<button type="button" class="qa-chip" data-qa-key="view:${v.id}" data-qa-view="${esc(v.id)}" ${pressed(same(v, angles))} title="${esc(v.name)}">${esc(v.short)}</button>`).join('');
  return `
    <span class="qa-label">${esc(tx.viewsTitle(selected))}</span>
    <div class="qa-chips" role="group" aria-label="${esc(tx.viewsTitle(selected))}">${buttons}</div>
    <button type="button" class="qa-chip" data-qa-key="suggested" data-qa-act="suggested"${same(suggested, angles) ? ' disabled' : ''}>${esc(tx.suggested)}</button>
    <button type="button" class="qa-chip" data-qa-key="inject" data-qa-act="inject">${esc(tx.inject)}</button>`;
}

/**
 * End screen.
 * @param {{session:object, tally:Record<string, {hits:number, total:number}>, stats:object, tx:object}} input
 * @returns {string}
 */
export function endHtml({ session, tally, stats, tx }) {
  const rows = TERRITORIES.map(t => {
    const { hits, total } = tally[t];
    const pct = total ? `${Math.round((hits / total) * 100)} %` : '–';
    return `<tr><th scope="row">${esc(tx.territories[t])}</th><td>${hits} / ${total}</td><td>${pct}</td></tr>`;
  }).join('');
  const t = stats.totals;
  return `
    <h2 tabindex="-1" data-qa-end-title>${esc(tx.endTitle)}</h2>
    <p class="qa-end-score">${esc(tx.endScore(formatScore(session.score), session.length))} · ${esc(tx.accuracy)} ${accuracyPct(session)} %</p>
    <h3>${esc(tx.byTerritory)}</h3>
    <table class="qa-table"><tbody>${rows}</tbody></table>
    <ul class="qa-end-list">
      <li>${esc(tx.bestStreakSession)}: <strong>${session.bestStreak}</strong></li>
      <li>${esc(tx.bestStreakAll)}: <strong>${stats.bestStreak}</strong></li>
      <li>${esc(tx.totals)}: ${esc(tx.totalsText(t.rounds, t.correct, t.partly, t.wrong))}</li>
    </ul>
    <button type="button" class="qa-check" data-qa-key="again" data-qa-act="again">${esc(tx.playAgain)}</button>`;
}
