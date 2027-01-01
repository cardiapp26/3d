// Simulated detector images. All instruments and the optional FO contour share
// the same isocentre. The latter is a teaching overlay, not visible tissue.
import { getThoraxLayer, drawNoise } from './angio/fluoro-background.js';
import { projectRigid } from './angio/fluoro-projection.js';

function line(ctx, points, width, color, close = false) {
  if (points.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]);
  if (close) ctx.closePath();
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function electrode(ctx, p, next, size) {
  const angle = Math.atan2(next[1] - p[1], next[0] - p[0]);
  ctx.save();
  ctx.translate(...p);
  ctx.rotate(angle);
  ctx.fillStyle = '#101214';
  ctx.fillRect(-size * .52, -size * .68, size * 1.04, size * 1.36);
  ctx.restore();
}

function label(ctx, text, target, x, y, fontSize, color = '#fff') {
  ctx.font = 'bold ' + fontSize + 'px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const width = ctx.measureText(text).width + 12;
  const side = target[0] < x ? -1 : 1;
  const leader = [[x, y], [x + side * (width / 2 + 9), y], target];
  line(ctx, leader, 2.6, 'rgba(0,0,0,.38)');
  line(ctx, leader, 1, color);
  ctx.beginPath();
  ctx.roundRect(x - width / 2, y - fontSize * .8, width, fontSize * 1.6, 4);
  ctx.fillStyle = 'rgba(12,18,23,.86)';
  ctx.fill();
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

// Radio-opacity by wire: the 0.014 inch shaft is faint with an opaque coil tip,
// the J wire is even, the Amplatz has a dense body and a softer, thinner tip.
const WIRE_INK = {
  floppy: { body: [.34, 'rgba(18,22,27,.62)'], tip: [.62, 'rgba(6,8,11,.95)'] },
  j032: { body: [.72, 'rgba(12,15,19,.9)'], tip: [.72, 'rgba(12,15,19,.9)'] },
  amplatz: { body: [1.12, 'rgba(4,6,9,.97)'], tip: [.66, 'rgba(14,18,22,.86)'] }
};

function drawWire(ctx, wire, xy, shaft, unit) {
  const ink = WIRE_INK[wire.id];
  // Inside the sheath or needle the wire is the darker core of the shaft.
  if (wire.push && shaft.length > 1) line(ctx, shaft, unit * ink.body[0] * .8, ink.body[1]);
  const path = wire.points.map(xy);
  if (path.length < 2) return;
  const split = Math.max(1, Math.round((path.length - 1) * (1 - wire.soft)));
  line(ctx, path, unit * (ink.body[0] + .8), 'rgba(246,249,252,.3)');
  line(ctx, path.slice(0, split + 1), unit * ink.body[0], ink.body[1]);
  line(ctx, path.slice(split), unit * ink.tip[0], ink.tip[1]);
}

const PLACES = { svc: 'SVC', ra: 'RA', la: 'LA', lspv: 'LSPV', laa: 'LAA' };

export function drawFluoro(ctx, w, h, frame, view) {
  if (w <= 0 || h <= 0) return;
  // The atlas uses +X patient left, the coronary projection uses +X right.
  const angle = view === 'RAO' ? -30 : 30;
  const project = p => projectRigid(-p.x, p.y, p.z, angle, 0);
  const scale = Math.min(w / 4.4, h / 4.05, .45*h/Math.max(.01,project(frame.center).v-project(frame.highSvc).v));
  const center = project(frame.center);
  const originX = w * (angle < 0 ? .36 : .46) - center.u * scale;
  const originY = h * .44 - center.v * scale;
  const xy = p => {
    const { u, v } = project(p);
    return [originX + scale * u, originY + scale * v];
  };
  const dpr = ctx.canvas.width / w;
  const thorax = getThoraxLayer({
    alpha: angle, beta: 0, W: w, H: h, dpr,
    originX, originY, scale, showSpine: true, showDiaphragm: true
  });
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.clip();
  ctx.drawImage(thorax, 0, 0, w, h);
  ctx.fillStyle = 'rgba(244,246,250,.21)';
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.globalAlpha = frame.shadow;
  frame.shadows[view](ctx,originX,originY,scale);
  ctx.restore();
  const shade = ctx.createRadialGradient(w / 2, h / 2, h * .24, w / 2, h / 2, Math.hypot(w, h) * .54);
  shade.addColorStop(0, 'rgba(16,22,28,0)');
  shade.addColorStop(1, 'rgba(16,22,28,.63)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, h);

  ctx.lineJoin = ctx.lineCap = 'round';
  if (frame.contrast) {
    const {points, size, opacity} = frame.contrast;
    const radius = Math.max(2.5, scale * size);
    ctx.save();
    ctx.globalAlpha = opacity;
    for (const point of points) {
      const [x,y] = xy(point);
      const cloud = ctx.createRadialGradient(x,y,0,x,y,radius);
      cloud.addColorStop(0,'rgba(3,5,9,.68)');
      cloud.addColorStop(1,'rgba(3,5,9,0)');
      ctx.fillStyle = cloud;
      ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
    }
    ctx.restore();
  }
  const unit = Math.max(1.65, scale * .028);
  const cs = frame.cs.map(xy), pigtail = frame.pigtail.map(xy);
  // Extend the descending shaft past the cropped atlas, to the field edge.
  if (pigtail.length) pigtail.unshift([pigtail[0][0] + .035*w, h + 8]);
  const sheath = frame.sheath.map(xy), needle = frame.needle.map(xy);
  for (const path of [cs, sheath]) {
    if (path.length && path[0][1] < h) path.unshift([path[0][0], h + 8]);
  }
  const rings = cs.length ? frame.electrodes.map(xy) : [];
  for (const path of [pigtail, cs]) {
    line(ctx, path, unit * 2.15, 'rgba(245,248,252,.57)');
    line(ctx, path, unit * 1.35, 'rgba(6,9,12,.96)');
    line(ctx, path, unit * .30, 'rgba(186,193,199,.32)');
  }
  for (let i = 0; i < rings.length; i++) {
    electrode(ctx, rings[i], rings[i + 1] ?? rings[i - 1], unit * 1.47);
  }

  line(ctx, sheath, unit * 2.85, 'rgba(250,252,254,.35)');
  line(ctx, sheath, unit * 2.1, 'rgba(12,16,18,.82)');
  line(ctx, sheath, unit * 1.28, 'rgba(198,201,205,.88)');
  if (sheath.length > 1) electrode(ctx, sheath.at(-1), sheath.at(-2), unit * 1.8);
  line(ctx, needle, unit * .88, '#101317');
  if (frame.wire) drawWire(ctx, frame.wire, xy, sheath, unit);
  drawNoise(ctx, view === 'RAO' ? 0 : 1, ctx.canvas.width, ctx.canvas.height);

  // Sample before drawing annotations so the small deposit is visible
  // without the much larger teaching marker obscuring it.
  if (frame.contrast) {
    const [x,y] = xy(frame.tip);
    const side = Math.min(138, w*.27, h*.39);
    const crop = side/3;
    const left = 7, top = h-side-7;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(left,top,side,side,6);
    ctx.clip();
    ctx.drawImage(ctx.canvas,(x-crop/2)*dpr,(y-crop/2)*dpr,crop*dpr,crop*dpr,left,top,side,side);
    ctx.strokeStyle = '#ffdc8d';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#101820d9';
    ctx.fillRect(left,top,23,15);
    ctx.font = 'bold 10px system-ui';
    ctx.fillStyle = '#ffdc8d';
    ctx.fillText('3×',left+5,top+11);
    ctx.restore();
  }

  const size = Math.max(10, Math.min(13, h / 21));
  // The wire leaves the heart in the upper right, so NCC makes room for it.
  if (pigtail.length) label(ctx, 'NCC', pigtail.at(-1), w * .79, h * (frame.wire?.points.length ? .5 : .20), size);
  if (rings.length) label(ctx, 'CS', rings.at(-1), w * .81, h * .84, size);
  if (frame.fossa.length) {
    const contour = frame.fossa.map(xy);
    const left = contour.reduce((a, b) => a[0] < b[0] ? a : b);
    ctx.setLineDash([4, 3]);
    line(ctx, contour, 3, 'rgba(0,42,46,.72)', true);
    line(ctx, contour, 1.6, '#8dffea', true);
    ctx.setLineDash([]);
    label(ctx, 'FO', left, w * .15, h * .32, size, '#8dffea');
  }
  if (frame.wire?.points.length) {
    const end = xy(frame.wire.tip);
    const text = (frame.wire.inch ?? frame.wire.size + '″') + ' · ' + PLACES[frame.wire.place];
    const side = end[0] > w * .5 ? -.28 : .28;
    label(ctx, text, end, Math.max(w * .2, Math.min(w * .8, end[0] + side * w)), Math.max(size * 1.1, Math.min(h * .9, end[1] - h * .06)), size, frame.wire.color);
    ctx.beginPath();
    ctx.arc(...end, Math.max(3.5, unit * 1.7), 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = frame.wire.color;
    ctx.stroke();
  }
  if (frame.trail?.length) {
    const path = frame.trail.map(xy);
    line(ctx, path, 3.4, 'rgba(50,32,5,.65)');
    line(ctx, path, 1.6, '#ffcf6d');
  }
  if (frame.tip && (sheath.length || needle.length)) {
    ctx.beginPath();
    ctx.arc(...xy(frame.tip), Math.max(4, unit * 2.1), 0, Math.PI * 2);
    ctx.lineWidth = 3.6;
    ctx.strokeStyle = 'rgba(52,33,4,.82)';
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffdb75';
    ctx.stroke();
  }
  ctx.restore();
}
