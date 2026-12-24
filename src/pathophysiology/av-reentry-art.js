// Drawing of the AV junction and accessory pathway station (av-reentry-model.js): the heart section
// with lit walls and running impulses, a lens on the AV node with its fast and slow pathway, and the
// ECG with a ladder diagram on the same time axis.
import { HEART_SECTION, heartArt, heartGradients, leafletPath } from './av-concealment-art.js';
import { createCellPainter, meshMarkup } from './activation-paint.js';
import { loopBeats, pathPoints, pointAlong } from './activation-mesh.js';
import { ECG, WINDOW_MS, ecgX, stripArt } from './rhythm-ecg.js';
import { REENTRY_LEADS, WALLS, reentryLead, reentryRhythm } from './av-reentry-model.js';

export const REENTRY_VIEW = Object.freeze({ width: 520, height: 400 });
const { ATRIA, VENTRICLES, RA, LA, RV, LV, HIS, BRANCHES, OPENINGS, FAT, FIBROUS_BODY, VALVES } = HEART_SECTION;
const REST = { atria: ['#8a4152', '#b0606c'], ventricles: ['#97424b', '#bd6167'] };
const PLACE = 'translate(38 -18) scale(1.5)';
const clamp01 = x => Math.max(0, Math.min(1, x));
const n1 = x => x.toFixed(1);

/** Line colours, the same on the heart, in the lens and on the ladder. */
const LINE = Object.freeze({ node: '#3b8be0', slow: '#e08a1e', fast: '#3b8be0', pathway: '#12a37c' });
const LENS = { cx: 86, cy: 312, r: 76 };
const HEART_RUNS = {
  his: { d: HIS, color: '#ffd166', width: 2.6 }, rbb: { d: BRANCHES[0], color: '#ffd166', width: 1.8 }, lbb: { d: BRANCHES[1], color: '#ffd166', width: 1.8 },
  kent: { d: 'M267 133C276 139 277 153 270 162', color: '#7ff0cb', width: 3 },
  mahaim: { d: 'M84 134C85 144 88 152 94 162C108 190 146 224 188 236', color: '#7ff0cb', width: 2.4 }
};
const LENS_RUNS = {
  fast: { d: 'M36 304C42 254 102 248 120 308', color: '#8cc4ff', width: 5 },
  slow: { d: 'M36 304C40 370 106 372 120 308', color: '#ffbf66', width: 5 },
  his: { d: 'M120 308C130 312 140 318 152 326', color: '#ffd166', width: 5 }
};
const usesPathway = (rhythm, path) => rhythm.runs.some(r => r.path === path);
const dual = rhythm => usesPathway(rhythm, 'slow');

const lit = ({ d, color, width }, path) => `<g data-avr-run="${path}">
  <path data-avr-trail d="${d}" pathLength="100" fill="none" stroke="${color}" stroke-width="${width * 1.5}" stroke-linecap="round" opacity="0"/>
  <circle data-avr-spark r="${width * 1.35}" fill="#fff" stroke="${color}" stroke-width="${width * 0.7}" opacity="0"/></g>`;

function pathwayArt(rhythm) {
  const kent = usesPathway(rhythm, 'kent'), mahaim = usesPathway(rhythm, 'mahaim');
  const bundle = d => `<path d="${d}" fill="none" stroke="#06382c" stroke-width="6.4" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#1f8f70" stroke-width="4.4" stroke-linecap="round"/>`;
  return `${kent ? bundle(HEART_RUNS.kent.d) : ''}
    ${mahaim ? `${bundle(HEART_RUNS.mahaim.d)}<ellipse cx="85.5" cy="145" rx="5.4" ry="7" fill="#1f8f70" stroke="#d8fff2" stroke-width="1.1"/>` : ''}`;
}

