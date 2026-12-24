// Drawing of the PVC station (pvc-sites-model.js): the ventricles from the front with the twelve
// sites, the frontal vector with the limb leads, the 12-lead PVC and the rhythm strip.
import { createCellPainter, meshMarkup } from './activation-paint.js';
import { loopBeats } from './activation-mesh.js';
import { ECG, WINDOW_MS, ecgX, paperArt } from './rhythm-ecg.js';
import { LIMB_LEAD_ANGLES, VES_REGIONS, vesRegion } from '../eps/ves-loc-model.js';
import { FRONT, PVC_PLACES, PVC_VIEW, TIMELINE, VENTRICLES_FRONT, pvcAxis, pvcBeats, pvcLead, rhythmLead } from './pvc-sites-model.js';

const n1 = x => x.toFixed(1);
const REST = { ventricles: ['#8c3f4a', '#b4626a'] };
const LAD = 'M344 128C336 160 344 190 356 222C368 256 388 300 414 344';
const linear = (id, from, to, attrs = 'x2="1" y2="0"') => `<linearGradient id="${id}" ${attrs}><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`;

function defs(id) {
  return `<defs>
    <radialGradient id="${id}-bg" cx=".5" cy=".4" r=".85"><stop stop-color="#24504f"/><stop offset="1" stop-color="#0d1f22"/></radialGradient>
    <radialGradient id="${id}-shade" cx=".42" cy=".34" r=".72"><stop stop-color="#fff" stop-opacity=".2"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#1a0710" stop-opacity=".45"/></radialGradient>
    ${linear(`${id}-aorta`, '#d0757c', '#8f3a46')}${linear(`${id}-pa`, '#8aa6cc', '#47638b')}${linear(`${id}-vein`, '#6f8db6', '#3a5378')}
    ${linear(`${id}-ra`, '#8d4a5a', '#5f2c3d', 'x2="0" y2="1"')}
    <clipPath id="${id}-front"><path d="${VENTRICLES_FRONT}"/></clipPath>
  </defs>`;
}
/** Great vessels and atria behind the ventricles. */
const behind = id => `<g stroke="#1b1220" stroke-width="1.1">
    <path d="M118 24H152C150 66 156 104 166 140L128 152C120 108 120 62 118 24Z" fill="url(#${id}-vein)"/>
    <path d="M150 122C112 142 98 200 106 252C112 298 134 326 172 326C196 300 214 230 226 164C204 126 176 112 150 122Z" fill="url(#${id}-ra)"/>
    <path d="M206 170C196 128 196 88 214 56C232 22 288 14 322 34L306 62C284 52 260 56 250 76C240 100 246 134 262 160Z" fill="url(#${id}-aorta)"/>
    <path d="M232 26L228 4H242L246 20ZM262 18L264 0H278L276 18ZM290 22L298 2H311L304 26Z" fill="url(#${id}-aorta)"/>
    <path d="M350 122C346 104 356 90 378 92C404 96 420 116 424 146C400 130 374 122 350 122Z" fill="url(#${id}-ra)"/>
    <path d="M262 92C262 70 272 54 296 48C330 42 366 40 402 48L398 72C372 66 344 68 332 74C326 78 324 80 324 86Z" fill="url(#${id}-pa)"/>
  </g>`;
/** Valve rings, papillary muscles and conduction fibres seen through the front wall. */
const inside = `<g fill="none" stroke-linecap="round">
    <g stroke="#fff2dd" stroke-width="1.8" stroke-dasharray="4 3.5" opacity=".8">
      <ellipse cx="183" cy="256" rx="19" ry="50" transform="rotate(-4 183 256)"/><ellipse cx="340" cy="190" rx="42" ry="25" transform="rotate(-22 340 190)"/>
      <ellipse cx="257" cy="163" rx="22" ry="12" transform="rotate(-14 257 163)"/><path d="M257 163L238 170M257 163L262 151M257 163L273 170"/>
    </g>
    <path d="M247 196C272 212 284 236 290 262C296 286 300 304 312 322M262 206C300 216 344 226 392 222" stroke="#ffe2a0" stroke-width="1.8" opacity=".75"/>
    <path d="M286 262C268 268 250 282 232 304" stroke="#f3b9a8" stroke-width="7" opacity=".5"/>
    <path d="M404 226C402 206 396 192 384 186M284 330C292 318 302 308 312 300" stroke="#f3b9a8" stroke-width="9" opacity=".45"/>
  </g>`;
