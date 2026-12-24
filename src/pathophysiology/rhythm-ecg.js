// ECG paper with several leads on one time axis, shared by the rhythm stations.
// Scale: 25 mm/s and 10 mm/mV, one small box is 10 units (40 ms, 0.1 mV).

/** All rhythms repeat after this time: 12 flutter turns of 240 ms, 9 cycles of 320 ms, 3 sinus beats of 960 ms. */
export const WINDOW_MS = 2880;
export const ECG = Object.freeze({ width: 768, left: 36, top: 12, row: 100, pxPerMs: 0.25, pxPerMv: 100 });
const SAMPLE_MS = 4;

export const ecgX = t => ECG.left + t * ECG.pxPerMs;
const right = ECG.left + WINDOW_MS * ECG.pxPerMs;
const gauss = (t, center, sigma) => Math.exp(-0.5 * ((t - center) / sigma) ** 2);
/** Sum of bell-shaped waves [[center ms, sigma ms, mV]] at time t. */
export const waves = (t, list) => list.reduce((sum, [center, sigma, mv]) => sum + mv * gauss(t, center, sigma), 0);

/** Grid with fine lines every 10 units and bold lines every 50, from one pattern. */
export function paperArt(id, x, y, width, height) {
  return `
    <defs><pattern id="${id}-grid" x="${x}" y="${y}" width="50" height="50" patternUnits="userSpaceOnUse">
      <path d="M10 0V50M20 0V50M30 0V50M40 0V50M0 10H50M0 20H50M0 30H50M0 40H50" stroke="#f1c9c1" stroke-width=".6"/>
      <path d="M0 0V50M0 0H50" stroke="#e29a8e" stroke-width="1.1"/>
    </pattern></defs>
    <rect x="${x}" y="${y}" width="${width}" height="${height}" fill="#fff8f4"/>
    <rect x="${x}" y="${y}" width="${width}" height="${height}" fill="url(#${id}-grid)"/>`;
}

export const baseline = row => ECG.top + row * ECG.row + 62;
const sampleRow = lead => Array.from({ length: WINDOW_MS / SAMPLE_MS + 1 }, (_, i) => lead(i * SAMPLE_MS));
const rowPath = (values, row) => values.map((mv, i) => `${i ? 'L' : 'M'}${ecgX(i * SAMPLE_MS).toFixed(1)} ${(baseline(row) - mv * ECG.pxPerMv).toFixed(1)}`).join('');

/**
 * Markup of the strip. leads: [[name, mv(t)]]; bands: [{ t0, t1, color }] behind the traces;
 * tags: [{ t, row, text, color, dy }] at the traces; caliper: { t0, t1, row, text }; below: extra markup of
 * `extra` units height under the leads.
 */
export function stripArt(id, { leads, bands = [], tags = [], caliper = null, below = '', extra = 0 }) {
  const height = ECG.top + leads.length * ECG.row, rows = leads.map(([, mv]) => sampleRow(mv));
  const paths = rows.map(rowPath).join('');
  return {
    height: height + extra + 6,
    rows,
    markup: `
      ${paperArt(id, ECG.left, ECG.top, right - ECG.left, leads.length * ECG.row)}
      <g>${bands.map(b => `<rect x="${ecgX(b.t0)}" y="${ECG.top}" width="${(b.t1 - b.t0) * ECG.pxPerMs}" height="${leads.length * ECG.row}" fill="${b.color}" opacity=".2"/>`).join('')}</g>
      <defs><clipPath id="${id}-seen"><rect data-rl-seen x="${ECG.left}" y="0" width="0" height="${height + extra}"/></clipPath></defs>
      <path d="${paths}" fill="none" stroke="#1d2b33" stroke-width="1.5" stroke-linejoin="round" opacity=".28"/>
      <path d="${paths}" fill="none" stroke="#14222a" stroke-width="2" stroke-linejoin="round" clip-path="url(#${id}-seen)"/>
      <g fill="#14222a" font-size="15" font-weight="800">${leads.map(([name], i) => `<text x="${ECG.left - 6}" y="${baseline(i) + 5}" text-anchor="end">${name}</text>`).join('')}</g>
      ${caliper ? caliperArt(caliper) : ''}
      <g font-size="12" font-weight="800" text-anchor="middle" stroke="#fff8f4" stroke-width="3" paint-order="stroke">
        ${tags.map(tag => `<text x="${ecgX(tag.t).toFixed(1)}" y="${baseline(tag.row) + (tag.dy ?? 34)}" fill="${tag.color || '#8d2f1d'}">${tag.text}</text>`).join('')}
      </g>
      ${below}
      <path data-rl-cursor d="M0 ${ECG.top}V${height + extra}" stroke="#0f766e" stroke-width="1.4" opacity=".7"/>
      ${leads.map(() => '<circle data-rl-pen r="4" fill="#0f766e" stroke="#fff" stroke-width="1.4"/>').join('')}`
  };
}

function caliperArt({ t0, t1, row, text }) {
  const y = baseline(row) - 46, a = ecgX(t0), b = ecgX(t1);
  return `<g stroke="#0f766e" fill="none" stroke-width="1.4"><path d="M${a} ${y - 5}V${y + 5}M${b} ${y - 5}V${y + 5}M${a} ${y}H${b}"/></g>
    <text x="${(a + b) / 2}" y="${y - 6}" text-anchor="middle" fill="#0b5a54" font-size="12" font-weight="800" stroke="#fff8f4" stroke-width="3" paint-order="stroke">${text}</text>`;
}

/** Frame function of a drawn strip: moves the cursor and the pens, and inks the trace up to them. */
export function stripAnimator(svg, rows) {
  const seen = svg.querySelector('[data-rl-seen]'), cursor = svg.querySelector('[data-rl-cursor]'), pens = [...svg.querySelectorAll('[data-rl-pen]')];
  return now => {
    const x = ecgX(now).toFixed(1), i = Math.min(rows[0].length - 1, Math.round(now / SAMPLE_MS));
    seen.setAttribute('width', (now * ECG.pxPerMs).toFixed(1));
    cursor.setAttribute('transform', `translate(${x} 0)`);
    pens.forEach((pen, row) => {
      pen.setAttribute('cx', x);
      pen.setAttribute('cy', (baseline(row) - rows[row][i] * ECG.pxPerMv).toFixed(1));
    });
  };
}
