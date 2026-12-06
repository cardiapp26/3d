// Coronary Bifurcation PCI · Realistic Clinical LAO 15° CRA 33° Coronary Angiogram & StentBoost Renderer.
// Features: authentic thoracic X-ray attenuation (blurred spine, cardiac shadow, diaphragm, ribs, quantum grain),
// EBU guiding catheter in LM ostium, anatomically tapering left coronary tree (LM, LAD, D1, D2, Septals, LCx, OM1/OM2)
// with feathered radiographic edges, dynamic Medina stenosis & resolution, guidewires, radiopaque balloon markers,
// and high-magnification StentBoost crown lattice view.

export function createBifurcationFluoro(canvas) {
  const ctx = canvas.getContext('2d');
  let state = null;
  let stentBoost = false;
  let pulsePhase = 0;
  let rafId = 0;
  let destroyed = false;

  // Pre-generate subtle radiographic quantum mottle noise tile once (zero per-frame allocation)
  const grainCanvas = document.createElement('canvas');
  grainCanvas.width = 128;
  grainCanvas.height = 128;
  const gctx = grainCanvas.getContext('2d');
  const gImg = gctx.createImageData(128, 128);
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < gImg.data.length; i += 4) {
    const v = 115 + Math.floor(rand() * 34);
    gImg.data[i] = v;
    gImg.data[i + 1] = v;
    gImg.data[i + 2] = v;
    gImg.data[i + 3] = 20;
  }
  gctx.putImageData(gImg, 0, 0);

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(260, Math.round((rect.width || 440) * dpr));
    const h = Math.max(220, Math.round((rect.height || 380) * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }

  /** Sample a Catmull-Rom-like smooth quadratic/cubic polyline with variable tapering radius & feathered X-ray edge. */
  function drawTaperedVessel(pts, rStart, rEnd, alpha, lesionFn = null) {
    if (pts.length < 2) return;
    // Subdivide smoothly
    const dense = [];
    const stepsPerSeg = 14;
    for (let s = 0; s < pts.length - 1; s++) {
      const p0 = pts[Math.max(0, s - 1)];
      const p1 = pts[s];
      const p2 = pts[s + 1];
      const p3 = pts[Math.min(pts.length - 1, s + 2)];
      for (let k = 0; k < stepsPerSeg; k++) {
        const t = k / stepsPerSeg;
        const t2 = t * t;
        const t3 = t2 * t;
        const x = 0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
        const y = 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
        dense.push([x, y]);
      }
    }
    dense.push(pts[pts.length - 1]);

    // Soft penumbra pass (realistic X-ray focal-spot blur) + dense inner contrast core
    const passes = [
      { mult: 1.48, a: alpha * 0.24 },
      { mult: 1.0, a: alpha * 0.88 }
    ];
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const pass of passes) {
      for (let i = 0; i < dense.length - 1; i++) {
        const u = i / (dense.length - 1);
        let r = rStart + (rEnd - rStart) * u;
        if (lesionFn) r *= lesionFn(u);
        ctx.strokeStyle = `rgba(20, 25, 32, ${pass.a})`;
        ctx.lineWidth = Math.max(0.8, r * 2 * pass.mult);
        ctx.beginPath();
        ctx.moveTo(dense[i][0], dense[i][1]);
        ctx.lineTo(dense[i + 1][0], dense[i + 1][1]);
        ctx.stroke();
      }
    }
    ctx.restore();
    return dense;
  }

  /** Draw fine radiopaque stent crown lattice along a curved path (razor sharp in StentBoost!). */
  function drawStentLatticeAlong(densePts, uStart, uEnd, widthPx, rings, alpha, boosted) {
    const i0 = Math.max(0, Math.floor(uStart * (densePts.length - 1)));
    const i1 = Math.min(densePts.length - 1, Math.ceil(uEnd * (densePts.length - 1)));
    if (i1 <= i0 + 1) return;

    ctx.save();
    ctx.strokeStyle = boosted ? `rgba(14, 18, 24, ${alpha})` : `rgba(28, 34, 42, ${alpha})`;
    ctx.lineWidth = boosted ? 1.55 : 0.95;
    ctx.lineJoin = 'round';

    for (let r = 0; r < rings; r++) {
      const f = (r + 0.5) / rings;
      const idx = Math.min(densePts.length - 2, Math.max(1, Math.round(i0 + f * (i1 - i0))));
      const pPrev = densePts[idx - 1];
      const pNext = densePts[idx + 1];
      const cx = densePts[idx][0];
      const cy = densePts[idx][1];
      const dx = pNext[0] - pPrev[0];
      const dy = pNext[1] - pPrev[1];
      const d = Math.hypot(dx, dy) || 1;
      const ux = dx / d;
      const uy = dy / d;
      const nx = -uy;
      const ny = ux;
      const amp = boosted ? widthPx * 0.24 : widthPx * 0.22;

      ctx.beginPath();
      const teeth = 8;
      for (let k = 0; k <= teeth; k++) {
        const s = -0.5 + k / teeth;
        const zig = (k % 2 === 0 ? -1 : 1) * amp;
        const px = cx + ux * zig + nx * s * widthPx;
        const py = cy + uy * zig + ny * s * widthPx;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawThoraxBackground(w, h, dpr) {
    // Authentic flat-panel radiographic base (bright lung fields, darker mediastinum/spine/diaphragm)
    const bg = ctx.createRadialGradient(w * 0.52, h * 0.48, w * 0.06, w * 0.52, h * 0.48, w * 0.72);
    if (stentBoost) {
      bg.addColorStop(0, '#c8d0da');
      bg.addColorStop(1, '#9ca6b4');
    } else {
      bg.addColorStop(0, '#cbd3dd');
      bg.addColorStop(0.55, '#a8b2bf');
      bg.addColorStop(1, '#687382');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    if (!stentBoost) {
      ctx.save();
      // Soft thoracic spine shadow (left side in LAO 15°)
      const spineGrad = ctx.createLinearGradient(w * 0.04, 0, w * 0.30, 0);
      spineGrad.addColorStop(0, 'rgba(30, 38, 48, 0.44)');
      spineGrad.addColorStop(0.55, 'rgba(36, 44, 56, 0.32)');
      spineGrad.addColorStop(1, 'rgba(36, 44, 56, 0)');
      ctx.fillStyle = spineGrad;
      ctx.fillRect(0, 0, w * 0.32, h);

      // Soft vertebral body blocks (blurred)
      ctx.filter = `blur(${6 * dpr}px)`;
      ctx.fillStyle = 'rgba(28, 34, 44, 0.22)';
      for (let v = 0; v < 6; v++) {
        ctx.fillRect(w * 0.06, h * (0.04 + v * 0.165), w * 0.14, h * 0.115);
      }

      // Soft curved posterior ribs
      ctx.strokeStyle = 'rgba(42, 50, 62, 0.18)';
      ctx.lineWidth = 10 * dpr;
      for (let i = 0; i < 6; i++) {
        const y0 = h * (0.06 + i * 0.16);
        ctx.beginPath();
        ctx.moveTo(w * 0.12, y0);
        ctx.bezierCurveTo(w * 0.44, y0 - h * 0.08, w * 0.76, y0 + h * 0.02, w * 1.04, y0 + h * 0.15);
        ctx.stroke();
      }

      // Cardiac silhouette shadow (where coronary tree lives)
      const heartGrad = ctx.createRadialGradient(w * 0.56, h * 0.58, w * 0.04, w * 0.56, h * 0.58, w * 0.38);
      heartGrad.addColorStop(0, 'rgba(38, 46, 58, 0.34)');
      heartGrad.addColorStop(0.75, 'rgba(38, 46, 58, 0.18)');
      heartGrad.addColorStop(1, 'rgba(38, 46, 58, 0)');
      ctx.fillStyle = heartGrad;
      ctx.fillRect(0, 0, w, h);

      // Diaphragm dome at bottom-left/center (typical in CRA 33° view!)
      ctx.fillStyle = 'rgba(26, 32, 42, 0.38)';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.76);
      ctx.quadraticCurveTo(w * 0.42, h * 0.66, w, h * 0.88);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
      ctx.filter = 'none';
      ctx.restore();
    }
  }

  function draw() {
    if (!state) return;
    resize();
    const w = canvas.width;
    const h = canvas.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    drawThoraxBackground(w, h, dpr);

    // Subtle systolic cardiac motion wobble
    const beatShift = Math.sin(pulsePhase) * (stentBoost ? 0.5 : 1.8) * dpr;
    const angleDeg = state.anatomy.angleDeg || 50;
    const angleScale = (angleDeg - 50) * 0.011;

    ctx.save();
    if (stentBoost) {
      // Digital 2.6× zoom locked onto the LAD–D1 bifurcation!
      const focusX = w * 0.51;
      const focusY = h * 0.42;
      ctx.translate(w * 0.5, h * 0.5);
      ctx.scale(2.55, 2.55);
      ctx.translate(-focusX, -focusY);
    }

    // Anatomical LAO 15° CRA 33° Left Coronary Tree coordinates (normalized to canvas w, h)
    const P = (nx, ny) => [nx * w + beatShift, ny * h + beatShift * 0.6];
    const lmOstium = P(0.37, 0.24);
    const lmBif = P(0.45, 0.30);
    const bifPt = P(0.52, 0.43); // LAD–D1 bifurcation!

    const ladPts = [
      lmOstium,
      lmBif,
      P(0.49, 0.36),
      bifPt,
      P(0.54, 0.53),
      P(0.52, 0.68),
      P(0.47, 0.82),
      P(0.41, 0.92)
    ];

    const d1Pts = [
      bifPt,
      P(0.61, 0.46 - angleScale),
      P(0.71, 0.53 - angleScale * 1.4),
      P(0.80, 0.63 - angleScale * 1.6),
      P(0.87, 0.74 - angleScale * 1.6)
    ];

    const d2Pts = [
      P(0.54, 0.57),
      P(0.63, 0.64),
      P(0.71, 0.74),
      P(0.77, 0.85)
    ];

    const lcxPts = [
      lmBif,
      P(0.39, 0.38),
      P(0.32, 0.48),
      P(0.28, 0.61),
      P(0.30, 0.75)
    ];

    const om1Pts = [
      P(0.34, 0.45),
      P(0.26, 0.53),
      P(0.20, 0.64),
      P(0.18, 0.76)
    ];

    const om2Pts = [
      P(0.29, 0.59),
      P(0.24, 0.69),
      P(0.23, 0.82)
    ];

    const pxScale = Math.min(w, h) / 140; // realistic slim angiographic caliber!
    const contrastAlpha = stentBoost ? 0.14 : (0.78 + 0.10 * Math.sin(pulsePhase * 0.7));
    const mvComp = state.plaqueCompression?.mv || 0;
    const sbComp = state.plaqueCompression?.sb || 0;

    // 1. EBU Guiding Catheter descending from aortic arch cleanly into LM ostium
    if (!stentBoost) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(18, 23, 30, 0.90)';
      ctx.lineWidth = 3.4 * dpr;
      ctx.beginPath();
      ctx.moveTo(w * 0.34, -8);
      ctx.bezierCurveTo(w * 0.27, h * 0.11, w * 0.24, h * 0.21, lmOstium[0], lmOstium[1]);
      ctx.stroke();
      // Subtle translucent catheter inner lumen
      ctx.strokeStyle = 'rgba(175, 185, 198, 0.38)';
      ctx.lineWidth = 1.1 * dpr;
      ctx.stroke();
      ctx.restore();
    }

    // 2. Background Branches (LCx, OM1, OM2, D2, Septal perforators)
    if (!stentBoost) {
      drawTaperedVessel(lcxPts, 2.2 * pxScale, 0.7 * pxScale, contrastAlpha * 0.82);
      drawTaperedVessel(om1Pts, 1.5 * pxScale, 0.5 * pxScale, contrastAlpha * 0.74);
      drawTaperedVessel(om2Pts, 1.2 * pxScale, 0.45 * pxScale, contrastAlpha * 0.68);
      drawTaperedVessel(d2Pts, 1.3 * pxScale, 0.45 * pxScale, contrastAlpha * 0.74);

      // 3 fine septal perforators branching leftward off LAD
      [[0.51, 0.46, 0.43, 0.53], [0.53, 0.56, 0.44, 0.64], [0.51, 0.66, 0.43, 0.73]].forEach(([x0, y0, x1, y1]) => {
        drawTaperedVessel([P(x0, y0), P((x0 + x1) * 0.5, (y0 + y1) * 0.5 + 0.015), P(x1, y1)], 0.75 * pxScale, 0.25 * pxScale, contrastAlpha * 0.65);
      });
    }

    // 3. Main LAD (LM -> Prox LAD -> Bifurcation -> Distal LAD) with real Medina hourglass stenosis
    const ladDense = drawTaperedVessel(
      ladPts,
      state.anatomy.pmvDiamMm * 0.62 * pxScale,
      0.55 * pxScale,
      contrastAlpha,
      (u) => {
        // Gentle ostial engagement taper at the guiding catheter tip (u < 0.05)
        const ostialEntry = u < 0.05 ? 0.58 + (u / 0.05) * 0.42 : 1;
        // Proximal LAD plaque around u = 0.34, distal LAD plaque around u = 0.49 (bifPt is at u = 3/7 ≈ 0.429)
        const p1 = state.anatomy.plaque.pmv * Math.exp(-Math.pow((u - 0.34) / 0.055, 2));
        const p2 = state.anatomy.plaque.dmv * Math.exp(-Math.pow((u - 0.49) / 0.055, 2));
        const pinch = Math.max(p1, p2) * (1 - mvComp * 0.92) * 0.76;
        return ostialEntry * Math.max(0.24, 1 - pinch);
      }
    );

    // 4. First Diagonal (D1) with ostial Medina stenosis / T-TAP dissection pinch
    const d1Dense = drawTaperedVessel(
      d1Pts,
      state.anatomy.sbDiamMm * 0.62 * pxScale,
      0.45 * pxScale,
      state.dissectionFlap ? contrastAlpha * 0.58 : contrastAlpha,
      (u) => {
        const pSb = state.anatomy.plaque.sb * Math.exp(-Math.pow((u - 0.16) / 0.09, 2)) * (1 - sbComp * 0.92) * 0.76;
        const diss = state.dissectionFlap && u > 0.05 && u < 0.32 ? 0.52 : 0;
        return Math.max(0.22, 1 - Math.min(0.82, pSb + diss));
      }
    );

    // 5. Fine 0.014" Radiopaque Guidewires (tracked precisely along LAD & D1 curves!)
    const drawWireAlong = (dense, uMax, color) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = (stentBoost ? 0.95 : 1.0) * dpr;
      ctx.beginPath();
      const n = Math.floor(uMax * (dense.length - 1));
      for (let i = 0; i <= n; i++) {
        if (i === 0) ctx.moveTo(dense[i][0], dense[i][1]);
        else ctx.lineTo(dense[i][0], dense[i][1]);
      }
      ctx.stroke();
      ctx.restore();
    };
    if (state.wires.lad.visible) {
      drawWireAlong(ladDense, 0.88, stentBoost ? 'rgba(146, 98, 12, 0.92)' : 'rgba(16, 20, 26, 0.72)');
    }
    if (state.wires.d1.visible) {
      // Proximal portion in LM/LAD seamlessly reaching bifPt (u = 3/7 ≈ 0.429) + branch into D1
      drawWireAlong(ladDense, 3 / 7, stentBoost ? 'rgba(13, 128, 118, 0.92)' : 'rgba(16, 20, 26, 0.72)');
      drawWireAlong(d1Dense, 0.84, stentBoost ? 'rgba(13, 128, 118, 0.92)' : 'rgba(16, 20, 26, 0.72)');
    }

    // 6. Radiopaque Stent Lattices (vividly enhanced in StentBoost!)
    const strutAlpha = stentBoost ? 0.92 : 0.38;
    if (state.mvStent.visible) {
      drawStentLatticeAlong(ladDense, 0.27, 0.56, state.mvStent.proxDiamMm * 1.15 * pxScale, 12, strutAlpha, stentBoost);
    }
    if (state.sbStent.visible) {
      drawStentLatticeAlong(d1Dense, 0.02, 0.44, state.sbStent.diamMm * 1.12 * pxScale, 9, strutAlpha, stentBoost);
    }

    // 7. Balloons + Sharp Radiopaque Marker Dots
    const drawBalloonOn = (dense, u0, u1, diamMm, inflation) => {
      const i0 = Math.max(0, Math.floor(u0 * (dense.length - 1)));
      const i1 = Math.min(dense.length - 1, Math.floor(u1 * (dense.length - 1)));
      ctx.save();
      ctx.strokeStyle = 'rgba(20, 32, 48, 0.34)';
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(2, diamMm * 1.1 * pxScale * (0.35 + 0.65 * inflation));
      ctx.beginPath();
      for (let i = i0; i <= i1; i++) {
        if (i === i0) ctx.moveTo(dense[i][0], dense[i][1]);
        else ctx.lineTo(dense[i][0], dense[i][1]);
      }
      ctx.stroke();
      ctx.fillStyle = '#070a10';
      [dense[i0], dense[i1]].forEach(([mx, my]) => {
        ctx.beginPath();
        ctx.arc(mx, my, (stentBoost ? 2.1 : 2.3) * dpr, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    };
    if (state.balloons.mv.visible) {
      const isPot = state.balloons.mv.kind === 'pot' || state.balloons.mv.kind === 'repot';
      drawBalloonOn(ladDense, isPot ? 0.27 : 0.28, isPot ? 0.425 : 0.55, state.balloons.mv.diamMm, state.balloons.mv.inflation);
    }
    if (state.balloons.sb.visible) {
      drawBalloonOn(d1Dense, 0.03, 0.36, state.balloons.sb.diamMm, state.balloons.sb.inflation);
    }

    ctx.restore();

    // 8. Radiographic Quantum Mottle Grain + Collimated Detector Vignette
    ctx.save();
    const pattern = ctx.createPattern(grainCanvas, 'repeat');
    if (pattern) {
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, w, h);
    }
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.38, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(8, 12, 18, 0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    // Crisp clinical DICOM-style corner overlay
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.font = `800 ${11 * dpr}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.fillText(stentBoost ? 'STENTBOOST · MAG 2.6×' : 'LAO 15° · CRA 33°', 12 * dpr, 20 * dpr);
    ctx.font = `700 ${10 * dpr}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.fillText(`LAD ${state.anatomy.pmvDiamMm.toFixed(2)}/${state.anatomy.dmvDiamMm.toFixed(1)} · D1 ${state.anatomy.sbDiamMm.toFixed(1)} mm`, 12 * dpr, h - 12 * dpr);
    ctx.fillText('15 fps · CINE', w - 84 * dpr, 20 * dpr);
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
