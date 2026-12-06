// HiDPI Canvas Renderer for the Closed-Loop PV Loop & Synchronized Wiggers Waveform Strip.
// Supports Dark & Light clinical themes, Ghost Baseline comparison, ESPVR/EDPVR/Ea overlays,
// PVA (Stroke Work + Potential Energy) shading, dynamic phase/valve labels, and real-time beat tracing.

const THEMES = {
  dark: {
    bg: '#141923',
    grid: 'rgba(148, 163, 184, 0.11)',
    axis: 'rgba(148, 163, 184, 0.42)',
    text: '#94a3b8',
    textStrong: '#e2e8f0',
    loop: '#ff6b6b',
    loopGlow: 'rgba(255, 107, 107, 0.28)',
    ghost: 'rgba(100, 180, 255, 0.60)',
    espvr: '#66bb6a',
    edpvr: '#ba68c8',
    ea: '#90a4ae',
    swFill: 'rgba(255, 107, 107, 0.14)',
    peFill: 'rgba(102, 187, 106, 0.11)',
    valve: '#ffb74d',
    phase: '#94a3b8',
    dotOuter: '#ffeb3b',
    dotCore: '#141923',
    aoTrace: '#38bdf8',
    laTrace: '#c084fc',
    volTrace: '#34d399',
    cursor: '#facc15'
  },
  light: {
    bg: '#fafbfd',
    grid: 'rgba(15, 23, 42, 0.08)',
    axis: 'rgba(15, 23, 42, 0.36)',
    text: '#475569',
    textStrong: '#0f172a',
    loop: '#0d2240',
    loopGlow: 'rgba(13, 34, 64, 0.16)',
    ghost: 'rgba(59, 130, 246, 0.55)',
    espvr: '#2e7d32',
    edpvr: '#7b1fa2',
    ea: '#64748b',
    swFill: 'rgba(13, 34, 64, 0.10)',
    peFill: 'rgba(46, 125, 50, 0.10)',
    valve: '#d97706',
    phase: '#475569',
    dotOuter: '#c62828',
    dotCore: '#ffffff',
    aoTrace: '#0284c7',
    laTrace: '#9333ea',
    volTrace: '#059669',
    cursor: '#dc2626'
  }
};

const LABELS = {
  tr: {
    xAxis: 'LV Hacim (mL)',
    yAxis: 'LV Basınç (mmHg)',
    ivc: '↑ İVK',
    contraction: '↗ Kasılma',
    ejection: '← Ejeksiyon',
    ivr: '↓ İVG',
    relaxation: '↙ Gevşeme',
    filling: '→ Doluş',
    mvClose: 'MK kapanır',
    avOpen: 'AK açılır',
    avClose: 'AK kapanır',
    mvOpen: 'MK açılır',
    baseline: 'Bazal (Hayalet)',
    sw: 'SW',
    pe: 'PE',
    wigPressure: 'Basınç (mmHg)',
    wigVol: 'Hacim (mL)'
  },
  en: {
    xAxis: 'LV Volume (mL)',
    yAxis: 'LV Pressure (mmHg)',
    ivc: '↑ IVC',
    contraction: '↗ Contraction',
    ejection: '← Ejection',
    ivr: '↓ IVR',
    relaxation: '↙ Relaxation',
    filling: '→ Filling',
    mvClose: 'MV closes',
    avOpen: 'AV opens',
    avClose: 'AV closes',
    mvOpen: 'MV opens',
    baseline: 'Baseline (Ghost)',
    sw: 'SW',
    pe: 'PE',
    wigPressure: 'Pressure (mmHg)',
    wigVol: 'Volume (mL)'
  }
};

function niceStep(maxVal, maxTicks) {
  const raw = maxVal / Math.max(2, maxTicks);
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  for (const m of [1, 2, 2.5, 5, 10]) {
    if (m * mag >= raw) return m * mag;
  }
  return mag * 10;
}

