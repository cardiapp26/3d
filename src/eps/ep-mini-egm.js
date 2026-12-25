// Small schematic intracardiac recording for the teaching workbenches
// (SA-VA, PVC during SVT, JET vs AVJRT, PV entrance, DeEP, ...): channels on
// one time axis, sharp local electrograms, pacing stimuli, low far-field
// signals, calipers and shaded windows. Original drawing; not a patient
// recording. Pure SVG through the given document; no layout reads.

const NS = 'http://www.w3.org/2000/svg';
const GEO = Object.freeze({ left: 70, right: 752, top: 26, row: 38, width: 760 });

/**
 * Event kinds and their drawing:
 *  'A' | 'V' | 'H' sharp biphasic local signal (H small), 'S' pacing stimulus,
 *  'far' low, blunt far-field signal, 'qrs' surface complex (width in ms),
 *  'frac' fractionated low signal (duration in ms), 'lp' late potential.
 * Each event: { ch, t, kind, label?, tone?, width?, amp? }.
 * tone: '' | 'early' | 'paced' | 'muted' | 'alert'.
 */
function eventPath(ev, x, y, scale) {
  const X = x(ev.t);
  const a = (ev.amp ?? 1);
  switch (ev.kind) {
    case 'S': return `M${X} ${y + 12} L${X} ${y - 14}`;
    case 'H': return `M${X - 2} ${y} L${X} ${y - 5 * a} L${X + 2} ${y + 4 * a} L${X + 3} ${y}`;
    case 'far': return `M${X - 6} ${y} Q${X} ${y - 5 * a} ${X + 6} ${y + 2 * a} Q${X + 11} ${y + 3} ${X + 15} ${y}`;
    case 'qrs': {
      const w = Math.max(6, (ev.width ?? 90) * scale);
      return `M${X} ${y} L${X + w * 0.25} ${y - 14 * a} L${X + w * 0.55} ${y + 9 * a} L${X + w} ${y}`;
    }
    case 'frac': {
      const end = x(ev.t + (ev.width ?? 60));
      const parts = [];
      for (let p = X, k = 0; p < end; p += 3, k += 1) parts.push(`L${p.toFixed(1)} ${y + (k % 2 ? 3 : -3) * a}`);
      return `M${X} ${y} ${parts.join(' ')} L${end} ${y}`;
    }
    case 'lp': return `M${X - 1} ${y} L${X} ${y - 4 * a} L${X + 2} ${y + 3 * a} L${X + 3} ${y}`;
    default: // 'A', 'V'
      return `M${X - 3} ${y} L${X} ${y - 12 * a} L${X + 4} ${y + 9 * a} L${X + 7} ${y}`;
  }
}

/**
 * Draws the recording into `svg` (replacing its content).
 * opts: { channels: [{ id, label }], events: [...], span: [t0, t1],
 *   calipers: [{ ch, from, to, label, id, active }], bands: [{ from, to, label, tone }],
 *   markers: [{ t, label }], title, timeLabel, grid: ms step (default 100) }.
 * Returns the x(t) function, for tests and overlays.
 */
