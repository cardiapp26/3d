// Drawing of the flutter to AF lesson: a four-chamber section of the heart and, below it,
// the AV node enlarged as a network of cells. Every moving part is a function of the strip
// (av-concealment-model.js) and the time on it, so scrubbing shows the same frame as playing.
import { AV_NODE, SWITCH_MS } from './av-concealment-model.js';

export const OUTCOME_COLOR = Object.freeze({ conducted: '#0f766e', concealed: '#c2570c', blocked: '#7b8a94' });
export const NODE_VIEW = Object.freeze({ width: 360, height: 440 });

const TAU = Math.PI * 2;
const clamp01 = x => Math.max(0, Math.min(1, x));
const n1 = x => x.toFixed(1);

// ---- Heart section (viewer faces the patient: right heart on the left) ----
const VENTRICLES = 'M86 146C80 184 106 217 146 239C178 256 214 271 238 264C272 250 290 198 277 146Z';
const ATRIA = 'M90 148C62 134 56 98 74 79C92 60 132 60 160 73C180 60 236 56 262 74C286 93 284 132 268 148Z';
const RA = 'M104 141C82 128 78 104 89 90C104 76 138 77 156 88C163 104 163 122 159 141Z';
const LA = 'M188 141C182 120 182 101 189 88C209 75 240 76 252 88C265 104 262 127 254 141Z';
const RV = 'M105 150L160 150C163 176 174 202 192 229C184 232 180 225 173 227C166 222 160 224 154 217C146 216 142 208 135 205C130 198 124 197 121 188C113 181 107 167 105 150Z';
const LV = 'M187 150L254 150C258 172 256 188 251 199C252 208 246 213 244 221C241 231 235 236 228 236C220 236 215 229 212 219C206 212 206 203 201 196C194 182 189 168 187 150Z';
const HIS = 'M168 139C170 145 172 149 173 155';
const BRANCHES = [
  'M173 155C172 178 184 206 199 236C174 232 128 210 98 164',
  'M173 155C184 178 198 208 226 246C250 240 266 204 265 166',
  'M226 246C216 232 206 222 200 208',
  'M199 236C184 232 176 228 164 220'
];
const OPENINGS = ['M109 140H157V152H109Z', 'M191 140H251V152H191Z']; // tricuspid, mitral
const FAT = 'M80 143C88 138 100 140 106 146C102 154 88 156 82 152ZM282 143C274 138 262 140 254 146C258 154 272 156 280 152Z';
const FIBROUS_BODY = 'M160 140C168 143 180 143 188 140L189 150C180 147 169 147 160 151Z';
const VALVES = [[108, 158], [190, 252]]; // hinge points of the tricuspid and mitral leaflets
const VALVE_Y = 147;
/** Shapes of the section, shared with the AV junction station (av-reentry-art.js). */
export const HEART_SECTION = Object.freeze({ VENTRICLES, ATRIA, RA, LA, RV, LV, HIS, BRANCHES, OPENINGS, FAT, FIBROUS_BODY, VALVES });
// Typical flutter: up the septum, over the roof, down the free wall (counterclockwise here).
const LOOP = { cx: 122, cy: 111, rx: 29, ry: 22, start: 0.62 };
const WAVELETS = 7;

export function leafletPath([left, right], open) {
  const w = right - left, tipX = 0.5 - 0.24 * open, tipY = VALVE_Y + 8 + 11 * open;
  const a = left + w * tipX, b = right - w * tipX;
  return `M${left} ${VALVE_Y}Q${n1(left + w * 0.24)} ${VALVE_Y + 3} ${n1(a)} ${n1(tipY)}M${right} ${VALVE_Y}Q${n1(right - w * 0.24)} ${VALVE_Y + 3} ${n1(b)} ${n1(tipY)}`;
}

const chamberName = (x, y, text) => `<text x="${x}" y="${y}" text-anchor="middle">${text}</text>`;

