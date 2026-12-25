/**
 * Small DOM helpers of the follow-up console: element and SVG builders and number formats.
 */
const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Build an element.
 * @param {Document} doc
 * @param {string} tag
 * @param {Record<string, string|number|boolean>} [attrs] `class`, `text` and attributes
 * @param {(Node|string|null|false)[]} [children]
 */
export function h(doc, tag, attrs = {}, children = []) {
  const node = doc.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') node.className = String(v);
    else if (k === 'text') node.textContent = String(v);
    else node.setAttribute(k, v === true ? '' : String(v));
  }
  for (const child of children) if (child !== null && child !== false && child !== undefined) node.append(child);
  return node;
}

/** Decimal number in the page language (comma in Turkish). */
export function num(value, lang, digits = 1) {
  if (!Number.isFinite(value)) return '–';
  const text = Number(value).toFixed(digits);
  return lang === 'tr' ? text.replace('.', ',') : text;
}

/** Voltage text: two decimals below 1 V steps of 0.25, else one. */
export const volts = (value, lang) => num(value, lang, Math.round(value * 100) % 10 === 0 ? 1 : 2);

/**
 * Small trend line (inline SVG) of earlier values; null values leave a gap.
 * @param {Document} doc
 * @param {(number|null)[]} values
 */
export function sparkline(doc, values, { width = 84, height = 22 } = {}) {
  const svg = doc.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('class', 'fu-spark');
  svg.setAttribute('aria-hidden', 'true');
  const valid = values.filter(Number.isFinite);
  if (valid.length < 1) return svg;
  const lo = Math.min(...valid), hi = Math.max(...valid), span = hi - lo || 1;
  const x = (i) => 3 + (values.length === 1 ? 0.5 : i / (values.length - 1)) * (width - 6);
  const y = (v) => height - 3 - ((v - lo) / span) * (height - 6);
  const points = values.map((v, i) => (Number.isFinite(v) ? `${x(i).toFixed(1)},${y(v).toFixed(1)}` : null));
  const path = doc.createElementNS(SVG_NS, 'polyline');
  path.setAttribute('points', points.filter(Boolean).join(' '));
  svg.append(path);
  values.forEach((v, i) => {
    const dot = doc.createElementNS(SVG_NS, 'circle');
    dot.setAttribute('cx', x(i).toFixed(1));
    dot.setAttribute('cy', Number.isFinite(v) ? y(v).toFixed(1) : String(height / 2));
    dot.setAttribute('r', '2');
    if (!Number.isFinite(v)) dot.setAttribute('class', 'fu-spark-gap');
    svg.append(dot);
  });
  return svg;
}