function lensArt(rhythm, t) {
  const { cx, cy, r } = LENS, slowOn = dual(rhythm) ? 1 : 0.35;
  const track = ({ d }, color, opacity) => `<path d="${d}" fill="none" stroke="#0a1719" stroke-width="13" stroke-linecap="round" opacity="${opacity}"/><path d="${d}" fill="none" stroke="${color}" stroke-width="9" stroke-linecap="round" opacity="${opacity}"/>`;
  return `
    <circle cx="291" cy="191" r="13" fill="none" stroke="#fff" stroke-width="1.6"/>
    <path d="M279 185L${cx + 14} ${cy - r + 2}M286 203L${cx + r - 4} ${cy + 22}" stroke="#fff" stroke-width="1" stroke-dasharray="3 3" opacity=".55"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="#0c2023" fill-opacity=".96" stroke="#cfe6df" stroke-width="2"/>
    <ellipse cx="78" cy="308" rx="52" ry="55" fill="#7f3d4e" opacity=".5"/>
    <ellipse cx="78" cy="308" rx="24" ry="17" fill="#0c2023" opacity=".8"/>
    ${track(LENS_RUNS.slow, '#6f4a1c', slowOn)}${track(LENS_RUNS.fast, '#274f7c', 1)}${track(LENS_RUNS.his, '#86692c', 1)}
    <circle cx="120" cy="308" r="9" fill="#c9a24a" stroke="#0a1719" stroke-width="1.5"/>
    ${['slow', 'fast', 'his'].map(path => lit(LENS_RUNS[path], path)).join('')}
    <g font-size="11" font-weight="750" text-anchor="middle" stroke="#0c2023" stroke-width="3" paint-order="stroke">
      <text x="78" y="286" fill="#a9d3ff">${t.map.fast}</text><text x="78" y="340" fill="#ffcf8c" opacity="${dual(rhythm) ? 1 : 0.6}">${t.map.slow}</text>
      <text x="143" y="306" fill="#ffe2a0">His</text><text x="${cx}" y="${cy + 68}" fill="#cfe6df" font-size="10">${t.map.lens}</text></g>`;
}

export function reentryMapArt(id, rhythmId, t) {
  const rhythm = reentryRhythm(rhythmId), { width, height } = REENTRY_VIEW;
  const halo = 'stroke="#1a0d14" stroke-width="3.2" paint-order="stroke" stroke-linejoin="round"';
  const label = (x, y, text) => `<text x="${x}" y="${y}">${text}</text>`;
  return `
    <defs><radialGradient id="${id}-bg" cx=".5" cy=".4" r=".85"><stop stop-color="#24504f"/><stop offset="1" stop-color="#0d1f22"/></radialGradient>
      ${heartGradients(id)}
      <clipPath id="${id}-walls"><path clip-rule="evenodd" d="${ATRIA}${RA}${LA}"/><path clip-rule="evenodd" d="${VENTRICLES}${RV}${LV}"/></clipPath></defs>
    <rect width="${width}" height="${height}" rx="12" fill="url(#${id}-bg)"/>
    <g transform="${PLACE}">
      ${heartArt(id)}
      <g clip-path="url(#${id}-walls)" stroke-width=".7">${meshMarkup(WALLS)}</g>
      <path d="${ATRIA}${RA}${LA}${VENTRICLES}${RV}${LV}" fill="none" stroke="#4d1826" stroke-width=".9"/>
      <path d="${OPENINGS[0]}" fill="url(#${id}-tricuspid)"/><path d="${OPENINGS[1]}" fill="url(#${id}-mitral)"/>
      <path d="${FAT}" fill="#e2c07c" stroke="#a37f43" stroke-width=".7"/><path d="${FIBROUS_BODY}" fill="#ead9bd"/>
      <path data-avr-leaflets fill="none" stroke="#f6e6d2" stroke-width="2.2" stroke-linecap="round"/>
      <path d="${HIS}${BRANCHES.join('')}" fill="none" stroke="#5d4517" stroke-width="2.6" stroke-linecap="round" opacity=".7"/>
      <path d="${HIS}${BRANCHES.join('')}" fill="none" stroke="#f0cd84" stroke-width="1.2" stroke-linecap="round"/>
      <ellipse cx="168" cy="139" rx="5.5" ry="4" fill="#e0b04c" stroke="#3a2230" stroke-width=".9"/>
      <path d="M97 84C102 88 104 93 103 99" fill="none" stroke="#ffe0ab" stroke-width="4" stroke-linecap="round"/>
      ${pathwayArt(rhythm)}
      ${Object.keys(HEART_RUNS).map(path => lit(HEART_RUNS[path], path)).join('')}
    </g>
    <g fill="#fff" font-size="16" font-weight="800" text-anchor="middle" ${halo}>${label(221, 158, 'RA')}${label(371, 158, 'LA')}${label(252, 268, 'RV')}${label(384, 262, 'LV')}</g>
    <g fill="#d8fff2" font-size="12.5" font-weight="750" ${halo}>${usesPathway(rhythm, 'kent') ? label(464, 208, 'Kent') : ''}${usesPathway(rhythm, 'mahaim') ? `<text x="148" y="212" text-anchor="end">Mahaim</text>` : ''}</g>
    ${lensArt(rhythm, t)}`;
}

