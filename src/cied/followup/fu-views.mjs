/**
 * Device panels of the follow-up console (cied/#/followup), built after interrogation: programmed
 * settings, lead measurements with trends, battery gauge, event counters, stored episodes and
 * today's measured values. Each function returns a fresh element; the panel replaces it.
 */
import { h, num, volts, sparkline } from './fu-dom.mjs';
import { fill } from './fu-text.mjs';
import { batteryStatus, BATTERY_SCALE } from './fu-battery.mjs';
import { chambersOf } from './fu-cases.mjs';

const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;
const DUAL_COUNTERS = Object.freeze([['asvs', 'AS-VS'], ['asvp', 'AS-VP'], ['apvs', 'AP-VS'], ['apvp', 'AP-VP']]);
const SINGLE_COUNTERS = Object.freeze([['vs', 'VS'], ['vp', 'VP']]);

const card = (doc, title, attrs, children) => h(doc, 'section', { class: 'fu-card', ...attrs }, [h(doc, 'h3', { text: title }), ...children]);
const row = (doc, label, value, attrs = {}) => h(doc, 'div', { class: 'fu-row', ...attrs }, [h(doc, 'span', { text: label }), h(doc, 'output', { text: value })]);

/** Programmed settings in force (with a note when a test overrides them). */
export function programmedView(doc, t, lang, settings) {
  const items = [row(doc, t.labels.mode, settings.mode, { 'data-fu-setting': 'mode' }), row(doc, t.labels.lowerRate, String(settings.lowerRate), { 'data-fu-setting': 'lowerRate' })];
  if (settings.a) items.push(row(doc, t.labels.avDelay, String(settings.avDelay), { 'data-fu-setting': 'avDelay' }));
  for (const ch of ['a', 'v']) {
    const s = settings[ch];
    if (!s) continue;
    items.push(row(doc, `${t.chamber[ch]}: ${t.labels.output} / ${t.labels.pw}`, `${volts(s.output, lang)} / ${num(s.pw, lang)}`, { 'data-fu-setting': `${ch}-output` }));
    items.push(row(doc, `${t.chamber[ch]}: ${t.labels.sens}`, num(s.sens, lang, s.sens < 1 && Math.round(s.sens * 100) % 10 ? 2 : 1), { 'data-fu-setting': `${ch}-sens` }));
  }
  return card(doc, t.programmed, { 'data-fu-programmed': '' }, items);
}

const formatThreshold = (v, t, lang) => (v === null ? t.noCapture : `${volts(v, lang)} V`);

function leadBlock(doc, t, lang, ch, history, measured) {
  const today = (list) => list[list.length - 1];
  const metric = (key, label, format, todayMeasured) => h(doc, 'div', { class: 'fu-metric', 'data-fu-metric': `${ch}-${key}` }, [
    h(doc, 'span', { class: 'fu-metric-label', text: label }),
    h(doc, 'output', { text: format(today(history[key])) }),
    sparkline(doc, history[key]),
    todayMeasured ? h(doc, 'span', { class: 'fu-metric-today', text: `${t.measuredToday}: ${todayMeasured}` }) : null
  ]);
  return h(doc, 'div', { class: 'fu-lead', 'data-fu-lead': ch }, [
    h(doc, 'h4', { text: t.chamber[ch] }),
    metric('threshold', `${t.threshold} (${num(0.4, lang)} ms)`, (v) => formatThreshold(v, t, lang), measuredText(t, lang, measured?.threshold)),
    metric('amplitude', t.amplitude, (v) => `${num(v, lang)} mV`, measuredText(t, lang, measured?.sensing)),
    metric('impedance', t.impedance, (v) => `${Math.round(v)} Ω`, null)
  ]);
}

/** Lead measurements per chamber: today's automatic value and the trend of earlier checks. */
export function leadsView(doc, t, lang, c, measured) {
  const legend = h(doc, 'p', { class: 'fu-note', text: `${t.auto} · ${t.earlier}` });
  return card(doc, t.leads, { 'data-fu-leads': '' }, [legend, ...chambersOf(c).map((ch) => leadBlock(doc, t, lang, ch, c.history[ch], measured[ch]))]);
}