export function createPvLoopCanvas({ pvCanvas, wiggersCanvas }) {
  const pvCtx = pvCanvas.getContext('2d');
  const wigCtx = wiggersCanvas ? wiggersCanvas.getContext('2d') : null;

  let current = null;
  let ghost = null;
  let options = {
    theme: 'dark',
    lang: 'tr',
    showEspvr: true,
    showEdpvr: true,
    showEa: true,
    showPva: false,
    showPhase: true,
    animate: !(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches),
    showWiggers: false
  };

  let phaseTau = 0;
  let lastTs = 0;
  let rafId = 0;
  let destroyed = false;

  function resizeCanvas(canvas, minH) {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(300, Math.round(rect.width || 640));
    const h = Math.max(minH, Math.round(rect.height || 460));
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    return { w, h, dpr };
  }

  function drawPv() {
    if (!current) return;
    const { w, h, dpr } = resizeCanvas(pvCanvas, 320);
    const C = THEMES[options.theme === 'light' ? 'light' : 'dark'];
    const T = LABELS[options.lang === 'en' ? 'en' : 'tr'];

    pvCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    pvCtx.fillStyle = C.bg;
    pvCtx.fillRect(0, 0, w, h);

    // Reserve clean margins (right margin leaves breathing room while HUD floats over top-right)
    const pad = { l: 58, r: 28, t: 28, b: 48 };
    const plotW = Math.max(120, w - pad.l - pad.r);
    const plotH = Math.max(120, h - pad.t - pad.b);

    // Adaptive clinical axis limits encompassing both current & ghost loops cleanly
    const maxLoopV = Math.max(
      180,
      current.metrics.edv * 1.28,
      ghost ? ghost.metrics.edv * 1.24 : 0
    );
    const maxLoopP = Math.max(
      160,
      current.metrics.peakPlv * 1.22,
      current.metrics.aoSys * 1.18,
      ghost ? ghost.metrics.peakPlv * 1.18 : 0
    );
    const vMax = Math.ceil(maxLoopV / 20) * 20;
    const pMax = Math.ceil(maxLoopP / 20) * 20;

    const toX = (v) => pad.l + (v / vMax) * plotW;
    const toY = (p) => pad.t + plotH - (p / pMax) * plotH;

    // 1. Subtle coordinate grid & crisp tick labels
    const vStep = niceStep(vMax, 7);
    const pStep = niceStep(pMax, 7);
    pvCtx.lineWidth = 1;
    pvCtx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
    pvCtx.fillStyle = C.text;

    for (let p = 0; p <= pMax; p += pStep) {
      const yy = toY(p);
      pvCtx.strokeStyle = p === 0 ? C.axis : C.grid;
      pvCtx.beginPath();
      pvCtx.moveTo(pad.l, yy);
      pvCtx.lineTo(pad.l + plotW, yy);
      pvCtx.stroke();
      pvCtx.textAlign = 'right';
      pvCtx.fillText(String(Math.round(p)), pad.l - 8, yy + 4);
    }
    for (let v = 0; v <= vMax; v += vStep) {
      const xx = toX(v);
      pvCtx.strokeStyle = v === 0 ? C.axis : C.grid;
      pvCtx.beginPath();
      pvCtx.moveTo(xx, pad.t);
      pvCtx.lineTo(xx, pad.t + plotH);
      pvCtx.stroke();
      pvCtx.textAlign = 'center';
      pvCtx.fillText(String(Math.round(v)), xx, pad.t + plotH + 17);
    }

    // Axis titles
    pvCtx.font = '600 12px "DM Sans", system-ui, sans-serif';
    pvCtx.fillStyle = C.text;
    pvCtx.textAlign = 'center';
    pvCtx.fillText(T.xAxis, pad.l + plotW * 0.5, h - 10);

    pvCtx.save();
    pvCtx.translate(16, pad.t + plotH * 0.5);
    pvCtx.rotate(-Math.PI / 2);
    pvCtx.fillText(T.yAxis, 0, 0);
    pvCtx.restore();

    // Clip plotted curves inside chart frame
    pvCtx.save();
    pvCtx.beginPath();
    pvCtx.rect(pad.l, pad.t, plotW, plotH);
    pvCtx.clip();

    const { params, points, metrics: m } = current;

    // 2. Optional PVA (Potential Energy + Stroke Work) Energetics Shading
    if (options.showPva) {
      // Potential Energy (PE) wedge: from V0 -> ES point along ESPVR, down to EDPVR, back along EDPVR to V0
      pvCtx.fillStyle = C.peFill;
      pvCtx.beginPath();
      pvCtx.moveTo(toX(params.v0), toY(0));
      pvCtx.lineTo(toX(m.esv), toY(m.esp));
      const stepsPe = 28;
      for (let k = stepsPe; k >= 0; k--) {
        const vv = params.v0 + (m.esv - params.v0) * (k / stepsPe);
        pvCtx.lineTo(toX(vv), toY(current.edpvrAt(vv)));
      }
      pvCtx.closePath();
      pvCtx.fill();

      // Stroke Work (SW) fill inside loop
      pvCtx.fillStyle = C.swFill;
      pvCtx.beginPath();
      points.forEach((pt, idx) => {
        if (idx === 0) pvCtx.moveTo(toX(pt.v), toY(pt.p));
        else pvCtx.lineTo(toX(pt.v), toY(pt.p));
      });
      pvCtx.closePath();
      pvCtx.fill();

      // Subtle SW / PE labels
      pvCtx.font = '700 11px "DM Sans", system-ui, sans-serif';
      pvCtx.fillStyle = C.loop;
      pvCtx.textAlign = 'center';
      pvCtx.fillText(`${T.sw} ${Math.round(m.sw)}`, toX((m.edv + m.esv) * 0.5), toY(m.esp * 0.48));
      if (m.esv - params.v0 > 18) {
        pvCtx.fillStyle = C.espvr;
        pvCtx.fillText(`${T.pe} ${Math.round(m.pe)}`, toX(params.v0 + (m.esv - params.v0) * 0.62), toY(m.esp * 0.30));
      }
    }

    // 3. ESPVR dashed line
    if (options.showEspvr) {
      const vTop = Math.min(vMax, params.v0 + pMax / Math.max(0.15, params.ees));
      const pTop = current.espvrAt(vTop);
      pvCtx.save();
      pvCtx.strokeStyle = C.espvr;
      pvCtx.lineWidth = 1.6;
      pvCtx.setLineDash([6, 4]);
      pvCtx.beginPath();
      pvCtx.moveTo(toX(params.v0), toY(0));
      pvCtx.lineTo(toX(vTop), toY(pTop));
      pvCtx.stroke();
      pvCtx.setLineDash([]);
      // Label along upper portion of ESPVR
      const lblP = Math.min(pTop * 0.88, pMax * 0.88);
      const lblV = params.v0 + lblP / Math.max(0.15, params.ees);
      if (lblV < vMax * 0.9) {
        pvCtx.font = '700 10.5px "DM Sans", system-ui, sans-serif';
        pvCtx.fillStyle = C.espvr;
        pvCtx.textAlign = 'left';
        pvCtx.fillText(`ESPVR (Ees ${params.ees.toFixed(1)})`, toX(lblV) + 6, toY(lblP) + 4);
      }
      pvCtx.restore();
    }

    // 4. EDPVR dashed curve
    if (options.showEdpvr) {
      pvCtx.save();
      pvCtx.strokeStyle = C.edpvr;
      pvCtx.lineWidth = 1.6;
      pvCtx.setLineDash([5, 4]);
      pvCtx.beginPath();
      let started = false;
      for (let v = params.v0; v <= vMax; v += 2) {
        const pVal = current.edpvrAt(v);
        if (pVal > pMax * 1.05) break;
        if (!started) { pvCtx.moveTo(toX(v), toY(pVal)); started = true; }
        else pvCtx.lineTo(toX(v), toY(pVal));
      }
      pvCtx.stroke();
      pvCtx.setLineDash([]);
      const edLblV = Math.min(vMax * 0.86, m.edv * 1.15);
      const edLblP = current.edpvrAt(edLblV);
      if (edLblP < pMax * 0.85) {
        pvCtx.font = '700 10.5px "DM Sans", system-ui, sans-serif';
        pvCtx.fillStyle = C.edpvr;
        pvCtx.textAlign = 'right';
        pvCtx.fillText('EDPVR', toX(edLblV) - 4, toY(edLblP) - 7);
      }
      pvCtx.restore();
    }

    // 5. Arterial Elastance (Ea) dashed line from (EDV, 0) through (ESV, ESP)
    if (options.showEa && m.sv > 3) {
      pvCtx.save();
      pvCtx.strokeStyle = C.ea;
      pvCtx.lineWidth = 1.3;
      pvCtx.setLineDash([3, 4]);
      const slope = m.esp / Math.max(1, m.edv - m.esv);
      const extV = Math.max(0, m.esv - (pMax - m.esp) * 0.16 / Math.max(0.2, slope));
      const extP = m.esp + (m.esv - extV) * slope;
      pvCtx.beginPath();
      pvCtx.moveTo(toX(m.edv), toY(0));
      pvCtx.lineTo(toX(extV), toY(Math.min(pMax, extP)));
      pvCtx.stroke();
      pvCtx.setLineDash([]);
      pvCtx.font = '600 10.5px "DM Sans", system-ui, sans-serif';
      pvCtx.fillStyle = C.ea;
      pvCtx.textAlign = 'center';
      pvCtx.fillText(`Ea ${m.ea.toFixed(2)}`, toX((m.edv + m.esv) * 0.52) + 8, toY(m.esp * 0.44) - 6);
      pvCtx.restore();
    }

    // 6. Ghost Baseline Loop (dashed cyan comparison)
    if (ghost && ghost.points?.length) {
      pvCtx.save();
      pvCtx.strokeStyle = C.ghost;
      pvCtx.lineWidth = 2.0;
      pvCtx.setLineDash([6, 4]);
      pvCtx.beginPath();
      ghost.points.forEach((pt, idx) => {
        if (idx === 0) pvCtx.moveTo(toX(pt.v), toY(pt.p));
        else pvCtx.lineTo(toX(pt.v), toY(pt.p));
      });
      pvCtx.closePath();
      pvCtx.stroke();
      pvCtx.setLineDash([]);
      const gTop = ghost.points[ghost.esIdx];
      if (gTop) {
        pvCtx.font = '600 10px "DM Sans", system-ui, sans-serif';
        pvCtx.fillStyle = C.ghost;
        pvCtx.textAlign = 'left';
        pvCtx.fillText(T.baseline, toX(gTop.v) + 6, toY(gTop.p) - 6);
      }
      pvCtx.restore();
    }

    // 7. Active PV Loop (crisp glow + bold foreground stroke)
    pvCtx.save();
    pvCtx.strokeStyle = C.loopGlow;
    pvCtx.lineWidth = 6.5;
    pvCtx.lineJoin = 'round';
    pvCtx.beginPath();
    points.forEach((pt, idx) => {
      if (idx === 0) pvCtx.moveTo(toX(pt.v), toY(pt.p));
      else pvCtx.lineTo(toX(pt.v), toY(pt.p));
    });
    pvCtx.closePath();
    pvCtx.stroke();

    pvCtx.strokeStyle = C.loop;
    pvCtx.lineWidth = 2.6;
    pvCtx.stroke();
    pvCtx.restore();

    // 8. Phase Direction Labels & Valve Event Markers
    if (options.showPhase) {
      const edPt = points[current.edIdx];
      const esPt = points[current.esIdx];

      // ED & ES corner nodes
      const drawCorner = (pt, lbl, dx, dy, align) => {
        if (!pt) return;
        const cx = toX(pt.v);
        const cy = toY(pt.p);
        pvCtx.fillStyle = C.loop;
        pvCtx.beginPath();
        pvCtx.arc(cx, cy, 4, 0, Math.PI * 2);
        pvCtx.fill();
        pvCtx.font = '700 10.5px "DM Sans", system-ui, sans-serif';
        pvCtx.fillStyle = C.loop;
        pvCtx.textAlign = align;
        pvCtx.fillText(lbl, cx + dx, cy + dy);
      };
      drawCorner(edPt, 'ED', -8, 13, 'right');
      drawCorner(esPt, 'ES', -8, -4, 'right');

      // Orange valve event markers
      const drawValve = (idx, lbl, dx, dy, align) => {
        if (idx < 0 || !points[idx]) return;
        const pt = points[idx];
        const vx = toX(pt.v);
        const vy = toY(pt.p);
        pvCtx.fillStyle = C.valve;
        pvCtx.beginPath();
        pvCtx.arc(vx, vy, 3.2, 0, Math.PI * 2);
        pvCtx.fill();
        pvCtx.font = '600 9.5px "DM Sans", system-ui, sans-serif';
        pvCtx.textAlign = align;
        pvCtx.fillText(lbl, vx + dx, vy + dy);
      };
      drawValve(current.mvCloseIdx, T.mvClose, 7, 11, 'left');
      if (m.avOpens) {
        drawValve(current.avOpenIdx, T.avOpen, 7, 3, 'left');
        drawValve(current.avCloseIdx, T.avClose, 8, -7, 'left');
      }
      drawValve(current.mvOpenIdx, T.mvOpen, -7, -6, 'right');

      // Subtle phase direction annotations
      pvCtx.font = '600 10px "DM Sans", system-ui, sans-serif';
      pvCtx.fillStyle = C.phase;
      // Right limb (IVC / Contraction)
      pvCtx.textAlign = 'left';
      pvCtx.fillText(m.isovolumicIvc ? T.ivc : T.contraction, toX(m.edv) + 7, toY((m.edp + m.esp) * 0.42));
      // Top limb (Ejection)
      if (m.avOpens && m.sv > 12) {
        pvCtx.textAlign = 'center';
        pvCtx.fillText(T.ejection, toX((m.edv + m.esv) * 0.5), toY(m.peakPlv) - 10);
      }
      // Left limb (IVR / Relaxation)
      pvCtx.textAlign = 'right';
      pvCtx.fillText(m.isovolumicIvr ? T.ivr : T.relaxation, toX(m.esv) - 8, toY((m.edp + m.esp) * 0.56));
      // Bottom limb (Filling)
      if (m.sv > 14) {
        pvCtx.textAlign = 'center';
        pvCtx.fillText(T.filling, toX((m.edv + m.esv) * 0.5), toY(Math.max(1, m.edp * 0.45)) + 13);
      }
    }

    // 9. Animated Tracing Dot (travels at true 60/HR beat rate)
    if (options.animate && points.length) {
      const idx = Math.floor(phaseTau * points.length) % points.length;
      const pt = points[idx];
      const dx = toX(pt.v);
      const dy = toY(pt.p);
      pvCtx.save();
      pvCtx.fillStyle = options.theme === 'dark' ? 'rgba(255, 235, 59, 0.25)' : 'rgba(198, 40, 40, 0.22)';
      pvCtx.beginPath();
      pvCtx.arc(dx, dy, 10, 0, Math.PI * 2);
      pvCtx.fill();
      pvCtx.fillStyle = C.dotOuter;
      pvCtx.beginPath();
      pvCtx.arc(dx, dy, 5.5, 0, Math.PI * 2);
      pvCtx.fill();
      pvCtx.fillStyle = C.dotCore;
      pvCtx.beginPath();
      pvCtx.arc(dx, dy, 2.3, 0, Math.PI * 2);
      pvCtx.fill();
      pvCtx.restore();
    }

    pvCtx.restore();
  }

  function drawWiggers() {
    if (!wigCtx || !wiggersCanvas || !current || !options.showWiggers) return;
    const { w, h, dpr } = resizeCanvas(wiggersCanvas, 130);
    const C = THEMES[options.theme === 'light' ? 'light' : 'dark'];
    const T = LABELS[options.lang === 'en' ? 'en' : 'tr'];

    wigCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    wigCtx.fillStyle = C.bg;
    wigCtx.fillRect(0, 0, w, h);

    const pad = { l: 48, r: 46, t: 22, b: 18 };
    const plotW = Math.max(100, w - pad.l - pad.r);
    const plotH = Math.max(60, h - pad.t - pad.b);
    const { points, metrics: m } = current;
    const n = points.length;
    const pMax = Math.ceil(Math.max(140, m.peakPlv * 1.15, m.aoSys * 1.15) / 20) * 20;
    const vMax = Math.ceil(Math.max(160, m.edv * 1.15) / 20) * 20;

    // Draw 2 consecutive beats for clean clinical continuity
    const beats = 2;
    const toX = (b, i) => pad.l + ((b + i / n) / beats) * plotW;
    const toYp = (p) => pad.t + plotH - (p / pMax) * plotH;
    const toYv = (v) => pad.t + plotH - (v / vMax) * plotH;

    // Grid
    wigCtx.strokeStyle = C.grid;
    wigCtx.lineWidth = 1;
    wigCtx.font = '10px ui-monospace, SFMono-Regular, Menlo, monospace';
    wigCtx.fillStyle = C.text;
    for (let k = 0; k <= 3; k++) {
      const yy = pad.t + (plotH * k) / 3;
      wigCtx.beginPath();
      wigCtx.moveTo(pad.l, yy);
      wigCtx.lineTo(pad.l + plotW, yy);
      wigCtx.stroke();
      const pv = Math.round(pMax * (1 - k / 3));
      const vv = Math.round(vMax * (1 - k / 3));
      wigCtx.textAlign = 'right';
      wigCtx.fillText(String(pv), pad.l - 6, yy + 3);
      wigCtx.textAlign = 'left';
      wigCtx.fillStyle = C.volTrace;
      wigCtx.fillText(String(vv), pad.l + plotW + 6, yy + 3);
      wigCtx.fillStyle = C.text;
    }

    const traceLine = (getter, color, width, dash = []) => {
      wigCtx.save();
      wigCtx.strokeStyle = color;
      wigCtx.lineWidth = width;
      wigCtx.setLineDash(dash);
      wigCtx.beginPath();
      for (let b = 0; b < beats; b++) {
        for (let i = 0; i < n; i++) {
          const xx = toX(b, i);
          const yy = getter(points[i]);
          if (b === 0 && i === 0) wigCtx.moveTo(xx, yy);
          else wigCtx.lineTo(xx, yy);
        }
      }
      wigCtx.stroke();
      wigCtx.restore();
    };

    traceLine((pt) => toYv(pt.v), C.volTrace, 1.7, [4, 3]);
    traceLine((pt) => toYp(pt.pLa), C.laTrace, 1.5);
    traceLine((pt) => toYp(pt.pAo), C.aoTrace, 2.0);
    traceLine((pt) => toYp(pt.p), C.loop, 2.1);

    // Synced vertical phase cursor (on beat 1)
    if (options.animate) {
      const cx = pad.l + (phaseTau / beats) * plotW;
      wigCtx.strokeStyle = C.cursor;
      wigCtx.lineWidth = 1.4;
      wigCtx.beginPath();
      wigCtx.moveTo(cx, pad.t);
      wigCtx.lineTo(cx, pad.t + plotH);
      wigCtx.stroke();
    }

    // Compact legend header
    wigCtx.font = '700 10px "DM Sans", system-ui, sans-serif';
    wigCtx.textAlign = 'left';
    const items = [
      ['LV P', C.loop],
      ['Ao P', C.aoTrace],
      ['LA / PCWP', C.laTrace],
      [`LV V (${T.wigVol})`, C.volTrace]
    ];
    let lx = pad.l;
    items.forEach(([txt, col]) => {
      wigCtx.fillStyle = col;
      wigCtx.fillRect(lx, 7, 10, 3);
      wigCtx.fillText(txt, lx + 14, 12);
      lx += wigCtx.measureText(txt).width + 28;
    });
    wigCtx.fillStyle = C.text;
    wigCtx.textAlign = 'right';
    wigCtx.fillText(T.wigPressure, pad.l + plotW, 12);
  }

  function render() {
    drawPv();
    drawWiggers();
  }

  function tick(ts) {
    if (destroyed) return;
    rafId = requestAnimationFrame(tick);
    if (!lastTs) lastTs = ts;
    const dtSec = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    if (current && options.animate) {
      phaseTau = (phaseTau + dtSec / current.period) % 1;
      render();
    }
  }
  rafId = requestAnimationFrame(tick);

  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => render()) : null;
  if (ro) {
    ro.observe(pvCanvas);
    if (wiggersCanvas) ro.observe(wiggersCanvas);
  }

  return {
    setData(nextCurrent, nextGhost) {
      current = nextCurrent;
      if (nextGhost !== undefined) ghost = nextGhost;
      render();
    },
    setOptions(patch) {
      options = { ...options, ...patch };
      render();
    },
    render,
    destroy() {
      destroyed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
    }
  };
}