const TRAIL = 38;
function runFrame(svg, rhythm) {
  const shapes = { ...HEART_RUNS }, lens = svg.querySelectorAll('[data-avr-run]');
  const items = [...lens].map(node => {
    const path = node.dataset.avrRun, inHeart = Boolean(node.closest('[transform]'));
    return { runs: rhythm.runs.filter(r => r.path === path), points: pathPoints((inHeart ? shapes : LENS_RUNS)[path].d), trail: node.querySelector('[data-avr-trail]'), spark: node.querySelector('[data-avr-spark]') };
  }).filter(item => item.runs.length);
  return now => items.forEach(({ runs, points, trail, spark }) => {
    // A run can start before its cycle does (AV node before the QRS), so try the neighbouring cycles too.
    const phases = [-1, 0, 1].map(k => now - rhythm.starts[0] - (Math.floor((now - rhythm.starts[0]) / rhythm.cycle) + k) * rhythm.cycle);
    const hit = runs.flatMap(r => phases.map(p => ({ r, f: (p - r.t0) / (r.t1 - r.t0) }))).find(({ f }) => f >= 0 && f <= 1);
    trail.setAttribute('opacity', hit ? '.9' : '0');
    spark.setAttribute('opacity', hit ? '1' : '0');
    if (!hit) return;
    const at = hit.r.reverse ? 1 - hit.f : hit.f, from = hit.r.reverse ? at * 100 : Math.max(0, at * 100 - TRAIL), to = hit.r.reverse ? Math.min(100, at * 100 + TRAIL) : at * 100;
    trail.setAttribute('stroke-dasharray', `${n1(Math.max(0.1, to - from))} 300`);
    trail.setAttribute('stroke-dashoffset', n1(-from));
    const [x, y] = pointAlong(points, at);
    spark.setAttribute('cx', n1(x));
    spark.setAttribute('cy', n1(y));
  });
}

/** Frame function of a drawn section: time in the window (ms) => void. */
export function reentryMapAnimator(svg, rhythmId) {
  const rhythm = reentryRhythm(rhythmId), beats = loopBeats(rhythm.beats, WINDOW_MS);
  const paint = createCellPainter(svg, WALLS, REST), run = runFrame(svg, rhythm), leaflets = svg.querySelector('[data-avr-leaflets]');
  const starts = [-WINDOW_MS, 0].flatMap(w => rhythm.starts.map(s => s + w + rhythm.ventricular.start));
  return now => {
    paint(beats, now);
    run(now);
    const age = now - (starts.findLast(s => s <= now) ?? -Infinity);
    leaflets.setAttribute('d', VALVES.map(v => leafletPath(v, 1 - clamp01(Math.sin(Math.PI * clamp01((age - 40) / 240)) * 3))).join(''));
  };
}