export function heartArt(id) {
  return `
    <g fill="url(#${id}-vessel)" stroke="#1b2f33" stroke-width=".8">
      <path d="M158 84C152 58 160 34 186 33C214 32 226 44 228 62L210 66C208 54 200 50 190 51C180 53 178 66 182 84Z" fill="url(#${id}-aorta)"/>
      <path d="M85 90C88 72 86 54 86 38H109C109 54 110 70 114 84Z"/>
      <path d="M258 80C272 80 284 74 297 66L304 79C292 90 278 97 264 100ZM262 110C276 113 288 112 303 108L306 122C292 128 278 129 264 126Z" fill="url(#${id}-vein)"/>
      <path d="M74 122C74 138 68 152 60 166L80 174C88 162 94 152 100 144Z"/>
    </g>
    <g stroke="#1b2f33" stroke-width=".8">
      <ellipse cx="97.5" cy="38" rx="11.5" ry="3.4" fill="#2f4468"/>
      <ellipse cx="70" cy="170" rx="10.6" ry="3.6" transform="rotate(22 70 170)" fill="#2f4468"/>
      <ellipse cx="300.5" cy="72.5" rx="3.2" ry="7.4" transform="rotate(-28 300.5 72.5)" fill="#5c2532"/>
      <ellipse cx="304.5" cy="115" rx="3.2" ry="7.2" transform="rotate(-12 304.5 115)" fill="#5c2532"/>
    </g>
    <g data-avc-atria>
      <path d="${ATRIA}" fill="url(#${id}-atrium)" stroke="#f0b9ae" stroke-width="1.1"/>
      <path d="${RA}" fill="url(#${id}-venous)" stroke="#5a2130" stroke-width="1"/>
      <path d="${LA}" fill="url(#${id}-arterial)" stroke="#5a2130" stroke-width="1"/>
      <path d="M94 100q8 3 13 0M91 112q9 3 15 0M94 124q8 3 14 0" fill="none" stroke="#b9727c" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>
    </g>
    <g data-avc-ventricles>
      <path d="${VENTRICLES}" fill="url(#${id}-muscle)" stroke="#f0b9ae" stroke-width="1.1"/>
      <g fill="none" stroke="#e79a90" stroke-width=".9" opacity=".4">
        <path d="M272 152C282 196 266 240 238 257M266 152C275 194 262 232 238 250M92 156C94 188 118 212 150 231M168 160C172 186 186 212 206 238M179 160C184 184 198 212 218 242"/>
      </g>
      <path d="${RV}" data-avc-cavity="132" fill="url(#${id}-venous)" stroke="#5a2130" stroke-width="1"/>
      <g data-avc-cavity="221">
        <path d="${LV}" fill="url(#${id}-arterial)" stroke="#5a2130" stroke-width="1"/>
        <path d="M206 206C205 196 208 190 212 188C215 194 214 206 212 216ZM244 212C247 200 244 192 240 189C236 196 237 210 238 220Z" fill="#a8505a" stroke="#5a2130" stroke-width=".7"/>
        <path d="M211 189L207 166M213 189L215 167M240 190L230 167M241 190L238 166" stroke="#f2ddd0" stroke-width=".6" opacity=".7"/>
      </g>
      <path d="${OPENINGS[0]}" fill="url(#${id}-tricuspid)"/>
      <path d="${OPENINGS[1]}" fill="url(#${id}-mitral)"/>
      <path d="${FAT}" fill="#dcb871" stroke="#a37f43" stroke-width=".7"/>
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path d="${BRANCHES.join('')}" stroke="#ffe0ab" stroke-width="1.3" opacity=".42"/>
        <g data-avc-purkinje stroke="#fff3c4" stroke-width="2.8" opacity="0">
          ${BRANCHES.map(d => `<path d="${d}" pathLength="100" stroke-dasharray="100 100"/>`).join('')}
        </g>
      </g>
    </g>
    <path d="${FIBROUS_BODY}" fill="#e3cfb0" opacity=".75"/>
    <path data-avc-leaflets fill="none" stroke="#f6e6d2" stroke-width="2.4" stroke-linecap="round"/>
    <path d="${HIS}" fill="none" stroke="#ffe0ab" stroke-width="2.2" stroke-linecap="round"/>`;
}

