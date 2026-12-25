// Drawing of the atrial rhythm map (atrial-rhythms-model.js): both atria in LAO with the two valve
// rings en face, the tissue cells that light up as the wave passes, and the circuit or the foci on top.
import { createCellPainter, meshMarkup } from './activation-paint.js';
import { loopBeats } from './activation-mesh.js';
import { WINDOW_MS, ecgX, stripArt } from './rhythm-ecg.js';
import { ATRIAL_VIEW, CIRCUITS, FOCI, LA_PATH, LEADS, MESH, MITRAL, RA_PATH, TRICUSPID, VEINS, atrialLead, atrialRhythm, frontAngle, ringPoint } from './atrial-rhythms-model.js';

const n1 = x => x.toFixed(1);
const REST = { ra: ['#7d3d50', '#a05a69'], la: ['#863a47', '#ab5860'] };
export const FOCUS_COLOR = Object.freeze({ sinus: '#0f766e', crista: '#1d6fd1', csos: '#7a3fd0', lspv: '#0b7f4f', rspv: '#c2410c' });
const ellipsePath = ({ cx, cy, rx, ry }) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
const TISSUE = [RA_PATH, LA_PATH, ellipsePath(TRICUSPID), ellipsePath(MITRAL), ...VEINS.map(ellipsePath)].join('');
const CRISTA = 'M150 82C104 96 82 138 74 186C68 236 78 292 112 330';
const CORONARY_SINUS = 'M214 304C238 318 262 316 286 312C330 330 382 328 414 304C434 288 444 262 446 236';

const linear = (id, from, to, attrs = 'x2="0" y2="1"') => `<linearGradient id="${id}" ${attrs}><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`;
function defs(id) {
  return `<defs>
    <radialGradient id="${id}-bg" cx=".5" cy=".4" r=".85"><stop stop-color="#24504f"/><stop offset="1" stop-color="#0d1f22"/></radialGradient>
    <radialGradient id="${id}-shade" cx=".42" cy=".3" r=".8"><stop stop-color="#fff" stop-opacity=".16"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#1a0710" stop-opacity=".38"/></radialGradient>
    <radialGradient id="${id}-valve" cx=".5" cy=".45" r=".6"><stop stop-color="#1a1220"/><stop offset="1" stop-color="#3a2230"/></radialGradient>
    <radialGradient id="${id}-pv" cx=".5" cy=".5" r=".6"><stop stop-color="#3b0f1c"/><stop offset="1" stop-color="#6d2a38"/></radialGradient>
    ${linear(`${id}-blue`, '#7f9fc6', '#3f5a80', 'x2="1" y2="0"')}
    ${linear(`${id}-red`, '#c46b74', '#833947', 'x2="1" y2="0"')}
    ${linear(`${id}-leaf`, '#f0ddcb', '#c9a890')}
    <clipPath id="${id}-tissue"><path d="${TISSUE}" clip-rule="evenodd"/></clipPath>
  </defs>`;
}

const vessels = id => `
  <g stroke="#182a2e" stroke-width="1">
    <path d="M112 100C110 66 112 40 110 16H156C156 42 160 66 168 92Z" fill="url(#${id}-blue)"/><ellipse cx="133" cy="16" rx="23" ry="6" fill="#2f4468"/>
    <path d="M94 316C92 346 88 366 84 386H142C146 364 156 346 168 334Z" fill="url(#${id}-blue)"/><ellipse cx="113" cy="386" rx="29" ry="7" fill="#2f4468"/>
    <path d="M414 106C440 92 466 78 492 74L500 100C474 104 452 118 436 134ZM440 164C464 164 486 164 510 158L512 186C490 194 466 196 446 194Z" fill="url(#${id}-red)"/>
    <path d="M280 124C268 110 262 92 262 66L286 60C288 82 296 98 306 112Z" fill="url(#${id}-red)"/>
    <ellipse cx="496" cy="87" rx="5" ry="13.5" transform="rotate(-16 496 87)" fill="#5c2532"/><ellipse cx="511" cy="172" rx="5" ry="14" transform="rotate(-6 511 172)" fill="#5c2532"/><ellipse cx="274" cy="63" rx="12.5" ry="4.5" transform="rotate(-14 274 63)" fill="#5c2532"/>
  </g>`;

