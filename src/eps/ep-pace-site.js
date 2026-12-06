// Pacing site on a synthetic strip (ep-egm.js): the channel that carries the
// stimulus (S) is named under its label and in the strip header, so the reader
// need not infer the pacing catheter from the artifact alone.

import { EP_CHANNELS } from './ep-cases.js';

export const PACE_COLOR = '#ffb278';
const PACE_WORD = { tr: 'pace', en: 'pacing' };
const PACE_NOTE = { tr: 'Uyarı', en: 'Pacing' };
// Below this row height the word under the label would leave the row: a mark beside the label instead.
const PACE_WORD_MIN_ROW = 26;
const LABEL_FONT = '10px ui-monospace, monospace';
const WORD_FONT = '600 9px ui-monospace, monospace';
const CHANNEL_LABEL = new Map(EP_CHANNELS.map((ch) => [ch.id, ch.label]));

const isNearStim = (e) => e.type === 'S' && !e.far && e.stim !== 'far';

/** Channels that carry a near-field stimulus (S), in recorder order: where the pacing is delivered. */
export function paceChannels(recording) {
  if (!recording?.events) return [];
  return EP_CHANNELS.map((ch) => ch.id)
    .filter((id) => (recording.events[id] || []).some(isNearStim));
}

/** Header note naming the pacing channel(s), e.g. "Uyarı: HRA"; empty without a stimulus. */
export function paceNote(recording, lang = 'tr') {
  const ids = paceChannels(recording);
  if (!ids.length) return '';
  const pick = (o) => (lang === 'en' ? o.en : o.tr);
  // A stimulus may name its site (para-Hisian pacing from the catheter drawn on the rv row).
  const site = (id) => recording.events[id].find((e) => isNearStim(e) && e.site)?.site;
  const label = (id) => {
    const name = recording.channelLabels?.[id] || CHANNEL_LABEL.get(id) || id;
    return site(id) ? `${name} (${pick(site(id))})` : name;
  };
  return `${pick(PACE_NOTE)}: ${ids.map(label).join(', ')}`;
}

/**
 * Mark a pacing channel's row: the word under its label when the row is tall
 * enough, otherwise a small triangle at the left edge beside the label.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} mid row centre (y), @param {number} rowHeight, @param {string} lang
 */
export function drawPaceMark(ctx, mid, rowHeight, lang) {
  ctx.fillStyle = PACE_COLOR;
  if (rowHeight >= PACE_WORD_MIN_ROW) {
    ctx.font = WORD_FONT;
    ctx.fillText(lang === 'en' ? PACE_WORD.en : PACE_WORD.tr, 6, mid + 11);
    ctx.font = LABEL_FONT;
    return;
  }
  ctx.beginPath(); ctx.moveTo(0.5, mid - 3.5); ctx.lineTo(4.5, mid); ctx.lineTo(0.5, mid + 3.5); ctx.fill();
}

/** Strip header: the title (grey), then the pacing note in the stimulus colour. */
export function drawStripHeader(ctx, recording, lang, title, x) {
  ctx.fillStyle = '#9fabc7';
  if (title) ctx.fillText(title, x, 13);
  const note = paceNote(recording, lang);
  if (!note) return;
  const gap = title ? (ctx.measureText(title)?.width || title.length * 6) + 14 : 0;
  ctx.fillStyle = PACE_COLOR;
  ctx.fillText(note, x + gap, 13);
}