function atrialWaves(id) {
  const tail = [[34, 0.25], [22, 0.45], [10, 1]];
  return `
    <g data-avc-flutter>
      <ellipse cx="${LOOP.cx}" cy="${LOOP.cy}" rx="${LOOP.rx}" ry="${LOOP.ry}" fill="none" stroke="#ffe0ab" stroke-width="1" stroke-dasharray="2 4" opacity=".55"/>
      <g data-avc-comet fill="none" stroke="#ffd27a" stroke-linecap="round">
        ${tail.map(([, opacity], i) => `<path data-avc-tail stroke-width="${3 + i}" opacity="${opacity}"/>`).join('')}
      </g>
      <path data-avc-head d="M7 0L-4 -6L-1.5 0L-4 6Z" fill="#fff7dc"/>
      <g clip-path="url(#${id}-la)"><path data-avc-passive d="M0 -34Q12 0 0 34" fill="none" stroke="#ffd27a" stroke-width="3" opacity=".6"/></g>
    </g>
    <g data-avc-wavelets fill="none" stroke-linecap="round" clip-path="url(#${id}-atria)">
      ${Array.from({ length: WAVELETS }, () => `<g data-avc-wavelet>
        <path d="M2 -10Q11 0 2 10" stroke="#fff3c4" stroke-width="2.8"/>
        <path d="M-4 -8Q4 0 -4 8" stroke="#ffd27a" stroke-width="2.2" opacity=".6"/>
        <path d="M-9 -6Q-3 0 -9 6" stroke="#ffb45e" stroke-width="1.8" opacity=".3"/>
      </g>`).join('')}
    </g>`;
}

function heartFrame(svg) {
  const one = selector => svg.querySelector(selector), all = selector => [...svg.querySelectorAll(selector)];
  const flutter = one('[data-avc-flutter]'), tails = all('[data-avc-tail]'), head = one('[data-avc-head]'), passive = one('[data-avc-passive]');
  const wavelets = one('[data-avc-wavelets]'), wavelet = all('[data-avc-wavelet]'), atria = one('[data-avc-atria]');
  const ventricles = one('[data-avc-ventricles]'), cavities = all('[data-avc-cavity]'), leaflets = one('[data-avc-leaflets]');
  const purkinje = one('[data-avc-purkinje]'), fibres = [...purkinje.children];
  const onLoop = a => [LOOP.cx + LOOP.rx * Math.cos(a), LOOP.cy + LOOP.ry * Math.sin(a)];

  function drawFlutter(now, cycle) {
    const u = (now % cycle) / cycle, angle = LOOP.start - TAU * u;
    [1.9, 1.2, 0.55].forEach((length, i) => {
      const [x0, y0] = onLoop(angle + length), [x1, y1] = onLoop(angle);
      tails[i].setAttribute('d', `M${n1(x0)} ${n1(y0)}A${LOOP.rx} ${LOOP.ry} 0 0 0 ${n1(x1)} ${n1(y1)}`);
    });
    const [x, y] = onLoop(angle), heading = Math.atan2(-LOOP.ry * Math.cos(angle), LOOP.rx * Math.sin(angle));
    head.setAttribute('transform', `translate(${n1(x)} ${n1(y)}) rotate(${n1(heading * 360 / TAU)})`);
    // The left atrium is activated passively, once per turn.
    const across = clamp01((u - 0.1) / 0.55);
    passive.setAttribute('transform', `translate(${n1(178 + 84 * across)} 112)`);
    passive.setAttribute('opacity', (0.65 * Math.sin(Math.PI * across)).toFixed(2));
    atria.setAttribute('transform', `translate(174 146) scale(${(1 - 0.012 * Math.sin(Math.PI * u)).toFixed(4)}) translate(-174 -146)`);
  }

  function drawFibrillation(now) {
    wavelet.forEach((node, i) => {
      const a = now / (190 + i * 23) + i * 1.9, b = now / (150 + i * 19) + i * 2.3;
      const left = i % 2 === 0, cx = left ? 122 : 222, rx = 28, ry = 19;
      const dx = Math.cos(a) * rx / (190 + i * 23), dy = -Math.sin(b) * ry / (150 + i * 19);
      node.setAttribute('transform', `translate(${n1(cx + Math.sin(a) * rx)} ${n1(108 + Math.cos(b) * ry)}) rotate(${n1(Math.atan2(dy, dx) * 360 / TAU)})`);
    });
    const quiver = 0.004 * Math.sin(now / 13) + 0.004 * Math.sin(now / 21 + 1);
    atria.setAttribute('transform', `translate(174 146) scale(${(1 + quiver).toFixed(4)}) translate(-174 -146)`);
  }

  return (now, strip) => {
    const fibrillating = now >= SWITCH_MS && strip.after === 'af';
    flutter.setAttribute('opacity', fibrillating ? '0' : '1');
    wavelets.setAttribute('opacity', fibrillating ? '1' : '0');
    if (fibrillating) drawFibrillation(now); else drawFlutter(now, now < SWITCH_MS ? 200 : 300);

    const beat = strip.beats.findLast(x => x <= now), age = beat === undefined ? Infinity : now - beat;
    const squeeze = Math.sin(Math.PI * clamp01(age / 250));
    ventricles.setAttribute('transform', `translate(180 146) scale(${(1 - 0.045 * squeeze).toFixed(4)}) translate(-180 -146)`);
    cavities.forEach(node => {
      const x = node.dataset.avcCavity;
      node.setAttribute('transform', `translate(${x} 150) scale(${(1 - 0.17 * squeeze).toFixed(4)} ${(1 - 0.1 * squeeze).toFixed(4)}) translate(-${x} -150)`);
    });
    leaflets.setAttribute('d', VALVES.map(v => leafletPath(v, 1 - clamp01(squeeze * 3))).join(''));
    purkinje.setAttribute('opacity', age < 260 ? (1 - clamp01((age - 90) / 170)).toFixed(2) : '0');
    const reach = 100 * (1 - clamp01(age / 90));
    fibres.forEach(node => node.setAttribute('stroke-dashoffset', n1(reach)));
  };
}