/** A closed valve seen from its ventricle: fibrous ring, leaflets and the lines where they meet. */
function valve(id, ring, seams) {
  const { cx, cy, rx, ry } = ring;
  return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#${id}-valve)"/>
    <ellipse cx="${cx}" cy="${cy}" rx="${rx - 5}" ry="${ry - 5}" fill="url(#${id}-leaf)" opacity=".86"/>
    <path d="${seams}" fill="none" stroke="#7a5344" stroke-width="2.2" stroke-linecap="round"/>
    <path d="${seams}" fill="none" stroke="#fff6ea" stroke-width=".8" transform="translate(-1.4 -1.4)" opacity=".8"/>
    <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="#f3e2c4" stroke-width="4"/>
    <ellipse cx="${cx}" cy="${cy}" rx="${rx + 2.2}" ry="${ry + 2.2}" fill="none" stroke="#5d3b34" stroke-width="1"/>`;
}

function landmarks(id) {
  return `
    <path d="M206 98C228 78 254 74 292 92L288 108C256 92 232 94 214 112Z" fill="#c98a7f" stroke="#5a2130" stroke-width=".9"/>
    <path d="M212 102C234 84 258 82 288 97M213 107C236 89 258 87 288 102" fill="none" stroke="#f3c9b8" stroke-width=".9" opacity=".7"/>
    <path d="M247 108C255 170 255 230 251 300" fill="none" stroke="#f3e2c4" stroke-width="5" opacity=".35"/>
    <ellipse cx="250" cy="206" rx="6" ry="17" fill="#d9a796" stroke="#5a2130" stroke-width=".9"/>
    <path d="${CRISTA}" fill="none" stroke="#4b1a2a" stroke-width="5" opacity=".5"/>
    <path d="${CRISTA}" fill="none" stroke="#f0b9ae" stroke-width="1.6" opacity=".85"/>
    <path d="M150 340C170 334 190 322 206 310" fill="none" stroke="#f0b9ae" stroke-width="2.4" opacity=".8"/>
    <path d="${CORONARY_SINUS}" fill="none" stroke="#14233c" stroke-width="12" stroke-linecap="round" opacity=".55"/>
    <path d="${CORONARY_SINUS}" fill="none" stroke="#6f93c4" stroke-width="8.5" stroke-linecap="round" opacity=".78"/>
    <path d="${CORONARY_SINUS}" fill="none" stroke="#c9dcf5" stroke-width="1.4" opacity=".6" transform="translate(-1 -2)"/>
    <ellipse cx="213" cy="304" rx="6.5" ry="8" fill="#1c2c48" stroke="#c9dcf5" stroke-width="1.3"/>
    ${VEINS.map(v => `<ellipse cx="${v.cx}" cy="${v.cy}" rx="${v.rx}" ry="${v.ry}" fill="url(#${id}-pv)" stroke="#f0b9ae" stroke-width="1.4"/>`).join('')}
    <path d="M106 86C112 92 116 100 114 110" fill="none" stroke="#ffe0ab" stroke-width="6" stroke-linecap="round"/>
    ${valve(id, TRICUSPID, 'M152 238C136 214 128 196 122 190M152 238C172 226 190 214 200 206M152 238C146 258 140 274 134 288')}
    ${valve(id, MITRAL, 'M322 214C336 256 384 262 402 214')}
    <circle data-atr-his cx="${n1(ringPoint(TRICUSPID, 45, 7)[0])}" cy="${n1(ringPoint(TRICUSPID, 45, 7)[1])}" r="5" fill="#ffd166" stroke="#3a2230" stroke-width="1.4"/>`;
}

const halo = 'stroke="#1a0d14" stroke-width="3.2" paint-order="stroke" stroke-linejoin="round"';
function labels(t) {
  const small = (x, y, text, anchor = 'middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}">${text}</text>`;
  return `<g fill="#fff" font-size="16" font-weight="800" ${halo}>${small(150, 142, 'RA')}${small(362, 146, 'LA')}</g>
    <g fill="#fbeedd" font-size="11.5" font-weight="650" ${halo}>
      ${small(133, 36, 'SVC')}${small(113, 372, 'IVC')}${small(150, 233, 'TV')}${small(362, 226, 'MV')}
      ${small(470, 98, 'LSPV')}${small(480, 180, 'LIPV')}${small(272, 82, 'RSPV')}${small(283, 176, 'RIPV')}
      ${small(150, 326, 'CTI')}${small(362, 344, t.map.cs)}${small(6, 134, t.map.crista, 'start')}${small(208, 184, 'His', 'start')}
      ${small(250, 330, t.map.septum)}${small(46, 262, t.map.lateral, 'end')}${small(478, 262, t.map.lateral, 'start')}
    </g>
    <g fill="#cfe6df" font-size="11" font-weight="650">${small(510, 390, t.map.view, 'end')}</g>`;
}