const surface = id => `
    <path d="${VENTRICLES_FRONT}" fill="url(#${id}-shade)" stroke="#f0b9ae" stroke-width="1.5"/>
    <ellipse cx="293" cy="87" rx="31" ry="7.5" transform="rotate(-6 293 87)" fill="#2c4163" stroke="#f3e2c4" stroke-width="2.6"/>
    <path d="M264 90C278 88 286 88 293 94C301 87 310 85 322 84" fill="none" stroke="#f3e2c4" stroke-width="1.6"/>
    <g fill="none" stroke-linecap="round">
      <path d="M222 160C186 182 160 214 146 256C138 288 146 312 172 326" stroke="#e2c07c" stroke-width="7" opacity=".6"/>
      <path d="${LAD}" stroke="#e2c07c" stroke-width="8" opacity=".5"/>
      <path d="M352 126C344 160 352 190 364 220C376 252 394 294 418 336" stroke="#5f80ad" stroke-width="3"/>
      <path d="${LAD}M348 172C372 186 394 210 408 242M358 228C378 244 392 266 402 292M222 160C186 182 160 214 146 256C138 288 146 312 172 326" stroke="#a5202f" stroke-width="3.4"/>
      <path d="${LAD}" stroke="#f08a8a" stroke-width="1" transform="translate(-.8 0)"/>
    </g>`;

function sites(current) {
  const mark = ({ id, number }) => {
    const { at: [x, y], deep } = PVC_PLACES[id], on = id === current;
    return `<g transform="translate(${x} ${y})" data-rl-site="${id}" class="rl-site">
      <circle r="15" fill="#000" opacity="0"/>
      ${on ? '<circle data-pvc-ripple r="12" fill="none" stroke="#fff" stroke-width="2.2" opacity="0"/><circle data-pvc-ripple r="12" fill="none" stroke="#fff" stroke-width="1.5" opacity="0"/>' : ''}
      <circle r="${on ? 12 : 9.5}" fill="${on ? '#0f766e' : '#fffaf0'}" stroke="${on ? '#fff' : '#20302c'}" stroke-width="${on ? 2.4 : 1.4}" ${deep && !on ? 'stroke-dasharray="3 2"' : ''}/>
      <text y="${on ? 4.5 : 3.8}" text-anchor="middle" fill="${on ? '#fff' : '#20302c'}" font-size="${on ? 13 : 11}" font-weight="800">${number}</text></g>`;
  };
  // The selected site is drawn last, on top of its neighbours.
  return [...VES_REGIONS].sort((a, b) => Number(a.id === current) - Number(b.id === current)).map(mark).join('');
}

const DIAL = { x: 66, y: 330, r: 40 };
const polar = (angle, r) => [DIAL.x + r * Math.cos((angle * Math.PI) / 180), DIAL.y + r * Math.sin((angle * Math.PI) / 180)].map(n1);
/** Frontal plane: a limb lead is green when the vector moves towards it and red when it moves away. */
export function dial(id, axis) {
  const leads = Object.entries(LIMB_LEAD_ANGLES).map(([lead, angle]) => {
    const towards = Math.cos(((axis - angle) * Math.PI) / 180), color = Math.abs(towards) < 0.09 ? '#d9d9c8' : towards > 0 ? '#7fe3b4' : '#ffa294';
    const [x, y] = polar(angle, DIAL.r), [tx, ty] = polar(angle, DIAL.r + 12);
    return `<path d="M${DIAL.x} ${DIAL.y}L${x} ${y}" stroke="${color}" stroke-width="1.2" opacity=".75"/><text x="${tx}" y="${Number(ty) + 3.6}" fill="${color}">${lead}</text>`;
  }).join('');
  return `<circle cx="${DIAL.x}" cy="${DIAL.y}" r="${DIAL.r + 23}" fill="#0c2023" fill-opacity=".94" stroke="#cfe6df" stroke-width="1.5"/>
    <circle cx="${DIAL.x}" cy="${DIAL.y}" r="${DIAL.r}" fill="none" stroke="#cfe6df" stroke-width=".8" opacity=".5"/>
    <g font-size="10.5" font-weight="750" text-anchor="middle">${leads}</g>
    <g transform="translate(${DIAL.x} ${DIAL.y}) rotate(${axis})"><path data-pvc-vector d="M0 -2.6H24V-8L39 0L24 8V2.6H0Z" fill="#ffe08a" stroke="#3a2a08" stroke-width="1"/></g>`;
}