/** Battery gauge BOL to ERI to EOL, voltage, time to ERI, magnet rate, time since implant. */
export function batteryView(doc, t, lang, c) {
  const status = batteryStatus(c.battery);
  const gauge = h(doc, 'div', { class: 'fu-gauge', role: 'img', 'aria-label': `${t.voltage} ${num(c.battery.voltage, lang, 2)} V` }, [
    h(doc, 'span', { class: 'fu-gauge-eri', style: `left:${(status.eriPosition * 100).toFixed(1)}%` }),
    h(doc, 'span', { class: 'fu-gauge-mark', style: `left:${(status.position * 100).toFixed(1)}%` })
  ]);
  const scale = h(doc, 'div', { class: 'fu-gauge-scale' }, [
    h(doc, 'span', { text: `${t.stages.bol} ${num(BATTERY_SCALE.bol, lang)} V` }), h(doc, 'span', { text: t.stages.eri }), h(doc, 'span', { text: `${t.stages.eol} ${num(BATTERY_SCALE.eol, lang)} V` })
  ]);
  return card(doc, t.battery, { 'data-fu-battery': '', 'data-stage': status.stage }, [gauge, scale,
    row(doc, t.voltage, `${num(c.battery.voltage, lang, 2)} V`),
    row(doc, t.toEri, fill(t.months, { n: c.battery.monthsToEri })),
    row(doc, t.magnetRate, `${status.magnetRate} /min`),
    row(doc, t.sinceImplant, fill(t.months, { n: c.implantMonths }))]);
}

/** Event counters since the last check (percent of events). */
export function countersView(doc, t, c) {
  const pairs = c.device === 'dual' ? DUAL_COUNTERS : SINGLE_COUNTERS;
  const bars = pairs.map(([key, label]) => h(doc, 'div', { class: 'fu-counter', 'data-fu-counter': key }, [
    h(doc, 'span', { text: label }),
    h(doc, 'span', { class: 'fu-bar' }, [h(doc, 'span', { style: `width:${c.counters[key]}%` })]),
    h(doc, 'output', { text: `${c.counters[key]} %` })
  ]));
  return card(doc, t.counters, { 'data-fu-counters': '' }, bars);
}

function duration(seconds, lang) {
  if (seconds < SECONDS_PER_MINUTE) return `${seconds} s`;
  if (seconds < SECONDS_PER_HOUR) return `${Math.round(seconds / SECONDS_PER_MINUTE)} min`;
  const hours = Math.floor(seconds / SECONDS_PER_HOUR), minutes = Math.round((seconds % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);
  return lang === 'tr' ? `${hours} sa ${minutes} dk` : `${hours} h ${minutes} min`;
}

/** Stored episodes table. */
export function episodesView(doc, t, lang, c) {
  if (!c.episodes.length) return card(doc, t.episodes, { 'data-fu-episodes': '' }, [h(doc, 'p', { class: 'fu-note', text: t.noEpisodes })]);
  const head = h(doc, 'tr', {}, t.episodeCols.map((label) => h(doc, 'th', { scope: 'col', text: label })));
  const body = c.episodes.map((e) => h(doc, 'tr', { 'data-fu-episode': e.type }, [
    h(doc, 'td', { text: t.episodeTypes[e.type] }), h(doc, 'td', { text: String(e.daysAgo) }), h(doc, 'td', { text: duration(e.durationS, lang) }),
    h(doc, 'td', { text: e.maxRate ? `${e.maxRate} /min` : '–' }), h(doc, 'td', { text: e.modeSwitch ? t.yes : t.no })
  ]));
  return card(doc, t.episodes, { 'data-fu-episodes': '' }, [h(doc, 'div', { class: 'fu-table-wrap' }, [h(doc, 'table', { class: 'fu-table' }, [h(doc, 'thead', {}, [head]), h(doc, 'tbody', {}, body)])])]);
}

/** Text of one stored test result. */
export function measuredText(t, lang, result) {
  if (!result) return null;
  const unit = result.kind === 'threshold' ? `V / ${num(result.pw, lang)} ms` : 'mV';
  const valueText = result.value === null ? '' : result.kind === 'threshold' ? volts(result.value, lang) : num(result.value, lang);
  const text = fill(t.status[result.status], { v: result.status === 'measured' ? `${valueText} ${unit}` : valueText });
  return result.late ? `${text} (${t.late})` : text;
}

/** Today's measured values table. */
export function resultsView(doc, t, lang, c, measured) {
  const head = h(doc, 'tr', {}, t.resultCols.map((label) => h(doc, 'th', { scope: 'col', text: label })));
  const body = chambersOf(c).map((ch) => h(doc, 'tr', { 'data-fu-result': ch }, [
    h(doc, 'th', { scope: 'row', text: t.chamber[ch] }),
    h(doc, 'td', { 'data-fu-result-kind': 'threshold', text: measuredText(t, lang, measured[ch]?.threshold) || t.status.none }),
    h(doc, 'td', { 'data-fu-result-kind': 'sensing', text: measuredText(t, lang, measured[ch]?.sensing) || t.status.none })
  ]));
  return h(doc, 'div', { class: 'fu-table-wrap', 'data-fu-results': '' }, [h(doc, 'table', { class: 'fu-table' }, [h(doc, 'caption', { text: t.results }), h(doc, 'thead', {}, [head]), h(doc, 'tbody', {}, body)])]);
}