const RING_GAP = 17;
/** Points of the ring from angle a to b, as an SVG line. */
function arcPath(ring, a, b, away = RING_GAP) {
  const steps = Math.max(2, Math.ceil(Math.abs(b - a) / 6));
  return `M${Array.from({ length: steps + 1 }, (_, i) => ringPoint(ring, a + ((b - a) * i) / steps, away).map(n1).join(' ')).join('L')}`;
}
function circuitArt({ circuit, direction }) {
  const { ring } = CIRCUITS[circuit], sign = direction === 'cw' ? 1 : -1;
  const chevrons = [70, 160, 250, 340].map(angle => {
    const [x, y] = ringPoint(ring, angle, RING_GAP), [x1, y1] = ringPoint(ring, angle + sign * 2, RING_GAP);
    return `<path d="M-4.5 -5L4 0L-4.5 5" transform="translate(${n1(x)} ${n1(y)}) rotate(${n1((Math.atan2(y1 - y, x1 - x) * 180) / Math.PI)})"/>`;
  }).join('');
  return `<g data-atr-circuit="${direction}">
    <path d="${arcPath(ring, 0, 360)}" fill="none" stroke="#fff" stroke-width="1.4" stroke-dasharray="3 5" opacity=".7"/>
    <g fill="none" stroke="#1a0d14" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity=".6">${chevrons}</g>
    <g fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${chevrons}</g>
    <g fill="none" stroke-linecap="round"><path data-atr-tail stroke="#1a0d14" stroke-width="10" opacity=".45"/><path data-atr-tail stroke="#8ff0dc" stroke-width="4" opacity=".55"/><path data-atr-tail stroke="#e9fffa" stroke-width="6"/></g>
    <path data-atr-head d="M13 0L-6 -10L-2 0L-6 10Z" fill="#fff" stroke="#0b3b37" stroke-width="1.8" stroke-linejoin="round"/>
  </g>`;
}
/** Foci of a rhythm with the number their P wave carries on the strip. */
export function focusNumbers(rhythm) {
  const sites = [...new Set(rhythm.beats.map(b => b.site))];
  return Object.fromEntries(sites.map((site, i) => [site, sites.length > 1 ? `P${i + 1}` : 'P']));
}
/** Mark of a focus: its name in a disc, with the rings that fociFrame sends out. `place` is the attribute that puts it on the map. */
export const focusMark = (site, name, place) => `<g ${place} data-atr-focus="${site}">
      <circle data-atr-ripple r="10" fill="none" stroke="#fff" stroke-width="2" opacity="0"/><circle data-atr-ripple r="10" fill="none" stroke="#fff" stroke-width="1.4" opacity="0"/>
      <circle r="11" fill="${FOCUS_COLOR[site]}" stroke="#fff" stroke-width="2"/>
      <text y="4" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">${name}</text>
    </g>`;
const fociArt = rhythm => Object.entries(focusNumbers(rhythm)).map(([site, name]) => focusMark(site, name, `transform="translate(${FOCI[site].at[0]} ${FOCI[site].at[1]})"`)).join('');

export function atrialMapArt(id, rhythmId, t) {
  const rhythm = atrialRhythm(rhythmId), { width, height } = ATRIAL_VIEW;
  return `${defs(id)}
    <rect width="${width}" height="${height}" rx="12" fill="url(#${id}-bg)"/>
    ${vessels(id)}
    <g clip-path="url(#${id}-tissue)" stroke-width="1">${meshMarkup(MESH)}</g>
    <path d="${TISSUE}" fill="url(#${id}-shade)" fill-rule="evenodd" stroke="#f0b9ae" stroke-width="1.6"/>
    ${landmarks(id)}
    ${labels(t)}
    ${rhythm.kind === 'circuit' ? circuitArt(rhythm) : fociArt(rhythm)}`;
}