// ---- Enlarged AV node: atrial cells, nodal cells, His bundle ----
const PANEL = { x: 10, y: 274, width: 340, height: 158 };
const MID = 349, ENTRY = 66, EXIT = 268, END = 346;
const TISSUE = 'M14 303C58 304 84 318 122 311C170 303 214 309 244 328C262 338 292 339 346 339V359C292 359 262 360 244 370C214 389 170 395 122 387C84 380 58 394 14 395Z';
const HALF_HEIGHT = [[14, 46], [60, 40], [90, 34], [122, 38], [180, 42], [220, 35], [250, 19], [280, 11], [346, 10]];
const CELL = 'M-14 0C-9 -5.4 9 -5.4 14 0C9 5.4 -9 5.4 -14 0Z';
const CLOCK_BAR = { x: 22, y: 416, width: 316, max: AV_NODE.erp + AV_NODE.extension };

function halfHeight(x) {
  const i = HALF_HEIGHT.findIndex(([edge]) => edge >= x);
  if (i <= 0) return HALF_HEIGHT[0][1];
  const [x0, h0] = HALF_HEIGHT[i - 1], [x1, h1] = HALF_HEIGHT[i];
  return h0 + (h1 - h0) * (x - x0) / (x1 - x0);
}

/** Interlocking cells; `depth` below 0 is atrium, 0 to 1 node, above 1 His bundle. */
const CELLS = (() => {
  const out = [];
  for (let row = -5; row <= 5; row++) for (let col = 0; col < 14; col++) {
    const x = 18 + col * 25 + (row % 2 ? 12.5 : 0), y = MID + row * 9.4;
    if (x > END + 6 || Math.abs(row * 9.4) > halfHeight(Math.min(x, END)) + 3) continue;
    const depth = (x - ENTRY) / (EXIT - ENTRY);
    const wobble = Math.sin(row * 12.9 + col * 78.2); // fixed pseudo-random tilt
    const tilt = depth > 0 && depth < 1 ? wobble * 15 : wobble * 4;
    out.push({ x, y, depth, tilt, tone: 0.5 + 0.5 * Math.sin(row * 4.1 + col * 2.7) });
  }
  return out;
})();