export function pvcMapArt(id, site, t) {
  const { width, height } = PVC_VIEW, halo = 'stroke="#1a0d14" stroke-width="3" paint-order="stroke" stroke-linejoin="round"';
  const label = (x, y, text) => `<text x="${x}" y="${y}">${text}</text>`;
  return `${defs(id)}
    <rect width="${width}" height="${height}" rx="12" fill="url(#${id}-bg)"/>
    <g data-anterior>${behind(id)}</g>
    <g data-shell="url(#${id}-front)" clip-path="url(#${id}-front)" stroke-width="1">${meshMarkup(FRONT)}</g>
    <g data-anterior>${surface(id)}
    <g clip-path="url(#${id}-front)">${inside}</g></g>
    ${sites(site)}
    <g data-anterior fill="#fbeedd" font-size="11.5" font-weight="650" text-anchor="middle" ${halo}>
      ${label(135, 44, 'SVC')}${label(226, 74, 'Ao')}${label(352, 62, 'PA')}${label(130, 200, 'RA')}${label(396, 116, 'LAA')}${label(226, 254, 'RV')}${label(420, 278, 'LV')}${label(374, 270, 'LAD')}</g>
    ${dial(id, pvcAxis(site))}
    <g fill="#cfe6df" font-size="11" font-weight="650">${`<text data-oblique style="display:none" x="510" y="20" text-anchor="end">${t.map.oblique}</text><text data-front-caption x="510" y="20" text-anchor="end">${t.map.view}</text>`}<text x="510" y="388" text-anchor="end">${t.map.deep}</text></g>`;
}

const RIPPLE_MS = 190;
export function pvcMapAnimator(svg, site) {
  const beats = loopBeats(pvcBeats(site), WINDOW_MS), paint = createCellPainter(svg, FRONT, REST), { width } = vesRegion(site);
  const ripples = [...svg.querySelectorAll('[data-pvc-ripple]')], vector = svg.querySelector('[data-pvc-vector]');
  return now => {
    const age = now - TIMELINE.pvc, f = age / width;
    paint(beats, now);
    ripples.forEach((ring, i) => {
      const k = (age - i * 50) / RIPPLE_MS, on = k > 0 && k < 1;
      ring.setAttribute('opacity', on ? (0.9 * (1 - k)).toFixed(2) : '0');
      if (on) ring.setAttribute('r', n1(12 + 38 * k));
    });
    // The vector grows and shrinks with the QRS; between beats it stays as a faint reminder of the axis.
    const during = f > 0 && f < 1;
    vector.setAttribute('transform', `scale(${during ? (0.35 + 0.75 * Math.sin(Math.PI * f)).toFixed(3) : '1'})`);
    vector.setAttribute('opacity', during ? '1' : '.5');
  };
}

// ---- 12 leads of the PVC (3 x 4) and the rhythm strip, both 25 mm/s and 5 mm/mV ----
const GRID = [['I', 'aVR', 'V1', 'V4'], ['II', 'aVL', 'V2', 'V5'], ['III', 'aVF', 'V3', 'V6']];
const PANEL = { width: 180, row: 130, base: 74, from: -120, to: 600, mv: 50 }, PAPER = 3 * PANEL.row + 20, RHYTHM = { top: ECG.top + PAPER + 26, height: 150, base: 92 };
const STEP = 4;
const sample = (lead, from, to) => Array.from({ length: (to - from) / STEP + 1 }, (_, i) => lead(from + i * STEP));
const trace = (values, x0, y0) => values.map((mv, i) => `${i ? 'L' : 'M'}${n1(x0 + i * STEP * ECG.pxPerMs)} ${n1(y0 - mv * PANEL.mv)}`).join('');

