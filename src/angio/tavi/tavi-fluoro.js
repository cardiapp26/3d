// TAVI Fluoroscopy & Live Coplanar S-Curve 2D Canvas Renderer.
// Projects RCC, LCC, NCC nadirs accurately for any LAO/RAO angle on the annular S-curve
// (3-Cusp Coplanar at LAO 12° CAU 10° vs Cusp-Overlap LCC/RCC at RAO 16° CAU 24°),
// renders TAVI frame lattice, mm implantation depth scale, pigtail, stiff wire, PVL jet & S-curve inset.

import { buildTaviSCurve, COPLANAR_PRESETS } from './tavi-sim.js';

export function createTaviFluoro(canvas) {
  const ctx = canvas.getContext('2d');
  const sCurve = buildTaviSCurve();
  let state = null;
  let phase = 0;
  let rafId = 0;
  let destroyed = false;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(240, Math.round((rect.width || 440) * dpr));
    const h = Math.max(220, Math.round((rect.height || 410) * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }

  function draw() {
    if (!state) return;
    resize();
    const w = canvas.width;
    const h = canvas.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Radiographic intensifier field
    const bg = ctx.createRadialGradient(w * 0.48, h * 0.48, w * 0.08, w * 0.48, h * 0.48, w * 0.68);
    bg.addColorStop(0, '#d5dde7');
    bg.addColorStop(0.74, '#adb8c7');
    bg.addColorStop(1, '#6f7c8e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle spine & cardiac silhouette
    ctx.save();
    ctx.fillStyle = 'rgba(42, 54, 68, 0.14)';
    ctx.fillRect(w * 0.72, 0, w * 0.22, h);
    ctx.restore();

    const cx = w * 0.46;
    const cy = h * 0.54; // Annular plane Y!
    const pxPerMm = Math.min(w, h) / 68;
    const alphaDeg = state.params.laoRaoDeg;
    const betaDeg = state.params.craCauDeg;

    // 3 Cusp Nadirs in annular plane rotated by C-arm alpha:
    // At LAO +12° (3-Cusp Coplanar): NCC left, RCC center, LCC right (equidistant!).
    // At RAO -16° (Cusp-Overlap): NCC isolated left, LCC & RCC overlapped on the right!
    const deltaRad = ((alphaDeg - 12) * Math.PI) / 180;
    const rNadir = 12.2 * pxPerMm;
    const cusps = [
      { id: 'NCC', baseAng: Math.PI * 0.88 },
      { id: 'RCC', baseAng: Math.PI * 0.50 },
      { id: 'LCC', baseAng: Math.PI * 0.12 }
    ].map((c) => {
      const a = c.baseAng + deltaRad * 1.15;
      return { id: c.id, x: cx + Math.cos(a) * rNadir, y: cy };
    });

    // Aortic root & ascending aorta contrast shadow
    const contrastAlpha = state.devices.aortogramFlash ? 0.52 + 0.14 * Math.sin(phase * 2) : 0.24;
    ctx.save();
    ctx.fillStyle = `rgba(38, 48, 60, ${contrastAlpha})`;
    ctx.beginPath();
    ctx.moveTo(cx - 14 * pxPerMm, cy - 32 * pxPerMm);
    ctx.quadraticCurveTo(cx - 19 * pxPerMm, cy - 10 * pxPerMm, cx - 14 * pxPerMm, cy);
    ctx.lineTo(cx + 14 * pxPerMm, cy);
    ctx.quadraticCurveTo(cx + 19 * pxPerMm, cy - 10 * pxPerMm, cx + 14 * pxPerMm, cy - 32 * pxPerMm);
    ctx.closePath();
    ctx.fill();

    // Virtual Basal Ring (Annular Coplanar Line: horizontal dashed cyan)
    ctx.strokeStyle = 'rgba(2, 132, 199, 0.85)';
    ctx.lineWidth = 1.6 * dpr;
    ctx.setLineDash([6 * dpr, 4 * dpr]);
    ctx.beginPath();
    ctx.moveTo(cx - 24 * pxPerMm, cy);
    ctx.lineTo(cx + 24 * pxPerMm, cy);
    ctx.stroke();
    ctx.setLineDash([]);

    // Depth mm ruler below NCC nadir (0..8 mm)
    const rulerX = cx - 22 * pxPerMm;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.font = `700 ${9.5 * dpr}px ui-monospace, monospace`;
    for (let mm = 0; mm <= 8; mm += 2) {
      const ry = cy + mm * pxPerMm;
      ctx.beginPath();
      ctx.moveTo(rulerX - 4 * dpr, ry);
      ctx.lineTo(rulerX + 4 * dpr, ry);
      ctx.stroke();
      ctx.fillText(`${mm}mm`, rulerX - 31 * dpr, ry + 3 * dpr);
    }

    // Sinus nadir arcs + labels (NCC, RCC, LCC)
    cusps.forEach((c) => {
      ctx.strokeStyle = c.id === 'NCC' ? 'rgba(14, 116, 144, 0.9)' : 'rgba(30, 41, 59, 0.72)';
      ctx.lineWidth = 2.2 * dpr;
      ctx.beginPath();
      ctx.arc(c.x, c.y - 4.8 * pxPerMm, 5.2 * pxPerMm, Math.PI * 0.18, Math.PI * 0.82);
      ctx.stroke();
      ctx.fillStyle = c.id === 'NCC' ? '#0e7490' : '#1e293b';
      ctx.font = `800 ${10 * dpr}px system-ui, sans-serif`;
      ctx.fillText(c.id, c.x - 10 * dpr, c.y + 13 * dpr);
    });
    ctx.restore();

    // Pigtail Catheter in NCC
    if (state.devices.pigtailVisible) {
      const ncc = cusps[0];
      ctx.save();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.86)';
      ctx.lineWidth = 2.4 * dpr;
      ctx.beginPath();
      ctx.moveTo(ncc.x - 4 * pxPerMm, 0);
      ctx.quadraticCurveTo(ncc.x - 6 * pxPerMm, cy - 18 * pxPerMm, ncc.x, cy - 2 * pxPerMm);
      ctx.arc(ncc.x + 2.5 * pxPerMm, cy - 2.5 * pxPerMm, 2.5 * pxPerMm, Math.PI, Math.PI * 2.65);
      ctx.stroke();
      ctx.restore();
    }

    // Stiff LV Guidewire
    if (state.devices.stiffWireVisible) {
      ctx.save();
      ctx.strokeStyle = 'rgba(10, 14, 20, 0.9)';
      ctx.lineWidth = 1.6 * dpr;
      ctx.beginPath();
      ctx.moveTo(cx + 3 * pxPerMm, 0);
      ctx.quadraticCurveTo(cx + 1 * pxPerMm, cy - 14 * pxPerMm, cx, cy);
      ctx.quadraticCurveTo(cx - 2 * pxPerMm, cy + 16 * pxPerMm, cx - 10 * pxPerMm, cy + 24 * pxPerMm);
      ctx.arc(cx - 12 * pxPerMm, cy + 20 * pxPerMm, 4.5 * pxPerMm, Math.PI * 0.4, Math.PI * 1.9);
      ctx.stroke();
      ctx.restore();
    }

    // TAVI Prosthesis Radiopaque Frame Lattice
    if (state.devices.prosthesisVisible) {
      const isSev = state.platform.id === 'sev';
      const exp = state.devices.expansion;
      const depthPx = state.params.depthMm * pxPerMm;
      const hPx = (isSev ? 40 : 18) * pxPerMm;
      const yBot = cy + depthPx;
      const yTop = yBot - hPx;
      const halfW = (3.4 + 8.6 * exp) * pxPerMm;

      ctx.save();
      ctx.strokeStyle = 'rgba(12, 18, 28, 0.92)';
      ctx.lineWidth = 1.7 * dpr;
      const rows = isSev ? 6 : 3;
      const cols = 7;
      for (let r = 0; r < rows; r++) {
        const u0 = r / rows;
        const u1 = (r + 1) / rows;
        const ry0 = yBot - u0 * hPx;
        const ry1 = yBot - u1 * hPx;
        const w0 = halfW * (isSev ? (1 - 0.12 * Math.sin(u0 * Math.PI) + u0 * 0.16) : 1);
        const w1 = halfW * (isSev ? (1 - 0.12 * Math.sin(u1 * Math.PI) + u1 * 0.16) : 1);
        for (let c = 0; c < cols; c++) {
          const xL0 = cx - w0 + (2 * w0 * c) / cols;
          const xR0 = cx - w0 + (2 * w0 * (c + 1)) / cols;
          const xM1 = cx - w1 + (2 * w1 * (c + 0.5)) / cols;
          ctx.beginPath();
          ctx.moveTo(xL0, ry0);
          ctx.lineTo(xM1, ry1);
          ctx.lineTo(xR0, ry0);
          ctx.stroke();
        }
      }

      // Highlight bottom inflow depth line in red/amber if deep (> MS) or green if optimal
      const depthColor = state.risks.ppiLevel === 'high' ? '#e11d48' : (state.risks.ppiLevel === 'moderate' ? '#d97706' : '#059669');
      ctx.strokeStyle = depthColor;
      ctx.lineWidth = 2.4 * dpr;
      ctx.beginPath();
      ctx.moveTo(cx - halfW - 6 * dpr, yBot);
      ctx.lineTo(cx + halfW + 6 * dpr, yBot);
      ctx.stroke();

      // Paravalvular leak (PVL) dark contrast jet back into LVOT if mild/moderate!
      if (state.stepIndex >= 6 && state.risks.pvlLevel !== 'none') {
        const jetAlpha = state.risks.pvlLevel === 'moderate' ? 0.58 : 0.30;
        const jetLen = (state.risks.pvlLevel === 'moderate' ? 18 : 10) * pxPerMm;
        ctx.strokeStyle = `rgba(225, 29, 72, ${jetAlpha})`;
        ctx.lineWidth = (state.risks.pvlLevel === 'moderate' ? 5.5 : 3) * dpr;
        ctx.beginPath();
        ctx.moveTo(cx - halfW + 2 * dpr, cy);
        ctx.quadraticCurveTo(cx - halfW - 4 * dpr, cy + jetLen * 0.5, cx - halfW + 4 * dpr, cy + jetLen);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Bottom-right Coplanar S-Curve Mini-Plot!
    const boxW = 136 * dpr;
    const boxH = 74 * dpr;
    const bx = w - boxW - 10 * dpr;
    const by = h - boxH - 10 * dpr;
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 1.2 * dpr;
    ctx.fillRect(bx, by, boxW, boxH);
    ctx.strokeRect(bx, by, boxW, boxH);

    const mapX = (a) => bx + 12 * dpr + ((a + 50) / 100) * (boxW - 24 * dpr);
    const mapY = (b) => by + boxH - 14 * dpr - ((b + 38) / 60) * (boxH - 26 * dpr);

    // S-curve polyline
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.8 * dpr;
    ctx.beginPath();
    sCurve.forEach((pt, i) => {
      const px = mapX(pt.laoRaoDeg);
      const py = mapY(pt.craCauDeg);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();

    // Preset dots (Coplanar & Overlap)
    [COPLANAR_PRESETS.coplanar, COPLANAR_PRESETS.overlap].forEach((pr) => {
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.arc(mapX(pr.laoRaoDeg), mapY(pr.craCauDeg), 2.5 * dpr, 0, Math.PI * 2);
      ctx.fill();
    });
    // Live C-arm dot
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(mapX(alphaDeg), mapY(betaDeg), 4.0 * dpr, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#cbd5e1';
    ctx.font = `700 ${8.5 * dpr}px ui-monospace, monospace`;
    ctx.fillText('S-CURVE (RAO ← → LAO)', bx + 8 * dpr, by + 11 * dpr);
    ctx.restore();

    // Top-left Angulation HUD
    const side = alphaDeg >= 0 ? 'LAO' : 'RAO';
    const tilt = betaDeg >= 0 ? 'CRA' : 'CAU';
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.font = `800 ${11.5 * dpr}px ui-monospace, monospace`;
    ctx.fillText(`${side} ${Math.round(Math.abs(alphaDeg))}° · ${tilt} ${Math.round(Math.abs(betaDeg))}°`, 12 * dpr, 20 * dpr);
    ctx.font = `700 ${10 * dpr}px ui-monospace, monospace`;
    ctx.fillText(`DEPTH ${state.params.depthMm.toFixed(1)} mm · MS ${state.params.memSeptumMm.toFixed(1)} mm`, 12 * dpr, 35 * dpr);
    ctx.restore();
  }

  function loop() {
    if (destroyed) return;
    phase += 0.05;
    draw();
    rafId = requestAnimationFrame(loop);
  }
  loop();

  return {
    setState(next) {
      state = next;
      draw();
    },
    destroy() {
      destroyed = true;
      cancelAnimationFrame(rafId);
    }
  };
}