const mix = (a, b, k) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(' ')})`;
const REST = { atrium: [[126, 66, 88], [146, 82, 102]], node: [[40, 122, 110], [62, 152, 137]], his: [[176, 140, 78], [198, 162, 98]] };
const FIRED = [255, 243, 196];
const SPENT = { conducted: [[176, 48, 56], [214, 112, 112]], concealed: [[204, 96, 22], [242, 160, 84]] };
const FLASH_MS = 34;

/** Colour of one cell: resting, firing, or refractory after the impulse that last reached it. */
function cellColor(cell, now, impulses) {
  const { depth, tone } = cell;
  const kind = depth < 0 ? 'atrium' : depth > 1 ? 'his' : 'node';
  const rest = mix(...REST[kind], tone);
  const last = impulses.findLast(x => (kind === 'atrium' || (x.outcome !== 'blocked' && x.depth >= Math.min(depth, 1))) && x.t + AV_NODE.delay * depth <= now);
  if (!last) return rest;
  const age = now - (last.t + AV_NODE.delay * depth);
  if (age < FLASH_MS) return mix(FIRED, FIRED, 0);
  if (kind !== 'node') return age < 110 ? mix(REST[kind][1], FIRED, 0.45 * (1 - (age - FLASH_MS) / (110 - FLASH_MS))) : rest;
  const left = last.readyAt - now;
  return left > 0 ? mix(...SPENT[last.outcome], 1 - clamp01(left / AV_NODE.erp)) : rest;
}

const MARKERS = 4, MARKER_MS = 260;

function nodePanelArt(id, t) {
  const { x, y, width, height } = PANEL, bar = CLOCK_BAR;
  return `
    <circle cx="168" cy="139" r="11" fill="none" stroke="#fff" stroke-width="1.6"/>
    <path d="M159 146L${x + 26} ${y}M177 146L${x + width - 26} ${y}" stroke="#fff" stroke-width="1" stroke-dasharray="3 3" opacity=".5"/>
    <rect x="${x}" y="${y}" width="${width}" height="${height}" rx="12" fill="#0c2023" fill-opacity=".93" stroke="#9fc4ba" stroke-width="1.2"/>
    <g clip-path="url(#${id}-tissue)">
      <path d="${TISSUE}" fill="#1b3f3d"/>
      <g stroke="#0c2023" stroke-width=".9">
        ${CELLS.map(c => `<path data-avc-cell d="${CELL}" transform="translate(${n1(c.x)} ${n1(c.y)}) rotate(${n1(c.tilt)})"/>`).join('')}
      </g>
      <g fill="#0c2023" opacity=".38">${CELLS.map(c => `<ellipse cx="${n1(c.x)}" cy="${n1(c.y)}" rx="2.8" ry="1.5"/>`).join('')}</g>
    </g>
    <path d="${TISSUE}" fill="none" stroke="#d9efe8" stroke-width="1.3" opacity=".8"/>
    <path d="M${ENTRY} 300V398" stroke="#fff" stroke-width="1" stroke-dasharray="2 3" opacity=".6"/>
    ${Array.from({ length: MARKERS }, () => '<g data-avc-dot opacity="0"><circle r="13" opacity=".3"/><circle r="8" stroke="#fff" stroke-width="1.8"/><path d="M-3.4 -3.4L3.4 3.4M3.4 -3.4L-3.4 3.4" stroke="#fff" stroke-width="2.1" stroke-linecap="round"/></g>').join('')}
    <g fill="#f5eeed" font-size="12" font-weight="650">
      <text x="${bar.x}" y="293">${t.zoom}</text>
      <text x="${bar.x + bar.width}" y="293" text-anchor="end" data-avc-state></text>
      <text x="${bar.x}" y="409" font-size="11" fill="#c5d8d2">${t.clockLabel}</text>
      <text x="${bar.x + bar.width}" y="409" font-size="11" fill="#ffc78a" text-anchor="end" data-avc-extended>${t.extended}</text>
      <text x="${END - 8}" y="331" font-size="11" fill="#f0dcae" text-anchor="end">${t.his}</text>
    </g>
    <rect x="${bar.x}" y="${bar.y}" width="${bar.width}" height="7" rx="3.5" fill="#29484a"/>
    <rect data-avc-clock x="${bar.x}" y="${bar.y}" width="0" height="7" rx="3.5"/>`;
}

function nodePanelFrame(svg, t) {
  const cells = [...svg.querySelectorAll('[data-avc-cell]')], painted = new Array(cells.length);
  const markers = [...svg.querySelectorAll('[data-avc-dot]')], bar = svg.querySelector('[data-avc-clock]');
  const state = svg.querySelector('[data-avc-state]'), extended = svg.querySelector('[data-avc-extended]');

  function drawMarker(node, impulse, now) {
    if (!impulse) { node.setAttribute('opacity', '0'); return; }
    const age = now - impulse.t, travel = AV_NODE.delay * impulse.depth, stopped = age > travel;
    const after = clamp01((age - travel) / (MARKER_MS - travel));
    let x = ENTRY + (EXIT - ENTRY) * impulse.depth * clamp01(age / travel);
    if (impulse.outcome === 'conducted' && stopped) x += (END - 6 - EXIT) * after;
    node.dataset.outcome = impulse.outcome;
    node.setAttribute('transform', `translate(${n1(x)} ${MID})`);
    node.setAttribute('opacity', (stopped ? 1 - after : 1).toFixed(2));
    node.setAttribute('fill', OUTCOME_COLOR[impulse.outcome]);
    node.lastElementChild.setAttribute('opacity', stopped && impulse.outcome !== 'conducted' ? '1' : '0');
  }

  return (now, strip) => {
    const seen = strip.impulses.filter(x => x.t <= now && now - x.t < 1200);
    cells.forEach((node, i) => {
      const color = cellColor(CELLS[i], now, seen);
      if (painted[i] !== color) { painted[i] = color; node.setAttribute('fill', color); }
    });
    const recent = seen.filter(x => now - x.t < MARKER_MS).slice(-MARKERS);
    markers.forEach((node, i) => drawMarker(node, recent[i], now));
    const last = seen.at(-1), left = last ? Math.max(0, last.readyAt - now) : 0;
    const reset = seen.findLast(x => x.outcome !== 'blocked'), prolonged = left > 0 && reset?.outcome === 'concealed';
    bar.setAttribute('width', n1(CLOCK_BAR.width * clamp01(left / CLOCK_BAR.max)));
    bar.setAttribute('fill', prolonged ? '#ee8a35' : '#d9575c');
    state.textContent = left > 0 ? t.refractory : t.ready;
    state.setAttribute('fill', left > 0 ? '#ffb3ae' : '#8fe0cc');
    extended.setAttribute('opacity', prolonged ? '1' : '0');
  };
}

// ---- Whole figure ----
const gradient = (id, from, to, attrs = 'x2="0" y2="1"') => `<linearGradient id="${id}" ${attrs}><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`;

/** Fills the section needs: heartArt refers to them by the same id prefix. */
export const heartGradients = id => `
  <radialGradient id="${id}-muscle" cx=".5" cy=".3" r=".75"><stop stop-color="#c9666c"/><stop offset=".7" stop-color="#a5474f"/><stop offset="1" stop-color="#7c303c"/></radialGradient>
  ${gradient(`${id}-atrium`, '#b8636f', '#8e4353')}
  ${gradient(`${id}-venous`, '#43405f', '#2c2b45')}
  ${gradient(`${id}-arterial`, '#7a2c3a', '#54202e')}
  ${gradient(`${id}-tricuspid`, '#2c2b45', '#43405f')}
  ${gradient(`${id}-mitral`, '#54202e', '#7a2c3a')}
  ${gradient(`${id}-vessel`, '#5f7fa6', '#3f5a80', 'x2="1" y2="0"')}
  ${gradient(`${id}-aorta`, '#c9626a', '#8f3a46', 'x2="1" y2="0"')}
  ${gradient(`${id}-vein`, '#b9606b', '#8a3e4b')}`;

export function nodeArt(id, t) {
  const { width, height } = NODE_VIEW;
  return `
    <defs>
      <radialGradient id="${id}-bg" cx=".5" cy=".32" r=".8"><stop stop-color="#24504f"/><stop offset="1" stop-color="#0f2326"/></radialGradient>
      ${heartGradients(id)}
      <clipPath id="${id}-atria"><path d="${ATRIA}"/></clipPath>
      <clipPath id="${id}-la"><path d="${LA}"/></clipPath>
      <clipPath id="${id}-tissue"><path d="${TISSUE}"/></clipPath>
    </defs>
    <rect width="${width}" height="${height}" rx="12" fill="url(#${id}-bg)"/>
    ${heartArt(id)}
    ${atrialWaves(id)}
    <g fill="#fff" font-size="12" font-weight="700" stroke="#2a1a24" stroke-width="3" paint-order="stroke" stroke-linejoin="round">
      ${chamberName(122, 115, 'RA')}${chamberName(222, 115, 'LA')}${chamberName(147, 199, 'RV')}${chamberName(230, 177, 'LV')}
    </g>
    ${nodePanelArt(id, t)}
    <text x="${width / 2}" y="20" text-anchor="middle" fill="#fff" font-size="14" font-weight="750" data-avc-rhythm></text>`;
}

/** Frame function for a drawn figure: (time on the strip in ms, strip) => void. */
export function nodeAnimator(svg, t) {
  const heart = heartFrame(svg), panel = nodePanelFrame(svg, t), rhythm = svg.querySelector('[data-avc-rhythm]');
  return (now, strip) => {
    const later = now >= SWITCH_MS, name = !later ? t.flutter : strip.after === 'af' ? t.af : t.slowed;
    rhythm.textContent = `${name} · ${t.atria.toLowerCase()} ${Math.round((later ? strip.later : strip.before).atrial)}${t.perMinute}`;
    heart(now, strip);
    panel(now, strip);
  };
}
