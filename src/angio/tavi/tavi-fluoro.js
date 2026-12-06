// Simulated fluoroscopy of the TAVI root, devices, and coplanar S-curve.

import { taviCoplanarCraCauDeg } from '../../ct/cardiac-ct-sim.js';
import { buildTaviSCurve, COPLANAR_PRESETS } from './tavi-sim.js';
import { TAVI_CUSP_AZIMUTHS_DEG } from './tavi-data.js';
import { getTaviFrame } from './tavi-frame.js';

const DEG = Math.PI / 180;
const FULL_CIRCLE = 2 * Math.PI;

export function taviDetectorAzimuthDeg(laoRaoDeg) {
  // At RAO 16°, the detector's horizontal axis bisects the RCC and LCC azimuths.
  return 290 - (laoRaoDeg + 16);
}

function radialPoint(angle, y, radius) {
  return [radius * Math.cos(angle * DEG), y, radius * Math.sin(angle * DEG)];
}

function paintDetector(ctx, w, h) {
  const field = ctx.createRadialGradient(w * 0.47, h * 0.46, h * 0.06, w * 0.47, h * 0.46, Math.max(w, h) * 0.69);
  field.addColorStop(0, '#d4d7d8');
  field.addColorStop(0.61, '#b3b8bb');
  field.addColorStop(0.84, '#858d93');
  field.addColorStop(1, '#586169');
  ctx.fillStyle = field;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.scale(w, h);
  const lung = ctx.createRadialGradient(0.49, 0.35, 0.12, 0.49, 0.35, 0.56);
  lung.addColorStop(0, 'rgba(44, 51, 57, .05)');
  lung.addColorStop(0.66, 'rgba(44, 51, 57, .17)');
  lung.addColorStop(1, 'rgba(44, 51, 57, 0)');
  ctx.fillStyle = lung;
  ctx.fillRect(0, 0, 1, 1);

  // Broad, low-contrast mediastinal and ventricular silhouettes.
  const softTissue = ctx.createRadialGradient(0.44, 0.71, 0.02, 0.44, 0.71, 0.44);
  softTissue.addColorStop(0, 'rgba(53, 60, 67, .28)');
  softTissue.addColorStop(0.78, 'rgba(58, 65, 72, .12)');
  softTissue.addColorStop(1, 'rgba(58, 65, 72, 0)');
  ctx.fillStyle = softTissue;
  ctx.fillRect(0, 0, 1, 1);
  ctx.strokeStyle = 'rgba(62, 69, 75, .06)';
  ctx.lineWidth = 0.018;
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const y = 0.09 + i * 0.122;
    ctx.beginPath();
    ctx.moveTo(-0.03, y + 0.09);
    ctx.bezierCurveTo(0.20, y - 0.01, 0.40, y - 0.02, 0.61, y + 0.065);
    ctx.moveTo(0.72, y + 0.071);
    ctx.bezierCurveTo(0.82, y + 0.034, 0.93, y + 0.052, 1.04, y + 0.14);
    ctx.stroke();
  }
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = 'rgba(91, 97, 102, .11)';
    ctx.beginPath();
    ctx.ellipse(0.70 + 0.018 * Math.sin(i * 0.48), 0.02 + i * 0.106, 0.046, 0.034, -0.18, 0, FULL_CIRCLE);
    ctx.fill();
  }
  ctx.restore();

  const grain = ctx.createImageData(w, h);
  let seed = 381;
  for (let i = 0; i < grain.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const tone = seed >>> 31 ? 255 : 0;
    grain.data[i] = tone;
    grain.data[i + 1] = tone;
    grain.data[i + 2] = tone;
    grain.data[i + 3] = (seed >>> 24) & 15;
  }
  const noise = document.createElement('canvas');
  noise.width = w;
  noise.height = h;
  noise.getContext('2d').putImageData(grain, 0, 0);
  ctx.drawImage(noise, 0, 0);
}

