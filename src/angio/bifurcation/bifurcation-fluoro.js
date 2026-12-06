// Coronary Bifurcation PCI · Simulated Fluoroscopy (LAO 15° CRA 33°) & Stent Boost 2D Canvas.
// Draws guiding catheter, population coronary tree (LM, LAD, D1, D2, LCx), dynamic contrast opacification,
// bifurcation stenosis resolution, radiopaque stent crowns, balloon markers, and Stent Boost zoom.

export function createBifurcationFluoro(canvas) {
  const ctx = canvas.getContext('2d');
  let state = null;
  let stentBoost = false;
  let pulsePhase = 0;
  let rafId = 0;
  let destroyed = false;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(240, Math.round((rect.width || 440) * dpr));
    const h = Math.max(200, Math.round((rect.height || 360) * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }

  function drawStentLattice(x0, y0, x1, y1, widthPx, rings, alpha, highlight = false) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    if (len < 1) return;
    const ux = dx / len;
    const uy = dy / len;
    const nx = -uy;
    const ny = ux;

    ctx.save();
    ctx.strokeStyle = highlight ? `rgba(22, 28, 36, ${alpha})` : `rgba(30, 38, 48, ${alpha})`;
    ctx.lineWidth = highlight ? 2.1 : 1.3;
    ctx.lineJoin = 'round';

    for (let r = 0; r < rings; r++) {
      const s = (r + 0.5) / rings;
      const cx = x0 + dx * s;
      const cy = y0 + dy * s;
      const step = len / rings * 0.42;
      ctx.beginPath();
      const teeth = 6;
      for (let k = 0; k <= teeth; k++) {
        const f = -0.5 + k / teeth;
        const zig = (k % 2 === 0 ? -1 : 1) * step;
        const px = cx + ux * zig + nx * f * widthPx;
        const py = cy + uy * zig + ny * f * widthPx;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function draw() {
    if (!state) return;
    resize();
    const w = canvas.width;
    const h = canvas.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Radiographic background (soft intensifier vignette)
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.08, w * 0.5, h * 0.5, w * 0.68);
    if (stentBoost) {
      grad.addColorStop(0, '#dde4ec');
      grad.addColorStop(1, '#adb8c6');
    } else {
      grad.addColorStop(0, '#cfd8e3');
      grad.addColorStop(0.72, '#a8b4c4');
      grad.addColorStop(1, '#707d8f');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle lung/rib & spine shadows in normal fluoro
    if (!stentBoost) {
      ctx.save();
      ctx.fillStyle = 'rgba(40, 52, 68, 0.14)';
      ctx.fillRect(w * 0.02, 0, w * 0.18, h);
      ctx.strokeStyle = 'rgba(60, 72, 88, 0.10)';
      ctx.lineWidth = 14 * dpr;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(0, h * (0.18 + i * 0.22));
        ctx.quadraticCurveTo(w * 0.5, h * (0.06 + i * 0.22), w, h * (0.24 + i * 0.22));
        ctx.stroke();
      }
      ctx.restore();
    }

    const angleRad = ((state.anatomy.angleDeg || 50) * Math.PI) / 180;
    const zoom = stentBoost ? 2.45 : 1.0;
    const cx = w * 0.52;
    const cy = h * 0.48;
    const pxPerMm = (Math.min(w, h) / 48) * zoom;

    // Bifurcation frame in LAO 15 CRA 33 screen projection:
    // LAD runs down-right (+28° from horizontal), D1 branches right-upward
    const ladAng = 0.58; // radians
    const d1Ang = ladAng - angleRad * 0.85;
    const toPt = (xMm, yMm = 0) => [
      cx + (xMm * Math.cos(ladAng) - yMm * Math.sin(ladAng)) * pxPerMm,
      cy + (xMm * Math.sin(ladAng) + yMm * Math.cos(ladAng)) * pxPerMm
    ];
    const toSbPt = (sMm) => [
      cx + sMm * Math.cos(d1Ang) * pxPerMm,
      cy + sMm * Math.sin(d1Ang) * pxPerMm
    ];

    const contrastAlpha = stentBoost ? 0.13 : (0.72 + 0.14 * Math.sin(pulsePhase));
    const mvComp = state.plaqueCompression?.mv || 0;
    const sbComp = state.plaqueCompression?.sb || 0;

    // Background coronary tree (LM, LCx, D2) in standard fluoro
    if (!stentBoost) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      // Guiding catheter entering LM from top-left
      const [lmX, lmY] = toPt(-18, -1);
      ctx.strokeStyle = 'rgba(22, 28, 36, 0.88)';
      ctx.lineWidth = 3.8 * dpr;
      ctx.beginPath();
      ctx.moveTo(w * 0.22, -10);
      ctx.quadraticCurveTo(w * 0.20, h * 0.20, lmX, lmY);
      ctx.stroke();

      // LCx & OM branches
      ctx.strokeStyle = `rgba(38, 46, 58, ${contrastAlpha * 0.62})`;
      ctx.lineWidth = 4.2 * dpr;
      ctx.beginPath();
      ctx.moveTo(lmX, lmY);
      ctx.quadraticCurveTo(lmX - 4 * pxPerMm, lmY + 12 * pxPerMm, lmX + 2 * pxPerMm, lmY + 24 * pxPerMm);
      ctx.stroke();

      // Distal LAD continuation + D2
      const [dEndX, dEndY] = toPt(14);
      ctx.lineWidth = 3.2 * dpr;
      ctx.beginPath();
      ctx.moveTo(dEndX, dEndY);
      ctx.quadraticCurveTo(dEndX + 8 * pxPerMm, dEndY + 7 * pxPerMm, dEndX + 14 * pxPerMm, dEndY + 16 * pxPerMm);
      ctx.stroke();
      ctx.restore();
    }

    // Main LAD vessel contrast column (with stenosis pinch before stenting)
    ctx.save();
    ctx.lineCap = 'round';
    const proxW = state.anatomy.pmvDiamMm * pxPerMm;
    const distW = state.anatomy.dmvDiamMm * pxPerMm;
    const sbW = state.anatomy.sbDiamMm * pxPerMm;

    // Draw proximal -> distal LAD segmented so lesion narrows realistically
    const segs = 28;
    for (let i = 0; i < segs; i++) {
      const x0 = -15 + (30 * i) / segs;
      const x1 = -15 + (30 * (i + 1)) / segs;
      const xm = (x0 + x1) * 0.5;
      const baseW = xm < 0 ? proxW : distW;
      const lesion = (xm < 0 ? state.anatomy.plaque.pmv : state.anatomy.plaque.dmv)
        * Math.exp(-Math.pow((xm + (xm < 0 ? 3.0 : -3.4)) / 4.0, 2))
        * (1 - mvComp * 0.92);
      const wSeg = Math.max(1.8 * dpr, baseW * (1 - lesion * 0.72));
      const [ax, ay] = toPt(x0);
      const [bx, by] = toPt(x1);
      ctx.strokeStyle = `rgba(34, 42, 54, ${contrastAlpha})`;
      ctx.lineWidth = wSeg;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
    }

    // D1 side-branch contrast column
    const sbSegs = 20;
    for (let i = 0; i < sbSegs; i++) {
      const s0 = (13.5 * i) / sbSegs;
      const s1 = (13.5 * (i + 1)) / sbSegs;
      const sm = (s0 + s1) * 0.5;
      const lesion = state.anatomy.plaque.sb * Math.exp(-Math.pow((sm - 3.6) / 3.4, 2)) * (1 - sbComp * 0.92);
      const dissPinch = state.dissectionFlap && sm > 1.0 && sm < 4.8 ? 0.55 : 0;
      const wSeg = Math.max(1.5 * dpr, sbW * (1 - Math.min(0.85, lesion * 0.72 + dissPinch)));
      const [ax, ay] = toSbPt(s0);
      const [bx, by] = toSbPt(s1);
      ctx.strokeStyle = `rgba(34, 42, 54, ${state.dissectionFlap ? contrastAlpha * 0.55 : contrastAlpha})`;
      ctx.lineWidth = wSeg;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
    }
    ctx.restore();

    // Guidewires (radiopaque fine dark filaments)
    ctx.save();
    ctx.lineWidth = (stentBoost ? 1.8 : 1.2) * dpr;
    if (state.wires.lad.visible) {
      const [a0, b0] = toPt(-16);
      const [a1, b1] = toPt(15);
      ctx.strokeStyle = stentBoost ? 'rgba(180, 120, 12, 0.9)' : 'rgba(18, 22, 28, 0.85)';
      ctx.beginPath();
      ctx.moveTo(a0, b0);
      ctx.lineTo(a1, b1);
      ctx.stroke();
    }
    if (state.wires.d1.visible) {
      const [a0, b0] = toPt(-16);
      const [am, bm] = toPt(0);
      const [a1, b1] = toSbPt(13.2);
      ctx.strokeStyle = stentBoost ? 'rgba(13, 148, 136, 0.92)' : 'rgba(18, 22, 28, 0.82)';
      ctx.beginPath();
      ctx.moveTo(a0, b0);
      ctx.quadraticCurveTo(am, bm, a1, b1);
      ctx.stroke();
    }
    ctx.restore();

    // Radiopaque Stent Lattices (vivid in Stent Boost!)
    const strutAlpha = stentBoost ? 0.92 : 0.42;
    if (state.mvStent.visible) {
      const [p0x, p0y] = toPt(-9.5);
      const [p1x, p1y] = toPt(9.5);
      const wPx = ((state.mvStent.proxDiamMm + state.mvStent.distDiamMm) * 0.5) * pxPerMm;
      drawStentLattice(p0x, p0y, p1x, p1y, wPx, 11, strutAlpha, stentBoost);
    }
    if (state.sbStent.visible) {
      const sStart = state.sbStent.bareHeelMm > 0 ? 1.8 : -state.sbStent.protrusionMm * (1 - state.sbStent.crush * 0.75);
      const [s0x, s0y] = toSbPt(sStart);
      const [s1x, s1y] = toSbPt(10.5);
      drawStentLattice(s0x, s0y, s1x, s1y, state.sbStent.diamMm * pxPerMm, 8, strutAlpha, stentBoost);
    }

    // Balloons + dark radiopaque markers
    const drawBalloonMarkers = (b, isSb) => {
      if (!b.visible) return;
      const pStart = b.posMm - b.lenMm * 0.45;
      const pEnd = b.posMm + b.lenMm * 0.45;
      const [x0, y0] = isSb ? toSbPt(pStart) : toPt(pStart);
      const [x1, y1] = isSb ? toSbPt(pEnd) : toPt(pEnd);
      // Translucent contrast-filled balloon shadow
      ctx.save();
      ctx.strokeStyle = 'rgba(25, 45, 72, 0.36)';
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(3, b.diamMm * pxPerMm * (0.4 + 0.6 * b.inflation));
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      // Sharp black radiopaque markers
      ctx.fillStyle = '#090d14';
      [[x0, y0], [x1, y1]].forEach(([mx, my]) => {
        ctx.beginPath();
        ctx.arc(mx, my, (stentBoost ? 3.8 : 2.6) * dpr, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    };
    drawBalloonMarkers(state.balloons.mv, false);
    drawBalloonMarkers(state.balloons.sb, true);

    // HUD corner annotations
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.font = `700 ${11 * dpr}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.fillText(stentBoost ? 'STENT BOOST · MAG 2.5×' : 'LAO 15° · CRA 33°', 12 * dpr, 20 * dpr);
    ctx.fillText(`LAD ${state.anatomy.pmvDiamMm.toFixed(2)}/${state.anatomy.dmvDiamMm.toFixed(1)} · D1 ${state.anatomy.sbDiamMm.toFixed(1)} mm`, 12 * dpr, h - 12 * dpr);
    ctx.restore();
  }

  function loop() {
    if (destroyed) return;
    pulsePhase += 0.045;
    draw();
    rafId = requestAnimationFrame(loop);
  }
  loop();

  return {
    setState(next) {
      state = next;
      draw();
    },
    setStentBoost(enabled) {
      stentBoost = Boolean(enabled);
      draw();
    },
    destroy() {
      destroyed = true;
      cancelAnimationFrame(rafId);
    }
  };
}