const TAILS = [62, 62, 30];
function circuitFrame(svg, { circuit: name, direction, cycle }) {
  const circuit = CIRCUITS[name], tails = [...svg.querySelectorAll('[data-atr-tail]')], head = svg.querySelector('[data-atr-head]');
  const back = direction === 'cw' ? -1 : 1;
  return now => {
    const { angle } = frontAngle(circuit, now, cycle, direction), [x, y] = ringPoint(circuit.ring, angle, RING_GAP), [x0, y0] = ringPoint(circuit.ring, angle + back * 2, RING_GAP);
    tails.forEach((tail, i) => tail.setAttribute('d', arcPath(circuit.ring, angle + back * TAILS[i], angle)));
    head.setAttribute('transform', `translate(${n1(x)} ${n1(y)}) rotate(${n1((Math.atan2(y - y0, x - x0) * 180) / Math.PI)})`);
  };
}
const RIPPLE_MS = 170;
/** Frame function of the focus marks: a ring leaves a focus at each of its beats. */
export function fociFrame(svg, beats) {
  const marks = [...svg.querySelectorAll('[data-atr-focus]')].map(node => ({ site: node.dataset.atrFocus, ripples: [...node.querySelectorAll('[data-atr-ripple]')] }));
  return now => marks.forEach(({ site, ripples }) => {
    const beat = beats.findLast(b => b.site === site && b.t <= now), age = beat ? now - beat.t : Infinity;
    ripples.forEach((ring, i) => {
      const f = (age - i * 45) / RIPPLE_MS, on = f > 0 && f < 1;
      ring.setAttribute('opacity', on ? (0.9 * (1 - f)).toFixed(2) : '0');
      if (on) ring.setAttribute('r', n1(11 + 34 * f));
    });
  });
}
/** Frame function of a drawn map: time in the window (ms) => void. */
export function atrialMapAnimator(svg, rhythmId) {
  const rhythm = atrialRhythm(rhythmId), beats = loopBeats(rhythm.beats, WINDOW_MS);
  const paint = createCellPainter(svg, MESH, REST), overlay = rhythm.kind === 'circuit' ? circuitFrame(svg, rhythm) : fociFrame(svg, beats);
  const his = svg.querySelector('[data-atr-his]');
  return now => {
    paint(beats, now);
    overlay(now);
    const toHis = rhythm.ventricular.some(v => now > v - 60 && now < v + 20);
    his.setAttribute('fill', toHis ? '#ffffff' : '#ffd166');
    his.setAttribute('r', toHis ? '7.5' : '5');
  };
}

/** Strip of a rhythm: four leads, the cycle and the atrial waves named as on the map. */
export function atrialStrip(id, rhythmId, t) {
  const rhythm = atrialRhythm(rhythmId), ii = LEADS.indexOf('II');
  const leads = LEADS.map(lead => [lead, atrialLead(rhythm, lead)]);
  if (rhythm.kind === 'circuit') {
    return stripArt(id, {
      leads,
      tags: [1, 2, 3].map(i => ({ t: 480 + i * rhythm.cycle, row: ii, text: 'F', dy: 46 })),
      caliper: { t0: 480, t1: 480 + rhythm.cycle, row: ii, text: `${rhythm.cycle} ms` }
    });
  }
  const names = focusNumbers(rhythm), irregular = Object.keys(names).length > 1;
  const gaps = irregular ? rhythm.beats.slice(1).map((b, i) => ({ t: (b.t + rhythm.beats[i].t) / 2 + 50, row: 0, text: `${b.t - rhythm.beats[i].t}`, color: '#0b5a54', dy: -42 })) : [];
  return stripArt(id, {
    leads,
    tags: [...rhythm.beats.map(b => ({ t: b.t + 50, row: ii, text: names[b.site], color: FOCUS_COLOR[b.site], dy: 46 })), ...gaps],
    caliper: irregular ? null : { t0: rhythm.beats[1].t, t1: rhythm.beats[2].t, row: ii, text: `P-P ${rhythm.cycle} ms` },
    below: irregular ? `<text x="${ecgX(0) + 6}" y="26" fill="#0b5a54" font-size="11" font-weight="750">${t.map.pp}</text>` : ''
  });
}
