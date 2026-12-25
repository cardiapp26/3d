// Ladder diagram and ECG of the flutter to AF lesson, drawn on ECG paper (25 mm/s).
import { AV_NODE, STRIP_MS, SWITCH_MS } from './av-concealment-model.js';
import { OUTCOME_COLOR } from './av-concealment-art.js';

export const STRIP_VIEW = Object.freeze({ width: 760, height: 430 });
export const BAND_COLOR = Object.freeze({ conducted: '#f3c6c5', concealed: '#f8b26a' });

const { width: W, height: H } = STRIP_VIEW, LEFT = 84, RIGHT = 12;
const LANE = { atria: 58, node: 96, ventricles: 206, end: 244 };
const PAPER = { top: 262, bottom: 402 }, ECG_BASE = 346;
const LARGE_BOX_MS = 200;
const PX_PER_MS = (W - LEFT - RIGHT) / STRIP_MS, BOX = LARGE_BOX_MS * PX_PER_MS;
export const xAt = t => LEFT + t * PX_PER_MS;
const n1 = x => x.toFixed(1);
const bell = (d, centre, sigma) => Math.exp(-(((d - centre) / sigma) ** 2));

function atrialWave(t, strip) {
  if (t < SWITCH_MS || strip.after === 'flutter') {
    // Sawtooth: slow descent, fast return, corners rounded.
    const u = (t % (t < SWITCH_MS ? 200 : 300)) / (t < SWITCH_MS ? 200 : 300);
    return u < 0.66 ? -8 * Math.cos(Math.PI * u / 0.66) : 8 * Math.cos(Math.PI * (u - 0.66) / 0.34);
  }
  return 2.6 * Math.sin(t / 21) + 2 * Math.sin(t / 13.7 + 1) + 1.6 * Math.sin(t / 33 + 2);
}

function ventricularWave(t, beats) {
  let y = 0;
  for (const beat of beats) {
    const d = t - beat;
    if (d < -50 || d > 340) continue;
    y += 6 * bell(d, -20, 7) - 62 * bell(d, 0, 10) + 15 * bell(d, 21, 8) - 11 * bell(d, 205, 44);
  }
  return y;
}

const ecgY = (t, strip) => ECG_BASE + atrialWave(t, strip) + ventricularWave(t, strip.beats);

function ecgPath(strip) {
  let d = '';
  for (let t = 0; t <= STRIP_MS; t += 5) d += `${t ? 'L' : 'M'}${n1(xAt(t))} ${n1(ecgY(t, strip))}`;
  return d;
}

function refractoryBands(id, impulses) {
  let shownUntil = 0;
  return impulses.map(({ t, outcome, readyAt }) => {
    if (outcome === 'blocked') return '';
    // A concealed impulse only adds the part that lies beyond the running refractory period.
    const from = outcome === 'conducted' ? t : Math.max(t, shownUntil), to = Math.min(readyAt, STRIP_MS);
    shownUntil = Math.max(shownUntil, readyAt);
    if (to <= from) return '';
    const box = `x="${n1(xAt(from))}" y="${LANE.node + 1}" width="${n1(xAt(to) - xAt(from))}" height="${LANE.ventricles - LANE.node - 2}" rx="2"`;
    return `<rect ${box} fill="${BAND_COLOR[outcome]}"/>${outcome === 'concealed' ? `<rect ${box} fill="url(#${id}-hatch)"/>` : ''}`;
  }).join('');
}

function ladderLines(impulses) {
  const nodeHeight = LANE.ventricles - LANE.node;
  return impulses.map(({ t, outcome, depth }) => {
    const x = xAt(t), color = OUTCOME_COLOR[outcome], conducted = outcome === 'conducted';
    const x2 = xAt(t + AV_NODE.delay * depth), y2 = LANE.node + nodeHeight * depth, bend = nodeHeight * depth * 0.45;
    // Decremental conduction: the impulse slows inside the node, so the line bends.
    const line = `<path d="M${n1(x)} ${LANE.atria + 4}V${LANE.node}C${n1(x)} ${n1(LANE.node + bend)} ${n1(x2)} ${n1(y2 - bend)} ${n1(x2)} ${n1(y2)}${conducted ? `V${LANE.end - 4}` : ''}" stroke="${color}" stroke-width="${conducted ? 2.4 : 1.8}"/>`;
    const start = `<circle cx="${n1(x)}" cy="${LANE.atria + 4}" r="${conducted ? 2.4 : 1.8}" fill="${color}"/>`;
    const end = conducted
      ? `<path d="M${n1(x2 - 4)} ${LANE.end - 9}l4 7l4 -7Z" fill="${color}"/>`
      : `<path d="M${n1(x2 - 4.5)} ${n1(y2)}h9" stroke="${color}" stroke-width="2.6"/>`;
    return start + line + end;
  }).join('');
}

