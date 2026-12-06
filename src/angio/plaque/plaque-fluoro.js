// Dual-Mode Clinical Visualizer for Scoring & Cutting Balloon PCI:
// 1. Live High-Resolution OCT Cross-Section (sharp-bordered calcium arc, 3-axis micro-blade/scoring incisions,
//    focal hoop stress vectors, fracture fissures, dog-boning/dissection flap, final DES struts + shadows).
// 2. Clinical LAO 15° CRA 33° Coronary Fluoroscopy (radiopaque calcified tram-tracks, balloon dog-boning vs uniform expansion).

const TAU = Math.PI * 2;

export function createPlaqueVisualizer(canvas) {
  const ctx = canvas.getContext('2d');
  let state = null;
  let mode = 'oct'; // 'oct' | 'fluoro'
  let pulse = 0;
  let rafId = 0;
  let destroyed = false;

  // Pre-generate subtle noise tile once
  const grainCanvas = document.createElement('canvas');
  grainCanvas.width = 128;
  grainCanvas.height = 128;
  const gctx = grainCanvas.getContext('2d');
  const gImg = gctx.createImageData(128, 128);
  let seed = 4242;
  const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < gImg.data.length; i += 4) {
    const v = 110 + Math.floor(rand() * 38);
    gImg.data[i] = v;
    gImg.data[i + 1] = v;
    gImg.data[i + 2] = v;
    gImg.data[i + 3] = 20;
  }
  gctx.putImageData(gImg, 0, 0);

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(280, Math.round((rect.width || 440) * dpr));
    const h = Math.max(240, Math.round((rect.height || 380) * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    return { w, h, dpr };
  }

  function drawOct(w, h, dpr) {
    const cx = w * 0.5;
    const cy = h * 0.51;
    const maxR = Math.min(w, h) * 0.41;

    // Warm dark sepia OCT background
    const bg = ctx.createRadialGradient(cx, cy, maxR * 0.1, cx, cy, maxR * 1.35);
    bg.addColorStop(0, '#120d08');
    bg.addColorStop(0.75, '#1d140c');
    bg.addColorStop(1, '#090705');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const { anatomy, balloon, plaque, stent, metrics } = state;
    const rEel = maxR * 0.88;
    const rMediaInner = maxR * 0.78;
    const arcRad = (anatomy.calciumArcDeg * Math.PI) / 180;

    // 1. Adventitia & Media (classic bright-dark-bright 3-layer OCT wall)
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, maxR, 0, TAU);
    ctx.fillStyle = 'rgba(136, 86, 42, 0.24)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, rEel, 0, TAU);
    ctx.fillStyle = 'rgba(196, 134, 68, 0.48)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, rMediaInner, 0, TAU);
    ctx.fillStyle = 'rgba(72, 42, 20, 0.72)';
    ctx.fill();

    // 2. Sculpted Intimal Plaque + Sharp-Bordered OCT Calcium Plate!
    const lumenRadiusAt = (ang) => {
      let dAng = Math.atan2(Math.sin(ang + Math.PI * 0.5), Math.cos(ang + Math.PI * 0.5));
      const inCalc = Math.abs(dAng) <= arcRad * 0.52;
      const calcW = inCalc ? 1.0 : Math.max(0.32, Math.exp(-Math.pow((Math.abs(dAng) - arcRad * 0.5) / 0.55, 2)));
      const maxSten = rMediaInner * (state.lesion.stenosisPct / 100) * 0.62;
      const retained = 1 - plaque.expansion * (state.deviceId === 'plain-nc' ? 0.52 : 0.78);
      let thick = maxSten * calcW * retained;

      // Carve 3 sharp radial OCT fracture fissures along blade/scoring axes!
      if (plaque.fractureDepth > 0.05 && plaque.fractureCount > 0) {
        for (let k = 0; k < plaque.fractureCount; k++) {
          const ba = -Math.PI * 0.5 + (k * TAU) / plaque.fractureCount;
          const diff = Math.abs(Math.atan2(Math.sin(ang - ba), Math.cos(ang - ba)));
          if (diff < 0.22) {
            thick *= 1 - Math.exp(-Math.pow(diff / 0.075, 2)) * plaque.fractureDepth * 0.92;
          }
        }
      }
      return Math.max(maxR * 0.16, rMediaInner - thick);
    };

    // Draw bright fibrous / neointimal plaque layer
    ctx.beginPath();
    ctx.arc(cx, cy, rMediaInner, 0, TAU);
    ctx.fillStyle = anatomy.isIsr ? 'rgba(202, 152, 118, 0.76)' : 'rgba(222, 166, 98, 0.78)';
    ctx.fill();

    // Draw sharp-bordered signal-poor OCT Calcium Plate (classic dark patch with crisp white border!)
    const startA = -Math.PI * 0.5 - arcRad * 0.5;
    const endA = -Math.PI * 0.5 + arcRad * 0.5;
    const rCalcOut = rMediaInner - maxR * 0.03;
    const rCalcIn = rMediaInner - maxR * (0.24 * (1 - plaque.expansion * 0.35));
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, rCalcOut, startA, endA);
    ctx.arc(cx, cy, rCalcIn, endA, startA, true);
    ctx.closePath();
    ctx.fillStyle = 'rgba(28, 22, 18, 0.88)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 226, 178, 0.82)';
    ctx.lineWidth = 1.6 * dpr;
    ctx.stroke();
    ctx.restore();

    // Carve glowing calcium fracture cracks splitting right through the calcium plate!
    if (plaque.fractureDepth > 0.1 && plaque.fractureCount > 0) {
      for (let k = 0; k < plaque.fractureCount; k++) {
        const ba = -Math.PI * 0.5 + (k * TAU) / plaque.fractureCount;
        const rIn = lumenRadiusAt(ba);
        const rCrack = rIn + (rMediaInner - rIn) * plaque.fractureDepth * 0.96;
        ctx.save();
        ctx.strokeStyle = '#090705';
        ctx.lineWidth = (state.deviceId === 'cutting' ? 3.2 : 4.2) * dpr;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ba) * (rIn - 2 * dpr), cy + Math.sin(ba) * (rIn - 2 * dpr));
        ctx.lineTo(cx + Math.cos(ba) * rCrack, cy + Math.sin(ba) * rCrack);
        ctx.stroke();
        // Crisp bright OCT edge highlight along the controlled fracture walls
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
        ctx.lineWidth = 1.0 * dpr;
        ctx.stroke();
        ctx.restore();
      }
    }

    // 3. Dark cleared blood lumen cavity (OCT contrast flush!)
    ctx.beginPath();
    const segs = 96;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * TAU;
      const r = lumenRadiusAt(a);
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = '#070606';
    ctx.fill();
    ctx.strokeStyle = 'rgba(245, 198, 128, 0.65)';
    ctx.lineWidth = 1.2 * dpr;
    ctx.stroke();

    // 4. Uncontrolled Edge Dissection Flap (Plain NC balloon!)
    if (plaque.dissectionFlap > 0.1) {
      const f = plaque.dissectionFlap;
      const da = endA + 0.08;
      const r0 = lumenRadiusAt(da);
      ctx.save();
      ctx.strokeStyle = '#ef4444';
      ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
      ctx.lineWidth = 2.0 * dpr;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(da) * (r0 + 8 * dpr), cy + Math.sin(da) * (r0 + 8 * dpr));
      ctx.quadraticCurveTo(
        cx + Math.cos(da + 0.18) * (r0 - 16 * dpr * f),
        cy + Math.sin(da + 0.18) * (r0 - 16 * dpr * f),
        cx + Math.cos(da + 0.32) * (r0 - 4 * dpr),
        cy + Math.sin(da + 0.32) * (r0 - 4 * dpr)
      );
      ctx.stroke();
      ctx.restore();
    }

    // 5. Balloon + Blades / Scoring Wires + Focal Hoop Stress Vectors
    if (balloon.visible) {
      const rBal = maxR * (0.14 + 0.50 * balloon.inflation) * (1 - balloon.dogBoning * 0.24);
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, rBal, 0, TAU);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.15)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.72)';
      ctx.lineWidth = 1.6 * dpr;
      ctx.stroke();

      // Focal-force elements biting into the plaque at 120°!
      if (balloon.bladeCount > 0 && balloon.elementKind !== 'none') {
        for (let k = 0; k < balloon.bladeCount; k++) {
          const ba = -Math.PI * 0.5 + (k * TAU) / balloon.bladeCount;
          const bx = cx + Math.cos(ba) * rBal;
          const by = cy + Math.sin(ba) * rBal;
          const tipR = rBal + (balloon.elementKind === 'blades' ? 11 : 6.5) * dpr * balloon.elementsExposed;
          const tx = cx + Math.cos(ba) * tipR;
          const ty = cy + Math.sin(ba) * tipR;

          // Glowing focal stress fan (25x / 18x concentration!)
          if (balloon.inflation > 0.3) {
            const glow = ctx.createRadialGradient(tx, ty, 1 * dpr, tx, ty, 16 * dpr);
            glow.addColorStop(0, 'rgba(251, 146, 60, 0.85)');
            glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(tx, ty, 16 * dpr, 0, TAU);
            ctx.fill();
          }

          if (balloon.elementKind === 'blades') {
            // Razor metallic micro-blade wedge
            ctx.strokeStyle = '#f8fafc';
            ctx.lineWidth = 2.6 * dpr;
            ctx.beginPath();
            ctx.moveTo(bx, by);
            ctx.lineTo(tx, ty);
            ctx.stroke();
          } else {
            // Rectangular nitinol / triangular scoring wire cross-section
            ctx.fillStyle = balloon.elementKind === 'helical' ? '#38bdf8' : '#e0f2fe';
            ctx.beginPath();
            ctx.arc(tx, ty, 3.6 * dpr, 0, TAU);
            ctx.fill();
          }
        }
      }
      ctx.restore();
    }

    // 6. Final DES Stent Struts (bright white OCT dots + dark radial acoustic shadows!)
    if (stent.visible) {
      const struts = 12;
      for (let i = 0; i < struts; i++) {
        const a = (i / struts) * TAU + 0.14;
        const r = Math.min(lumenRadiusAt(a) - 2 * dpr, rMediaInner * (0.86 - stent.eccentricity * (0.5 + 0.5 * Math.cos(2 * a))));
        const sx = cx + Math.cos(a) * r;
        const sy = cy + Math.sin(a) * r;
        // Dark OCT radial shadow behind metallic strut
        ctx.save();
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.65)';
        ctx.lineWidth = 4.2 * dpr;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(cx + Math.cos(a) * maxR, cy + Math.sin(a) * maxR);
        ctx.stroke();
        // Bright blooming metallic strut highlight
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(sx, sy, 2.8 * dpr, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }

    // Center OCT catheter probe + guidewire shadow
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(cx, cy, 4.2 * dpr, 0, TAU);
    ctx.fill();
    ctx.restore();

    // Crisp OCT HUD Corner Readouts
    ctx.save();
    ctx.fillStyle = '#fde68a';
    ctx.font = `800 ${11 * dpr}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.fillText('OCT CROSS-SECTION · 10 mm FOV', 12 * dpr, 20 * dpr);
    ctx.font = `700 ${10 * dpr}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(`MLA ${metrics.currentMlaMm2.toFixed(2)} mm² · MSA ${metrics.msaPct}%`, 12 * dpr, h - 26 * dpr);
    ctx.fillStyle = metrics.focalStressX > 1 ? '#38bdf8' : '#f87171';
    ctx.fillText(`Ca²⁺ ${anatomy.calciumArcDeg}° · STRESS ${metrics.focalStressX}× · ${metrics.pressureAtm} atm`, 12 * dpr, h - 11 * dpr);
    ctx.restore();
  }

  function drawFluoro(w, h, dpr) {
    // Realistic flat-panel radiographic background (LAO 15° CRA 33°)
    const bg = ctx.createRadialGradient(w * 0.52, h * 0.48, w * 0.06, w * 0.52, h * 0.48, w * 0.72);
    bg.addColorStop(0, '#cbd3dd');
    bg.addColorStop(0.55, '#a8b2bf');
    bg.addColorStop(1, '#687382');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle blurred ribs & spine
    ctx.save();
    ctx.filter = `blur(${6 * dpr}px)`;
    ctx.fillStyle = 'rgba(28, 34, 44, 0.24)';
    for (let v = 0; v < 5; v++) ctx.fillRect(w * 0.06, h * (0.06 + v * 0.18), w * 0.14, h * 0.12);
    ctx.strokeStyle = 'rgba(42, 50, 62, 0.18)';
    ctx.lineWidth = 10 * dpr;
    for (let i = 0; i < 5; i++) {
      const y0 = h * (0.08 + i * 0.18);
      ctx.beginPath();
      ctx.moveTo(w * 0.10, y0);
      ctx.bezierCurveTo(w * 0.44, y0 - h * 0.07, w * 0.76, y0 + h * 0.02, w * 1.04, y0 + h * 0.14);
      ctx.stroke();
    }
    ctx.filter = 'none';
    ctx.restore();

    const { balloon, plaque, stent, metrics } = state;
    const beat = Math.sin(pulse) * 1.4 * dpr;
    const P = (nx, ny) => [nx * w + beat, ny * h + beat * 0.5];
    const pxScale = Math.min(w, h) / 140;

    // 1. EBU Guiding Catheter + Full Tapering Coronary Tree (LM -> LAD + D1 + LCx)
    const lmOst = P(0.32, 0.22);
    const lmBif = P(0.40, 0.28);
    const drawCurveVessel = (pts, r0, r1, alpha, lesionFn = null) => {
      const dense = [];
      const sub = 12;
      for (let s = 0; s < pts.length - 1; s++) {
        const p0 = pts[Math.max(0, s - 1)], p1 = pts[s], p2 = pts[s + 1], p3 = pts[Math.min(pts.length - 1, s + 2)];
        for (let k = 0; k < sub; k++) {
          const t = k / sub, t2 = t * t, t3 = t2 * t;
          dense.push([
            0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
            0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
          ]);
        }
      }
      dense.push(pts[pts.length - 1]);
      ctx.save();
      ctx.lineCap = 'round';
      for (const pass of [{ m: 1.45, a: alpha * 0.24 }, { m: 1.0, a: alpha * 0.86 }]) {
        for (let i = 0; i < dense.length - 1; i++) {
          const u = i / (dense.length - 1);
          let r = r0 + (r1 - r0) * u;
          if (lesionFn) r *= lesionFn(u);
          ctx.strokeStyle = `rgba(20, 25, 32, ${pass.a})`;
          ctx.lineWidth = Math.max(0.8, r * 2 * pass.m);
          ctx.beginPath();
          ctx.moveTo(dense[i][0], dense[i][1]);
          ctx.lineTo(dense[i + 1][0], dense[i + 1][1]);
          ctx.stroke();
        }
      }
      ctx.restore();
      return dense;
    };

    // Guiding catheter
    ctx.save();
    ctx.strokeStyle = 'rgba(18, 23, 30, 0.88)';
    ctx.lineWidth = 3.2 * dpr;
    ctx.beginPath();
    ctx.moveTo(w * 0.29, -6);
    ctx.bezierCurveTo(w * 0.23, h * 0.11, w * 0.21, h * 0.20, lmOst[0], lmOst[1]);
    ctx.stroke();
    ctx.restore();

    // Background LCx & D1 branches
    drawCurveVessel([lmBif, P(0.34, 0.40), P(0.27, 0.56), P(0.25, 0.74)], 2.1 * pxScale, 0.65 * pxScale, 0.76);
    drawCurveVessel([P(0.49, 0.43), P(0.60, 0.48), P(0.72, 0.58), P(0.81, 0.71)], 1.45 * pxScale, 0.45 * pxScale, 0.72);

    // Main LAD with calcified lesion centered at u = 0.48
    const stenFactor = (state.lesion.stenosisPct / 100) * (1 - plaque.expansion * 0.85);
    const ladDense = drawCurveVessel(
      [lmOst, lmBif, P(0.47, 0.39), P(0.55, 0.52), P(0.61, 0.67), P(0.62, 0.82), P(0.57, 0.93)],
      state.anatomy.vesselDiamMm * 0.68 * pxScale,
      0.55 * pxScale,
      0.82,
      (u) => {
        const entry = u < 0.05 ? 0.58 + (u / 0.05) * 0.42 : 1;
        const pinch = Math.exp(-Math.pow((u - 0.48) / 0.085, 2)) * stenFactor * 0.76;
        return entry * Math.max(0.24, 1 - pinch);
      }
    );

    // Center & tangent of the calcified mid-LAD lesion
    const midIdx = Math.floor(ladDense.length * 0.48);
    const cx = ladDense[midIdx][0];
    const cy = ladDense[midIdx][1];
    const ddx = ladDense[midIdx + 4][0] - ladDense[midIdx - 4][0];
    const ddy = ladDense[midIdx + 4][1] - ladDense[midIdx - 4][1];
    const dd = Math.hypot(ddx, ddy) || 1;
    const ux = ddx / dd;
    const uy = ddy / dd;
    const nx = -uy;
    const ny = ux;
    const segLen = Math.min(w, h) * 0.54;
    const rRef = state.anatomy.vesselDiamMm * 0.68 * pxScale;

    ctx.save();
    // 2. Radiopaque calcified "tram-track" wall lines
    ctx.strokeStyle = 'rgba(18, 22, 28, 0.52)';
    ctx.lineWidth = 1.5 * dpr;
    ctx.setLineDash([4 * dpr, 3 * dpr]);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + ux * (-segLen * 0.16) + nx * side * rRef * 1.25, cy + uy * (-segLen * 0.16) + ny * side * rRef * 1.25);
      ctx.lineTo(cx + ux * (segLen * 0.16) + nx * side * rRef * 1.25, cy + uy * (segLen * 0.16) + ny * side * rRef * 1.25);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // 3. 0.014" Guidewire along LAD
    ctx.strokeStyle = 'rgba(12, 16, 22, 0.85)';
    ctx.lineWidth = 1.0 * dpr;
    ctx.beginPath();
    ladDense.forEach((pt, i) => { if (i === 0) ctx.moveTo(pt[0], pt[1]); else ctx.lineTo(pt[0], pt[1]); });
    ctx.stroke();

    // 4. Balloon Inflation Silhouette (vivid dog-boning vs uniform Cutting/Scoring expansion!)
    if (balloon.visible) {
      const halfL = segLen * 0.22;
      const slipOff = (balloon.axialSlipMm || 0) * dpr * 2.5;
      const bx = cx + ux * slipOff;
      const by = cy + uy * slipOff;
      const rB = rRef * (0.35 + 0.95 * balloon.inflation);

      ctx.fillStyle = 'rgba(20, 30, 42, 0.36)';
      ctx.strokeStyle = 'rgba(12, 18, 26, 0.86)';
      ctx.lineWidth = 1.2 * dpr;
      ctx.beginPath();
      const bPts = 28;
      for (let i = 0; i <= bPts; i++) {
        const f = -1 + (2 * i) / bPts;
        const center = Math.cos(f * Math.PI * 0.5);
        const rLocal = rB * (1 - balloon.dogBoning * 0.48 * center * center + balloon.dogBoning * 0.16 * (1 - center));
        const px = bx + ux * f * halfL + nx * rLocal;
        const py = by + uy * f * halfL + ny * rLocal;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      for (let i = bPts; i >= 0; i--) {
        const f = -1 + (2 * i) / bPts;
        const center = Math.cos(f * Math.PI * 0.5);
        const rLocal = rB * (1 - balloon.dogBoning * 0.48 * center * center + balloon.dogBoning * 0.16 * (1 - center));
        ctx.lineTo(bx + ux * f * halfL - nx * rLocal, by + uy * f * halfL - ny * rLocal);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Radiopaque Cutting Blades / Helical Scoring Struts visible on fluoroscopy!
      if (balloon.elementKind === 'blades') {
        ctx.strokeStyle = '#070a10';
        ctx.lineWidth = 1.8 * dpr;
        for (const side of [-0.95, 0, 0.95]) {
          ctx.beginPath();
          ctx.moveTo(bx - ux * halfL * 0.88 + nx * side * rB, by - uy * halfL * 0.88 + ny * side * rB);
          ctx.lineTo(bx + ux * halfL * 0.88 + nx * side * rB, by + uy * halfL * 0.88 + ny * side * rB);
          ctx.stroke();
        }
      } else if (balloon.elementKind === 'helical') {
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.3 * dpr;
        ctx.beginPath();
        for (let i = 0; i <= 32; i++) {
          const f = -1 + (2 * i) / 32;
          const wave = Math.sin(f * Math.PI * 2.2) * rB;
          const px = bx + ux * f * halfL + nx * wave;
          const py = by + uy * f * halfL + ny * wave;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      // Platinum marker dots
      ctx.fillStyle = '#04070c';
      for (const s of [-halfL, halfL]) {
        ctx.beginPath();
        ctx.arc(bx + ux * s, by + uy * s, 2.8 * dpr, 0, TAU);
        ctx.fill();
      }
    }

    // 5. Final DES Stent Radiopaque Mesh
    if (stent.visible) {
      ctx.strokeStyle = 'rgba(15, 22, 30, 0.82)';
      ctx.lineWidth = 1.15 * dpr;
      const rings = 10;
      const halfL = segLen * 0.24;
      for (let r = 0; r < rings; r++) {
        const f = -1 + (2 * (r + 0.5)) / rings;
        const waist = 1 - stent.eccentricity * 0.7 * Math.cos(f * Math.PI * 0.5);
        const rw = rRef * 1.18 * waist;
        ctx.beginPath();
        for (let k = 0; k <= 6; k++) {
          const s = -1 + (2 * k) / 6;
          const zig = (k % 2 === 0 ? -1 : 1) * 3.5 * dpr;
          const px = cx + ux * (f * halfL + zig) + nx * s * rw;
          const py = cy + uy * (f * halfL + zig) + ny * s * rw;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    }
    ctx.restore();

    // Quantum grain + collimated vignette
    const pat = ctx.createPattern(grainCanvas, 'repeat');
    if (pat) { ctx.fillStyle = pat; ctx.fillRect(0, 0, w, h); }
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.36, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(8, 12, 18, 0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    // DICOM Fluoro HUD
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.font = `800 ${11 * dpr}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.fillText('LAO 15° · CRA 33° · STENTBOOST', 12 * dpr, 20 * dpr);
    ctx.font = `700 ${10 * dpr}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.fillText(`${state.anatomy.vesselDiamMm.toFixed(1)} mm · ${metrics.pressureAtm} atm · MSA ${metrics.msaPct}%`, 12 * dpr, h - 12 * dpr);
    if (metrics.dogBoningActive) {
      ctx.fillStyle = '#b91c1c';
      ctx.fillText('DOG-BONING WAIST!', w - 130 * dpr, 20 * dpr);
    }
    ctx.restore();
  }

  function draw() {
    if (!state) return;
    const { w, h, dpr } = resize();
    if (mode === 'fluoro') drawFluoro(w, h, dpr);
    else drawOct(w, h, dpr);
  }

  function loop() {
    if (destroyed) return;
    pulse += 0.045;
    draw();
    rafId = requestAnimationFrame(loop);
  }
  loop();

  return {
    setState(next) { state = next; draw(); },
    setMode(nextMode) { mode = nextMode === 'fluoro' ? 'fluoro' : 'oct'; draw(); },
    destroy() { destroyed = true; cancelAnimationFrame(rafId); }
  };
}