function makeProjection(state, cx, cy, scale) {
  // Frame coordinates are annulus-local. On the S-curve the annulus is viewed edge-on.
  const yaw = taviDetectorAzimuthDeg(state.params.laoRaoDeg) * DEG;
  const pitch = (state.params.craCauDeg - taviCoplanarCraCauDeg(state.params.laoRaoDeg)) * DEG;
  const cosYaw = Math.cos(yaw);
  const sinYaw = Math.sin(yaw);
  const cosPitch = Math.cos(pitch);
  const sinPitch = Math.sin(pitch);
  return ([x, y, z]) => {
    const forward = -x * sinYaw + z * cosYaw;
    return [
      cx + scale * (x * cosYaw + z * sinYaw),
      cy - scale * (y * cosPitch - forward * sinPitch),
      forward * cosPitch + y * sinPitch
    ];
  };
}

function rootOutline(project) {
  // LVOT -> Annulus (y=0) -> Sinuses of Valsalva -> STJ (y=21) -> Ascending aorta coaxial with the THV frame.
  // Radii match tavi-anatomy.js so both BEV (18 mm) and SEV (45 mm, outflow r=13.5 mm) stay strictly inside the vessel
  // across every LAO/RAO C-arm angle along the S-curve.
  const sections = [
    [0, -9, 0, 12.8], [0, -4, 0, 12.4],
    [0, 0, 0, 12.3], [0, 2, 0, 13.2], [0, 5, 0, 15.5], [0, 9, 0, 17.0],
    [0, 13, 0, 16.4], [0, 17, 0, 15.1], [0, 21, 0, 13.9], [0, 26, 0, 14.3],
    [0, 32, 0, 14.8], [0, 38, 0, 15.1], [0, 44, 0, 15.4], [0.6, 51, -0.8, 15.8]
  ];
  const left = [];
  const right = [];
  for (const [x, y, z, radius] of sections) {
    const ring = Array.from({ length: 48 }, (_, i) => {
      const a = i * FULL_CIRCLE / 48;
      return project([x + radius * Math.cos(a), y, z + radius * Math.sin(a)]);
    });
    left.push(ring.reduce((a, b) => a[0] < b[0] ? a : b));
    right.push(ring.reduce((a, b) => a[0] > b[0] ? a : b));
  }
  const edge = [...left, ...right.reverse()];
  const path = new Path2D();
  path.moveTo((edge[0][0] + edge.at(-1)[0]) / 2, (edge[0][1] + edge.at(-1)[1]) / 2);
  for (let i = 0; i < edge.length; i++) {
    const next = edge[(i + 1) % edge.length];
    path.quadraticCurveTo(edge[i][0], edge[i][1], (edge[i][0] + next[0]) / 2, (edge[i][1] + next[1]) / 2);
  }
  path.closePath();
  return path;
}

function devicePaths(segments, project) {
  const rear = new Path2D();
  const front = new Path2D();
  for (const [start, end] of segments) {
    const a = project(start);
    const b = project(end);
    const path = a[2] + b[2] < 0 ? rear : front;
    path.moveTo(a[0], a[1]);
    path.lineTo(b[0], b[1]);
  }
  return { rear, front };
}

