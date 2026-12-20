// Cine canvas of the virtual coronary page: the existing fluoroscopy renderer driven by a cine
// clock (72 bpm), injections, pause, frame timing, and vessel picking with the position along
// the vessel. The clock stops while paused, so a paused injection stays where it was.

import { renderFluoroscopyCanvas } from '../fluoroscopy-sim.js';

const BPM = 72;
const FRAME_SAMPLES = 120;
const PICK_RADIUS_PX = 16;

/**
 * Nearest vessel to a canvas point with the renderer's posFraction of the hit (pure).
 * @param {ReadonlyArray<{id:string, points:{x:number, y:number}[], vessel:{points:any[]}}>} regions
 * @param {number} x
 * @param {number} y
 * @param {number} [maxDist]
 * @returns {{vesselId:string, posFraction:number}|null}
 */
export function pickRegion(regions, x, y, maxDist = PICK_RADIUS_PX) {
  let best = null;
  for (const r of regions) {
    const n = (r.vessel?.points?.length || r.points.length) - 1;
    for (let i = 0; i < r.points.length - 1 && i < n; i++) {
      const a = r.points[i];
      const b = r.points[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const l2 = dx * dx + dy * dy || 1e-9;
      const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / l2));
      const d = Math.hypot(x - (a.x + dx * t), y - (a.y + dy * t));
      if (d < maxDist && (!best || d < best.d)) best = { d, vesselId: r.id, posFraction: (i + t) / n };
    }
  }
  return best ? { vesselId: best.vesselId, posFraction: Math.max(0, Math.min(1, best.posFraction)) } : null;
}

/**
 * Cine controller.
 * @param {{canvas:HTMLCanvasElement, getState:() => object, onPick:(vesselId:string, posFraction:number) => void}} options
 * @returns {{redraw:Function, inject:(seconds:number) => void, setPlaying:(on:boolean) => void, isPlaying:() => boolean, regions:() => object[],
 *   frameStats:() => {meanMs:number, samples:number}, dispose:Function}}
 */
export function createCine({ canvas, getState, onPick }) {
  let playing = true;
  let clock = 0;
  let lastNow = null;
  let injection = null;
  let raf = 0;
  let regions = [];
  const times = [];

  function frame(now) {
    raf = 0;
    if (playing && lastNow !== null) clock += (now - lastNow) / 1000;
    lastNow = playing ? now : null;
    let injectionTime = null;
    if (injection) {
      injectionTime = clock - injection.start;
      if (injectionTime > injection.seconds) { injection = null; injectionTime = null; }
    }
    const t0 = performance.now();
    regions = renderFluoroscopyCanvas(canvas, {
      ...getState(),
      beatPhase: (clock * BPM / 60) % 1,
      injectionTime,
      holdContrast: true,
      cinePlaying: playing
    });
    times.push(performance.now() - t0);
    if (times.length > FRAME_SAMPLES) times.shift();
    if (playing) raf = requestAnimationFrame(frame);
  }

  const redraw = () => { if (!raf) raf = requestAnimationFrame(frame); };

  const onClick = e => {
    const rect = canvas.getBoundingClientRect();
    const W = Number(canvas.dataset.logicalW || canvas.width);
    const H = Number(canvas.dataset.logicalH || canvas.height);
    const hit = pickRegion(regions, ((e.clientX - rect.left) / rect.width) * W, ((e.clientY - rect.top) / rect.height) * H);
    if (hit) onPick(hit.vesselId, hit.posFraction);
  };
  canvas.addEventListener('click', onClick);

  return {
    redraw,
    inject: seconds => { injection = { start: clock, seconds }; redraw(); },
    setPlaying: on => { playing = on; lastNow = null; redraw(); },
    isPlaying: () => playing,
    regions: () => regions.map(r => ({ id: r.id, points: r.points.map(p => ({ x: p.x, y: p.y })) })),
    frameStats: () => ({ meanMs: times.length ? times.reduce((s, x) => s + x, 0) / times.length : 0, samples: times.length }),
    dispose: () => { if (raf) cancelAnimationFrame(raf); canvas.removeEventListener('click', onClick); }
  };
}