function lanesArt(t) {
  const right = W - RIGHT;
  const lane = (top, bottom, fill, name) => `<rect x="${LEFT}" y="${top}" width="${right - LEFT}" height="${bottom - top}" fill="${fill}"/>
    <text x="${LEFT - 10}" y="${(top + bottom) / 2 + 4}" text-anchor="end">${name}</text>`;
  return lane(LANE.atria, LANE.node, '#f7ece9', t.atria) + lane(LANE.node, LANE.ventricles, '#f3f7f4', t.node)
    + lane(LANE.ventricles, LANE.end, '#f7ece9', t.ventricles)
    + [LANE.node, LANE.ventricles].map(y => `<path d="M${LEFT} ${y}H${right}" stroke="#b4c4bc"/>`).join('');
}

function headingArt(from, to, name, rate, t, accent) {
  const middle = (xAt(from) + xAt(to)) / 2;
  return `<rect x="${n1(xAt(from) + 3)}" y="12" width="${n1(xAt(to) - xAt(from) - 6)}" height="32" rx="9" fill="${accent}" fill-opacity=".12"/>
    <text x="${n1(middle)}" y="33" text-anchor="middle" font-size="14" font-weight="700" fill="#16362e">${name} · ${t.ventricleShort} <tspan font-size="18" font-weight="800" fill="${accent}">${Math.round(rate)}</tspan>${t.perMinute}</text>`;
}

export function stripArt(id, strip, t) {
  const right = W - RIGHT, middle = xAt(SWITCH_MS), later = strip.after === 'af' ? t.af : t.slowed;
  const small = BOX / 5, faster = strip.later.ventricular > strip.before.ventricular;
  return `
    <defs>
      <pattern id="${id}-small" x="${LEFT}" y="${PAPER.top}" width="${small}" height="${small}" patternUnits="userSpaceOnUse"><path d="M${small} 0H0V${small}" fill="none" stroke="#f3c9c4" stroke-width=".4"/></pattern>
      <pattern id="${id}-large" x="${LEFT}" y="${PAPER.top}" width="${BOX}" height="${BOX}" patternUnits="userSpaceOnUse"><path d="M${BOX} 0H0V${BOX}" fill="none" stroke="#e59d96" stroke-width=".7"/></pattern>
      <pattern id="${id}-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V6" stroke="#c2570c" stroke-width="1.6" opacity=".45"/></pattern>
      <linearGradient id="${id}-trail" x2="1" y2="0"><stop stop-color="#1f4fd1" stop-opacity="0"/><stop offset="1" stop-color="#1f4fd1" stop-opacity=".2"/></linearGradient>
      <clipPath id="${id}-lanes"><rect x="${LEFT - 5}" y="${LANE.atria - 2}" width="${right - LEFT + 5}" height="${LANE.end - LANE.atria + 4}"/></clipPath>
    </defs>
    <rect width="${W}" height="${H}" rx="12" fill="#ffffff"/>
    ${headingArt(0, SWITCH_MS, t.flutter, strip.before.ventricular, t, '#0f766e')}
    ${headingArt(SWITCH_MS, STRIP_MS, later, strip.later.ventricular, t, faster ? '#b3363c' : '#0f766e')}
    <g font-size="13" font-weight="650" fill="#3f5a50">${lanesArt(t)}</g>
    ${refractoryBands(id, strip.impulses)}
    <g fill="none" stroke-linecap="round" clip-path="url(#${id}-lanes)">${ladderLines(strip.impulses)}</g>
    <g>
      <rect x="${LEFT}" y="${PAPER.top}" width="${right - LEFT}" height="${PAPER.bottom - PAPER.top}" fill="#fff8f6"/>
      <rect x="${LEFT}" y="${PAPER.top}" width="${right - LEFT}" height="${PAPER.bottom - PAPER.top}" fill="url(#${id}-small)"/>
      <rect x="${LEFT}" y="${PAPER.top}" width="${right - LEFT}" height="${PAPER.bottom - PAPER.top}" fill="url(#${id}-large)" stroke="#e59d96" stroke-width=".7"/>
    </g>
    <path d="${ecgPath(strip)}" fill="none" stroke="#14211d" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M${middle} 50V${PAPER.bottom}" stroke="#16362e" stroke-width="1.3" stroke-dasharray="5 4"/>
    <g font-size="12" font-weight="650" fill="#4d675e">
      <text x="${LEFT}" y="${H - 10}">${t.ecg}</text><text x="${right}" y="${H - 10}" text-anchor="end">${t.paper}</text>
    </g>
    <g data-avc-cursor>
      <rect x="-26" y="${LANE.atria}" width="26" height="${PAPER.bottom - LANE.atria}" fill="url(#${id}-trail)"/>
      <path d="M0 ${LANE.atria - 4}V${PAPER.bottom}" stroke="#1f4fd1" stroke-width="1.7"/>
      <path d="M-6 ${LANE.atria - 11}H6L0 ${LANE.atria - 2}Z" fill="#1f4fd1"/>
      <circle data-avc-pen r="4.2" fill="#1f4fd1" stroke="#fff" stroke-width="1.6"/>
    </g>`;
}

/** Frame function for a drawn strip: moves the cursor and its pen point on the ECG. */
export function stripAnimator(svg) {
  const cursor = svg.querySelector('[data-avc-cursor]'), pen = svg.querySelector('[data-avc-pen]');
  return (now, strip) => {
    cursor.setAttribute('transform', `translate(${n1(xAt(now))} 0)`);
    pen.setAttribute('cy', n1(ecgY(now, strip)));
  };
}