export function createTaviFluoro(canvas) {
  const ctx = canvas.getContext('2d');
  const detector = document.createElement('canvas');
  const sCurve = buildTaviSCurve();
  let state = null;
  let frame = null;
  let geometry = null;
  let detectorPainted = false;
  let rafId = 0;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(rect.width * ratio);
    const h = Math.round(rect.height * ratio);
    if (detector.width !== w || detector.height !== h || !detectorPainted) {
      canvas.width = detector.width = w;
      canvas.height = detector.height = h;
      paintDetector(detector.getContext('2d'), w, h);
      detectorPainted = true;
      geometry = null;
    }
  }

  function draw(time = 0) {
    if (!state || !detectorPainted) return;
    const w = canvas.width;
    const h = canvas.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cx = w * 0.48;
    const cy = h * 0.56;
    const scale = Math.min(w / 68, h / 89);
    const { laoRaoDeg: alphaDeg, craCauDeg: betaDeg } = state.params;
    if (!geometry) {
      const project = makeProjection(state, cx, cy, scale);
      geometry = {
        project,
        root: rootOutline(project),
        lattice: devicePaths(frame.segments, project),
        cusps: Object.entries(TAVI_CUSP_AZIMUTHS_DEG).map(([id, angle]) => ({
          id,
          point: project(radialPoint(angle, 0, 12.2))
        }))
      };
    }
    const { project, root, lattice, cusps } = geometry;
    ctx.drawImage(detector, 0, 0);
    const contrast = state.devices.aortogramFlash ? 0.52 + 0.08 * Math.sin(time / 460) : 0.20;
    const lumen = ctx.createLinearGradient(cx - 15 * scale, cy, cx + 14 * scale, cy);
    lumen.addColorStop(0, 'rgba(31, 37, 43, .68)');
    lumen.addColorStop(0.47, 'rgba(29, 34, 39, 1)');
    lumen.addColorStop(0.87, 'rgba(31, 37, 43, .80)');
    lumen.addColorStop(1, 'rgba(31, 37, 43, .59)');
    ctx.save();
    ctx.globalAlpha = contrast;
    ctx.fillStyle = lumen;
    ctx.fill(root);
    ctx.strokeStyle = '#313b45';
    ctx.lineWidth = 0.65 * dpr;
    ctx.stroke(root);
    ctx.restore();

    // Coronary ostia and short proximal contrast columns.
    ctx.save();
    ctx.strokeStyle = `rgba(36, 43, 49, ${contrast * 0.95})`;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const ostia = [
      [TAVI_CUSP_AZIMUTHS_DEG.LCC, state.params.lcaHeightMm, -1],
      [TAVI_CUSP_AZIMUTHS_DEG.RCC, 14.2, 1]
    ];
    for (const [angle, y, turn] of ostia) {
      const [a, b, c, d] = [0, 5, 9, 15].map((distance) => project(radialPoint(
        angle + turn * 0.018 * distance / DEG,
        y - distance * (0.08 + 0.017 * distance),
        15 + distance
      )));
      ctx.lineWidth = 2.1 * dpr;
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.bezierCurveTo(b[0], b[1], c[0], c[1], d[0], d[1]);
      ctx.stroke();
      ctx.lineWidth = 0.95 * dpr;
      ctx.beginPath();
      ctx.moveTo((c[0] + d[0]) / 2, (c[1] + d[1]) / 2);
      ctx.quadraticCurveTo(d[0], c[1], d[0] + (d[0] - a[0]) * 0.35, d[1] + 2 * scale);
      ctx.stroke();
    }
    ctx.restore();

    if (state.devices.pigtailVisible) {
      const [x, y] = cusps[0].point;
      ctx.strokeStyle = '#303a44';
      ctx.lineWidth = 1.65 * dpr;
      ctx.beginPath();
      ctx.moveTo(cx - 7 * scale, 0);
      ctx.bezierCurveTo(cx - 7 * scale, cy - 26 * scale, x - 5 * scale, y - 11 * scale, x - 2.3 * scale, y - 3.1 * scale);
      ctx.arc(x, y - 3.1 * scale, 2.3 * scale, Math.PI, Math.PI * 2.71);
      ctx.stroke();
    }

    if (state.devices.stiffWireVisible) {
      ctx.strokeStyle = '#222c37';
      ctx.lineWidth = 1.25 * dpr;
      ctx.beginPath();
      ctx.moveTo(cx + 3 * scale, 0);
      ctx.bezierCurveTo(cx + 4 * scale, cy - 20 * scale, cx - 2 * scale, cy - 10 * scale, cx, cy);
      ctx.bezierCurveTo(cx + 4 * scale, cy + 12 * scale, cx - 1 * scale, cy + 24 * scale, cx - 9 * scale, cy + 24 * scale);
      ctx.bezierCurveTo(cx - 16 * scale, cy + 24 * scale, cx - 15 * scale, cy + 14 * scale, cx - 9 * scale, cy + 17 * scale);
      ctx.stroke();
    }

    if (state.devices.deliveryCatheterVisible) {
      const distal = state.stepIndex === 6 ? 10 : -state.params.depthMm - 1.9;
      const shoulder = project([0, distal + 0.4, 0]);
      const tip = project([0, distal - 3.05, 0]);
      ctx.strokeStyle = 'rgba(44, 52, 60, .58)';
      ctx.lineWidth = 2.8 * dpr;
      ctx.beginPath();
      ctx.moveTo(cx + 3 * scale, 0);
      ctx.quadraticCurveTo(cx + 2 * scale, cy - 18 * scale, shoulder[0], shoulder[1]);
      ctx.stroke();
      ctx.fillStyle = 'rgba(44, 52, 60, .72)';
      ctx.beginPath();
      ctx.moveTo(shoulder[0] - 1.5 * scale, shoulder[1]);
      ctx.quadraticCurveTo(shoulder[0] - scale, tip[1], tip[0], tip[1]);
      ctx.quadraticCurveTo(shoulder[0] + scale, tip[1], shoulder[0] + 1.5 * scale, shoulder[1]);
      ctx.closePath();
      ctx.fill();

      if (state.platform.id === 'sev' && state.stepIndex <= 4) {
        const capsuleBottom = frame.yBot + (state.stepIndex === 3 ? 0 : 0.71 * frame.height);
        const bottom = project([0, capsuleBottom, 0])[1];
        const top = project([0, frame.yBot + frame.height + 1.5, 0])[1];
        const radius = 3.26 * scale;
        ctx.fillStyle = 'rgba(58, 67, 75, .19)';
        ctx.strokeStyle = 'rgba(44, 52, 60, .63)';
        ctx.lineWidth = 0.85 * dpr;
        ctx.beginPath();
        ctx.roundRect(cx - radius, top, 2 * radius, bottom - top, 1.5 * dpr);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#3c4854';
        ctx.fillRect(cx - radius, bottom - 1.2 * dpr, 2 * radius, 1.2 * dpr);
      }
    }

    if (state.devices.bavBalloonVisible || (state.platform.id === 'bev' && state.stepIndex === 4)) {
      const bav = state.devices.bavBalloonVisible;
      const [x, y] = project([0, bav ? 2 : frame.yBot + frame.height / 2, 0]);
      const radius = (bav ? 8.8 : frame.radiusAt(0.5)) * scale;
      const taper = (bav ? 8 : frame.height * 0.39) * scale;
      const tip = (bav ? 14 : 13) * scale;
      ctx.beginPath();
      ctx.moveTo(x, y - tip);
      ctx.quadraticCurveTo(x + radius, y - taper, x + radius, y - taper + scale);
      ctx.lineTo(x + radius, y + taper - scale);
      ctx.quadraticCurveTo(x + radius, y + taper, x, y + tip);
      ctx.quadraticCurveTo(x - radius, y + taper, x - radius, y + taper - scale);
      ctx.lineTo(x - radius, y - taper + scale);
      ctx.quadraticCurveTo(x - radius, y - taper, x, y - tip);
      ctx.closePath();
      ctx.fillStyle = 'rgba(72, 81, 90, .17)';
      ctx.strokeStyle = 'rgba(57, 67, 77, .48)';
      ctx.lineWidth = 1 * dpr;
      ctx.fill();
      ctx.stroke();
      for (const sign of [-1, 1]) {
        ctx.fillStyle = '#3c4854';
        ctx.fillRect(x - 1.5 * dpr, y + sign * taper, 3 * dpr, 2 * dpr);
      }
    }

    if (state.devices.prosthesisVisible) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineWidth = 0.95 * dpr;
      ctx.strokeStyle = 'rgba(30, 38, 46, .49)';
      ctx.stroke(lattice.rear);
      ctx.lineWidth = 1.8 * dpr;
      ctx.strokeStyle = 'rgba(232, 237, 241, .46)';
      ctx.stroke(lattice.front);
      ctx.lineWidth = 1.05 * dpr;
      ctx.strokeStyle = 'rgba(14, 24, 34, .94)';
      ctx.stroke(lattice.front);
      ctx.restore();

      const radius = frame.radiusAt(0);
      const inflow = project([0, frame.yBot, 0])[1];
      if (state.stepIndex >= 6 && state.risks.pvlLevel !== 'none') {
        const jetLen = (state.risks.pvlLevel === 'moderate' ? 18 : 10) * scale;
        const jetX = cx - radius * scale;
        const jet = ctx.createLinearGradient(jetX, cy, jetX, cy + jetLen);
        jet.addColorStop(0, 'rgba(152, 39, 61, .70)');
        jet.addColorStop(1, 'rgba(152, 39, 61, 0)');
        ctx.fillStyle = jet;
        ctx.beginPath();
        ctx.moveTo(jetX, cy);
        ctx.bezierCurveTo(jetX - 3 * scale, cy + 0.3 * jetLen, jetX - 3 * scale, cy + 0.7 * jetLen, jetX + scale, cy + jetLen);
        ctx.quadraticCurveTo(jetX + scale, cy + jetLen * 0.55, jetX + 1.8 * scale, cy);
        ctx.closePath();
        ctx.fill();
      }
      const depthColors = { high: '#b41643', moderate: '#985100', low: '#006747' };
      ctx.strokeStyle = depthColors[state.risks.ppiLevel];
      ctx.lineWidth = 1.7 * dpr;
      for (const sign of [-1, 1]) {
        const end = cx + sign * (radius * scale + 5 * dpr);
        ctx.beginPath();
        ctx.moveTo(end, inflow - 3 * dpr);
        ctx.lineTo(end, inflow);
        ctx.lineTo(end - sign * 5 * dpr, inflow);
        ctx.stroke();
      }
    }

    // Basal ring, nadir labels, and the implantation-depth ruler.
    ctx.save();
    ctx.strokeStyle = '#116681';
    ctx.lineWidth = 1.15 * dpr;
    ctx.setLineDash([5 * dpr, 4 * dpr]);
    ctx.beginPath();
    ctx.moveTo(cx - 22 * scale, cy);
    ctx.lineTo(cx + 22 * scale, cy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = `700 ${10 * dpr}px ui-monospace, monospace`;
    ctx.textAlign = 'right';
    ctx.shadowColor = '#edf1f3';
    ctx.shadowBlur = 3 * dpr;
    const rulerX = cx - 22 * scale;
    const labelX = Math.max(22 * dpr, rulerX - 6 * dpr);
    ctx.fillStyle = '#17222d';
    ctx.strokeStyle = '#30414d';
    const rulerStep = 2 * scale >= 9 * dpr ? 2 : 4;
    for (let mm = 0; mm <= 8; mm += rulerStep) {
      const y = cy + mm * scale;
      ctx.beginPath();
      ctx.moveTo(rulerX - 3 * dpr, y);
      ctx.lineTo(rulerX + 3 * dpr, y);
      ctx.stroke();
      ctx.fillText(`${mm} mm`, labelX, y + 3.4 * dpr);
    }
    ctx.textAlign = 'center';
    const crowded = (index) => cusps.slice(0, index).some((other) => Math.abs(other.point[0] - cusps[index].point[0]) < 27 * dpr);
    cusps.forEach(({ id, point: [x, y] }, index) => {
      const textY = y - (crowded(index) ? 22 : 10) * dpr;
      ctx.strokeStyle = id === 'NCC' ? '#146a83' : '#354452';
      ctx.fillStyle = id === 'NCC' ? '#12576f' : '#17222d';
      ctx.beginPath();
      ctx.moveTo(x - 3 * dpr, y - 3 * dpr);
      ctx.quadraticCurveTo(x, y + dpr, x + 3 * dpr, y - 3 * dpr);
      ctx.stroke();
      ctx.fillText(id, x, textY);
    });
    ctx.restore();

    // Live C-arm position on the coplanar S-curve.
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
    ctx.fillStyle = '#18222c';
    ctx.font = `800 ${11.5 * dpr}px ui-monospace, monospace`;
    ctx.shadowColor = '#edf1f3';
    ctx.shadowBlur = 3 * dpr;
    ctx.fillText(`${side} ${Math.round(Math.abs(alphaDeg))}° · ${tilt} ${Math.round(Math.abs(betaDeg))}°`, 12 * dpr, 20 * dpr);
    ctx.font = `700 ${10 * dpr}px ui-monospace, monospace`;
    ctx.fillText(`DEPTH ${state.params.depthMm.toFixed(1)} mm · MS ${state.params.memSeptumMm.toFixed(1)} mm`, 12 * dpr, 35 * dpr);
    ctx.restore();
  }

  function animate(time) {
    draw(time);
    rafId = requestAnimationFrame(animate);
  }

  const observer = new ResizeObserver(() => {
    resize();
    draw(performance.now());
  });
  observer.observe(canvas);

  return {
    setState(next) {
      state = next;
      frame = getTaviFrame(next);
      resize();
      geometry = null;
      cancelAnimationFrame(rafId);
      draw(performance.now());
      if (state.devices.aortogramFlash) rafId = requestAnimationFrame(animate);
    },
    destroy() {
      observer.disconnect();
      cancelAnimationFrame(rafId);
    }
  };
}