export function pvcStrip(id, site, t) {
  const right = ecgX(WINDOW_MS), base = row => ECG.top + row * PANEL.row + PANEL.base, panelX = col => ECG.left + col * PANEL.width;
  const cells = GRID.flatMap((row, r) => row.map((lead, c) => ({ lead, x: panelX(c), y: base(r), values: sample(pvcLead(site, lead), PANEL.from, PANEL.to) })));
  const rhythm = sample(rhythmLead(site), 0, WINDOW_MS), yR = RHYTHM.top + RHYTHM.base, height = RHYTHM.top + RHYTHM.height + 8;
  const leadsPath = cells.map(c => trace(c.values, c.x, c.y)).join(''), rhythmPath = trace(rhythm, ECG.left, yR);
  const { sinus, pvc, blocked, cycle } = TIMELINE, tag = (x, y, text, color) => `<text x="${n1(ecgX(x))}" y="${y}" fill="${color}">${text}</text>`;
  const hiddenP = ecgX(blocked - 110), pointer = `<path d="M${hiddenP} ${RHYTHM.top + 28}V${yR - 24}M${hiddenP - 4} ${yR - 30}L${hiddenP} ${yR - 23}L${hiddenP + 4} ${yR - 30}" fill="none" stroke="#8d2f1d" stroke-width="1.4"/>`;
  const pause = `<path d="M${ecgX(sinus[1])} ${RHYTHM.top + 6}V${RHYTHM.top + 16}M${ecgX(sinus[2])} ${RHYTHM.top + 6}V${RHYTHM.top + 16}M${ecgX(sinus[1])} ${RHYTHM.top + 11}H${ecgX(sinus[2])}" fill="none" stroke="#0f766e" stroke-width="1.4"/>`;
  return {
    height, rows: { cells, rhythm, yR },
    markup: `
      ${paperArt(`${id}-a`, ECG.left, ECG.top, right - ECG.left, PAPER)}
      ${paperArt(`${id}-b`, ECG.left, RHYTHM.top, right - ECG.left, RHYTHM.height)}
      <path d="${[1, 2, 3].map(c => `M${panelX(c)} ${ECG.top}V${ECG.top + PAPER}`).join('')}" stroke="#8a6d66" stroke-width="1" opacity=".5"/>
      <rect x="${ecgX(pvc)}" y="${RHYTHM.top}" width="${vesRegion(site).width * ECG.pxPerMs}" height="${RHYTHM.height}" fill="#0f766e" opacity=".14"/>
      <defs>
        <clipPath id="${id}-panels">${cells.slice(0, 4).map(c => `<rect data-pvc-seen x="${c.x}" y="0" width="${PANEL.width}" height="${ECG.top + PAPER}"/>`).join('')}</clipPath>
        <clipPath id="${id}-rhythm"><rect data-rl-seen x="${ECG.left}" y="${RHYTHM.top}" width="0" height="${RHYTHM.height}"/></clipPath>
      </defs>
      <g fill="none" stroke-linejoin="round"><path d="${leadsPath}${rhythmPath}" stroke="#1d2b33" stroke-width="1.5" opacity=".3"/>
        <path d="${leadsPath}" stroke="#14222a" stroke-width="2" clip-path="url(#${id}-panels)"/><path d="${rhythmPath}" stroke="#14222a" stroke-width="2" clip-path="url(#${id}-rhythm)"/></g>
      <g fill="#14222a" font-size="13" font-weight="800" stroke="#fff8f4" stroke-width="3" paint-order="stroke">${cells.map(c => `<text x="${c.x + 5}" y="${c.y - PANEL.base + 18}">${c.lead}</text>`).join('')}</g>
      <text x="${ECG.left - 6}" y="${yR + 5}" text-anchor="end" fill="#14222a" font-size="15" font-weight="800">II</text>
      ${pause}${pointer}
      <g font-size="12" font-weight="800" text-anchor="middle" stroke="#fff8f4" stroke-width="3" paint-order="stroke">
        ${tag((sinus[1] + sinus[2]) / 2, RHYTHM.top + 4, `2 × ${cycle} ms`, '#0b5a54')}${tag(pvc + 70, RHYTHM.top + RHYTHM.height - 7, t.map.pvc, '#0b5a54')}<text x="${n1(hiddenP + 5)}" y="${RHYTHM.top + 40}" fill="#8d2f1d" text-anchor="start">${t.map.blocked}</text>
        ${sinus.map(s => tag(s + 40, RHYTHM.top + RHYTHM.height - 7, t.map.sinus, '#5b6b66')).join('')}</g>
      <path data-rl-cursor d="M0 ${RHYTHM.top}V${RHYTHM.top + RHYTHM.height}" stroke="#0f766e" stroke-width="1.4" opacity=".7"/>
      <circle data-pvc-rhythm r="4" fill="#0f766e" stroke="#fff" stroke-width="1.4"/>
      ${cells.map(() => '<circle data-pvc-pen r="3.2" fill="#0f766e" stroke="#fff" stroke-width="1.2" opacity="0"/>').join('')}`
  };
}

/** The rhythm strip runs with the clock; the twelve leads are written while the PVC passes and then stay. */
export function pvcStripAnimator(svg, { cells, rhythm, yR }) {
  const $ = s => svg.querySelector(s), all = s => [...svg.querySelectorAll(s)];
  const seen = $('[data-rl-seen]'), cursor = $('[data-rl-cursor]'), dot = $('[data-pvc-rhythm]'), panels = all('[data-pvc-seen]'), pens = all('[data-pvc-pen]');
  return now => {
    const x = n1(ecgX(now)), age = now - TIMELINE.pvc - PANEL.from, writing = age >= 0 && age <= PANEL.to - PANEL.from;
    const at = values => values[Math.max(0, Math.min(values.length - 1, Math.round((values === rhythm ? now : age) / STEP)))];
    seen.setAttribute('width', n1(now * ECG.pxPerMs));
    cursor.setAttribute('transform', `translate(${x} 0)`);
    dot.setAttribute('cx', x);
    dot.setAttribute('cy', n1(yR - at(rhythm) * PANEL.mv));
    panels.forEach(rect => rect.setAttribute('width', n1(age < 0 ? PANEL.width : Math.min(PANEL.width, age * ECG.pxPerMs))));
    pens.forEach((pen, i) => {
      pen.setAttribute('opacity', writing ? '1' : '0');
      if (!writing) return;
      pen.setAttribute('cx', n1(cells[i].x + age * ECG.pxPerMs));
      pen.setAttribute('cy', n1(cells[i].y - at(cells[i].values) * PANEL.mv));
    });
  };
}