// ---- ECG and ladder ----
const LADDER = { top: ECG.top + 3 * ECG.row + 12, a: 24, av: 54, v: 24 };
const LADDER_SPAN = LADDER.a + LADDER.av + LADDER.v;
function ladderArt(id, rhythm) {
  const { top, a, av } = LADDER, yA = top + a, yV = yA + av, right = ecgX(WINDOW_MS), line = (t0, y0, t1, y1, color, width = 2.4) => `<path d="M${n1(ecgX(t0))} ${y0}L${n1(ecgX(t1))} ${y1}" stroke="${color}" stroke-width="${width}"/>`;
  const { atrial, ventricular, ladder } = rhythm, pStart = atrial.start ?? 0, sinus = atrial.wave === 'sinus';
  const cycles = [rhythm.starts[0] - rhythm.cycle, ...rhythm.starts, rhythm.starts.at(-1) + rhythm.cycle].map(s => [
    sinus ? line(s, top, s + 46, yA, '#14222a') : line(s + pStart, yA, s + pStart + 50, top, '#14222a'),
    line(s + ventricular.start, yV, s + ventricular.start + 55, yV + LADDER.v, '#14222a'),
    ...ladder.map(([kind, t0, t1, way]) => (way === 'down' ? line(s + t0, yA, s + t1, yV, LINE[kind], 3) : line(s + t0, yV, s + t1, yA, LINE[kind], 3)))
  ].join('')).join('');
  return `<defs><clipPath id="${id}-ladder"><rect x="${ECG.left}" y="${top}" width="${right - ECG.left}" height="${LADDER_SPAN}"/></clipPath></defs>
    <rect x="${ECG.left}" y="${top}" width="${right - ECG.left}" height="${LADDER_SPAN}" fill="#fff"/>
    <rect x="${ECG.left}" y="${yA}" width="${right - ECG.left}" height="${av}" fill="#eef4f1"/>
    <g clip-path="url(#${id}-ladder)" fill="none" stroke-linecap="round">${cycles}</g>
    <path d="M${ECG.left} ${top}H${right}M${ECG.left} ${yA}H${right}M${ECG.left} ${yV}H${right}M${ECG.left} ${yV + LADDER.v}H${right}" stroke="#a9bbb4" stroke-width="1"/>
    <g fill="#14222a" font-size="13" font-weight="800" text-anchor="end"><text x="${ECG.left - 6}" y="${top + 17}">A</text><text x="${ECG.left - 6}" y="${yA + 32}">AV</text><text x="${ECG.left - 6}" y="${yV + 17}">V</text></g>`;
}
const round5 = x => 5 * Math.round(x / 5);
export function reentryStrip(id, rhythmId, t) {
  const rhythm = reentryRhythm(rhythmId), [first, second] = rhythm.starts, pStart = rhythm.atrial.start ?? 0, vStart = rhythm.ventricular.start;
  const sinus = rhythm.atrial.wave === 'sinus', hidden = rhythmId === 'avnrt', later = rhythm.starts.slice(1);
  const nextP = pStart > rhythm.cycle * 0.65 ? pStart - rhythm.cycle : pStart; // long RP: the P wave belongs to the next QRS
  const caliper = sinus ? { t0: first, t1: first + vStart, row: 0, text: `PR ${round5(vStart)} ms` }
    : hidden ? null : nextP < 0 ? { t0: second + nextP, t1: second, row: 1, text: `PR ${round5(-nextP)} ms` } : { t0: second, t1: second + pStart, row: 1, text: `RP ${round5(pStart)} ms` };
  const tags = sinus ? rhythm.starts.map(s => ({ t: s + 50, row: 1, text: 'P', dy: 24 }))
    : hidden ? [{ t: later[1] + 76, row: 1, text: t.map.pseudoS, dy: 40 }, { t: later[1] + 76, row: 2, text: t.map.pseudoR, dy: -34 }]
      : later.map(s => ({ t: s + pStart + 55, row: 1, text: 'P′', dy: 36 })).filter(tag => tag.t < WINDOW_MS - 20);
  const delta = rhythm.delta ? rhythm.starts.map(s => ({ t0: s + rhythm.delta[0], t1: s + rhythm.delta[1], color: LINE.pathway })) : [];
  if (delta.length) tags.push(...rhythm.starts.map(s => ({ t: s + rhythm.delta[0] - 14, row: 1, text: 'Δ', color: '#0b7f5c', dy: -22 })));
  return stripArt(id, { leads: REENTRY_LEADS.map(lead => [lead, reentryLead(rhythm, lead)]), bands: delta, tags, caliper, below: ladderArt(id, rhythm), extra: LADDER_SPAN + 14 });
}