export function renderMiniEgm(doc, svg, opts) {
  const s = (tag, attrs = {}, text) => {
    const n = doc.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const { channels, events = [], calipers = [], bands = [], markers = [], title = '', timeLabel = '' } = opts;
  const [t0, t1] = opts.span;
  const scale = (GEO.right - GEO.left) / (t1 - t0);
  const x = (t) => +(GEO.left + (t - t0) * scale).toFixed(1);
  const rowY = new Map(channels.map((c, i) => [c.id, GEO.top + i * GEO.row + GEO.row / 2]));
  const height = GEO.top + channels.length * GEO.row + 26;
  svg.setAttribute('viewBox', `0 0 ${GEO.width} ${height}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', title);
  svg.replaceChildren(s('title', {}, title));
  const step = opts.grid || 100;
  for (let t = Math.ceil(t0 / step) * step; t <= t1; t += step) {
    svg.append(s('line', { x1: x(t), y1: GEO.top - 8, x2: x(t), y2: height - 22, class: 'mini-egm-grid' }));
  }
  for (const b of bands) {
    svg.append(s('rect', { x: x(b.from), y: GEO.top - 10, width: Math.max(1, x(b.to) - x(b.from)), height: height - GEO.top - 10, class: `mini-egm-band ${b.tone || ''}`.trim() }));
    if (b.label) svg.append(s('text', { x: (x(b.from) + x(b.to)) / 2, y: GEO.top - 13, class: 'mini-egm-band-label' }, b.label));
  }
  for (const c of channels) {
    const y = rowY.get(c.id);
    const g = s('g', { 'data-mini-egm-ch': c.id });
    g.append(s('line', { x1: GEO.left, y1: y, x2: GEO.right, y2: y, class: 'mini-egm-base' }),
      s('text', { x: 6, y: y + 4, class: 'mini-egm-label' }, c.label));
    for (const ev of events.filter((e) => e.ch === c.id && e.t >= t0 - 20 && e.t <= t1)) {
      g.append(s('path', { d: eventPath(ev, x, y, scale), class: `mini-egm-ev mini-egm-${ev.kind} ${ev.tone || ''}`.trim(), 'data-kind': ev.kind, 'data-t': String(ev.t) }));
      if (ev.label) g.append(s('text', { x: x(ev.t) + 2, y: y - 15, class: 'mini-egm-ev-label' }, ev.label));
    }
    svg.append(g);
  }
  for (const m of markers) {
    svg.append(s('line', { x1: x(m.t), y1: GEO.top - 8, x2: x(m.t), y2: height - 22, class: 'mini-egm-marker' }));
    if (m.label) svg.append(s('text', { x: x(m.t), y: height - 10, class: 'mini-egm-marker-label' }, m.label));
  }
  calipers.forEach((c) => {
    const y = (rowY.get(c.ch) ?? GEO.top) + 15;
    const g = s('g', { class: 'mini-egm-caliper', 'data-active': String(Boolean(c.active)), 'data-caliper': c.id || '' });
    g.append(s('line', { x1: x(c.from), y1: y, x2: x(c.to), y2: y }),
      s('line', { x1: x(c.from), y1: y - 5, x2: x(c.from), y2: y + 5 }),
      s('line', { x1: x(c.to), y1: y - 5, x2: x(c.to), y2: y + 5 }),
      s('text', { x: (x(c.from) + x(c.to)) / 2, y: y + 14 }, c.label));
    svg.append(g);
  });
  if (timeLabel) svg.append(s('text', { x: GEO.right, y: height - 2, class: 'mini-egm-time' }, timeLabel));
  return x;
}

/** Tiny shared DOM helpers for the workbenches. */
export function domKit(doc) {
  const el = (tag, cls, attrs = {}) => {
    const n = doc.createElement(tag);
    if (cls) n.className = cls;
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    return n;
  };
  const svg = (cls, attrs = {}) => {
    const n = doc.createElementNS(NS, 'svg');
    n.setAttribute('class', cls);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    return n;
  };
  const button = (cls, attrs, onClick) => { const b = el('button', cls, { type: 'button', ...attrs }); b.addEventListener('click', onClick); return b; };
  const list = (ul, lines, attr) => ul.replaceChildren(...lines.map((line, i) => {
    const li = el('li', '', attr ? { [attr]: String(i) } : {}); li.textContent = line; return li;
  }));
  const links = (p, label, items) => {
    const span = el('span'); span.textContent = label;
    p.replaceChildren(span, ...items.flatMap(([text, href]) => {
      const sep = el('span'); sep.textContent = ' · ';
      const a = el('a', '', { href, target: '_blank', rel: 'noopener noreferrer' }); a.textContent = text;
      return [sep, a];
    }));
  };
  return { el, svg, button, list, links };
}
