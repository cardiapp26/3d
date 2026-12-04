/*
 * "Place the four wires" card of the 3D EAM workstation (Handbook 1.3A-B, Figures 1.3b-i and 1.3b-ii): a
 * fluoroscopic image (PA or LAO 30) with the vertebral column, the cardiac shadow, the tricuspid annulus and
 * the HRA, His, CS and RVA catheters. The learner drags a tip (or uses Previous / Next position); it settles at the
 * nearest position and the card reads the anatomic and signal rules (eam3d-placement.js) with the bipolar
 * electrogram recorded there. The card keeps its own exercise state; the panel only passes the language.
 */
import { EAM3D_CATHETERS, ANCHORS, FLUORO_VIEWS, PLACEMENT_CATHETERS, CS_ROUTES } from './eam3d-anatomy.js';
import { projectFluoro, spineBand, siteOf, evaluateAll, startPositions, nearestSite, stepSite, routeOf, catheterPath } from './eam3d-placement.js';
import { el, button, toggleClass } from './eam3d-dom.js';

const W = 320;
const IMG_H = 300;
const EGM_H = 56;
// World window of the image (atlas units): x right, y up.
const WORLD = Object.freeze({ x0: -2.05, x1: 1.65, y0: -2.0, y1: 1.95 });
const SCALE = Math.min(W / (WORLD.x1 - WORLD.x0), IMG_H / (WORLD.y1 - WORLD.y0));
const toPx = ([x, y]) => [(x - WORLD.x0) * SCALE, (WORLD.y1 - y) * SCALE];
const toWorld = (px, py) => [px / SCALE + WORLD.x0, WORLD.y1 - py / SCALE];
const GRAB_PX = 18;
const PASS_COLOR = '#4ade80';
const FAIL_COLOR = '#f87171';

/** Convex hull (monotone chain) of 2D points. */
function hull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => list.reduce((acc, pt) => { while (acc.length >= 2 && cross(acc[acc.length - 2], acc[acc.length - 1], pt) <= 0) acc.pop(); acc.push(pt); return acc; }, []);
  const lower = half(p);
  const upper = half([...p].reverse());
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

// Cardiac shadow: an ellipsoid around the four chambers (teaching geometry), and the tricuspid annulus ring.
const SHADOW = Array.from({ length: 18 * 9 }, (_, i) => {
  const u = ((i % 18) / 18) * 2 * Math.PI, v = (Math.floor(i / 18) / 8) * Math.PI;
  return [-0.28 + 1.32 * Math.cos(u) * Math.sin(v), -0.12 + 1.12 * Math.cos(v), 0.05 + 0.95 * Math.sin(u) * Math.sin(v)];
});
const TA_RING = Array.from({ length: 24 }, (_, i) => {
  const a = (i / 24) * 2 * Math.PI, c = ANCHORS.tvCenter;
  // Ring in a plane facing right, anterior and down (teaching orientation), radius 0.34.
  return [c[0] + 0.34 * (0.62 * Math.cos(a)), c[1] + 0.34 * Math.sin(a), c[2] + 0.34 * (0.78 * Math.cos(a))];
});

const level = (x, lv) => (x >= 0.6 ? lv.big : x >= 0.3 ? lv.mid : x > 0 ? lv.small : lv.none);

/** @param {Document} doc */
export function createPlacementCard(doc) {
  let ex = { view: 'pa', selected: 'cs', csRoute: 'superior', positions: startPositions() };
  let drag = null;
  let t = null;

  const card = el(doc, 'div', 'eam3d-card', null, { 'data-eam3d-placement': 'true' });
  const title = el(doc, 'h3', 'eam3d-card-title');
  const intro = el(doc, 'p', 'eam3d-deck-sub');
  const access = el(doc, 'p', 'eam3d-deck-sub', null, { 'data-eam3d-placement-access': 'true' });

  const viewRow = el(doc, 'div', 'eam3d-mode-grid');
  const viewBtns = new Map(FLUORO_VIEWS.map((v) => {
    const b = button(doc, 'eam3d-mode-btn', { 'data-eam3d-placement-view': v });
    b.addEventListener('click', () => update({ view: v }));
    viewRow.appendChild(b);
    return [v, b];
  }));

  const canvas = el(doc, 'canvas', '', null, { 'data-eam3d-placement-canvas': 'true', role: 'img', style: 'width:100%;height:auto;display:block;touch-action:none;border-radius:6px;cursor:pointer' });
  canvas.width = W;
  canvas.height = IMG_H + EGM_H;

  const catRow = el(doc, 'div', 'eam3d-mode-grid');
  const catBtns = new Map(PLACEMENT_CATHETERS.map((id) => {
    const b = button(doc, 'eam3d-mode-btn', { 'data-eam3d-placement-catheter': id });
    b.addEventListener('click', () => update({ selected: id }));
    catRow.appendChild(b);
    return [id, b];
  }));

  const stepRow = el(doc, 'div', 'eam3d-mode-grid');
  const move = (delta) => update({ positions: { ...ex.positions, [ex.selected]: stepSite(ex.selected, ex.positions[ex.selected], delta) } });
  const prevBtn = button(doc, 'eam3d-btn', { 'data-eam3d-placement-step': '-1' });
  const nextBtn = button(doc, 'eam3d-btn', { 'data-eam3d-placement-step': '1' });
  const resetBtn = button(doc, 'eam3d-btn', { 'data-eam3d-placement-reset': 'true' });
  prevBtn.addEventListener('click', () => move(-1));
  nextBtn.addEventListener('click', () => move(1));
  resetBtn.addEventListener('click', () => update({ positions: startPositions() }));
  stepRow.append(prevBtn, nextBtn, resetBtn);

  const routeField = el(doc, 'label', 'eam3d-field');
  const routeLabel = el(doc, 'span');
  const routeSelect = el(doc, 'select', 'eam3d-select', null, { 'data-eam3d-placement-route': 'true' });
  const routeOptions = CS_ROUTES.map((r) => { const o = el(doc, 'option'); o.value = r; routeSelect.appendChild(o); return o; });
  routeSelect.addEventListener('change', () => update({ csRoute: routeSelect.value }));
  routeField.append(routeLabel, routeSelect);

  const summary = el(doc, 'div', 'eam3d-summary-box', null, { 'data-eam3d-placement-summary': 'true' });
  const list = el(doc, 'div', 'eam3d-list', null, { 'data-eam3d-placement-list': 'true' });
  card.append(title, intro, access, viewRow, canvas, catRow, stepRow, routeField, summary, list);

  function update(patch) {
    ex = { ...ex, ...patch };
    if (t) sync(t);
  }

  // ---- Drag and drop on the image ----
  const pointerPx = (ev) => {
    const r = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { left: 0, top: 0, width: W, height: IMG_H + EGM_H };
    return [((ev.clientX - r.left) * W) / (r.width || W), ((ev.clientY - r.top) * (IMG_H + EGM_H)) / (r.height || IMG_H + EGM_H)];
  };
  const tipPx = (id) => toPx(catheterPath(id, ex.positions[id], ex.view, ex.csRoute).tip);
  canvas.addEventListener('pointerdown', (ev) => {
    const [px, py] = pointerPx(ev);
    const near = PLACEMENT_CATHETERS.map((id) => ({ id, d: Math.hypot(tipPx(id)[0] - px, tipPx(id)[1] - py) })).sort((a, b) => a.d - b.d)[0];
    drag = { id: near.d <= GRAB_PX ? near.id : ex.selected, at: [px, py] };
    if (canvas.setPointerCapture && ev.pointerId != null) canvas.setPointerCapture(ev.pointerId);
    update({ selected: drag.id });
  });
  canvas.addEventListener('pointermove', (ev) => {
    if (!drag) return;
    drag = { ...drag, at: pointerPx(ev) };
    draw();
  });
  const drop = (ev) => {
    if (!drag) return;
    const [px, py] = ev && ev.clientX != null ? pointerPx(ev) : drag.at;
    const id = drag.id;
    drag = null;
    update({ positions: { ...ex.positions, [id]: nearestSite(id, ex.view, toWorld(px, py)) } });
  };
  canvas.addEventListener('pointerup', drop);
  canvas.addEventListener('pointercancel', () => { drag = null; draw(); });

  // ---- Drawing ----
  function drawSpine(ctx) {
    const band = spineBand(ex.view);
    const [x0] = toPx([band.left, 0]);
    const [x1] = toPx([band.right, 0]);
    ctx.fillStyle = 'rgba(203,213,225,0.16)';
    for (let y = band.top; y > band.bottom; y -= 0.62) {
      const [, py0] = toPx([0, y]);
      const [, py1] = toPx([0, y - 0.5]);
      ctx.fillRect(x0, py0, x1 - x0, py1 - py0);
    }
    if (band.landmarkX == null) return;
    const [lx] = toPx([band.landmarkX, 0]);
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = '#fde68a';
    ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, IMG_H); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#fde68a';
    ctx.font = '10px sans-serif';
    ctx.fillText(t.placement.spine, lx + 3, IMG_H - 6);
  }

  function drawShadow(ctx) {
    const outline = hull(SHADOW.map((p) => projectFluoro(p, ex.view))).map(toPx);
    ctx.fillStyle = 'rgba(148,163,184,0.14)';
    ctx.beginPath();
    outline.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = 'rgba(226,232,240,0.45)';
    ctx.beginPath();
    TA_RING.map((p) => toPx(projectFluoro(p, ex.view))).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  function drawCatheter(ctx, id, pass) {
    const path = catheterPath(id, ex.positions[id], ex.view, ex.csRoute);
    const [ex0, ey0] = toPx(path.entry);
    const [bx, by] = toPx(path.bend);
    const pts = path.electrodes.map(toPx);
    const selected = ex.selected === id;
    ctx.strokeStyle = EAM3D_CATHETERS[id].color;
    ctx.lineWidth = selected ? 3 : 2;
    ctx.beginPath();
    ctx.moveTo(ex0, ey0);
    ctx.quadraticCurveTo(bx, by, pts[0][0], pts[0][1]);
    pts.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    pts.forEach(([x, y]) => ctx.fillRect(x - 2, y - 2, 4, 4));
    if (id === 'cs' && ex.view === 'pa') {
      // The proximal bipole (CS 9-10) that the vertebral landmark rule reads.
      const [lx, ly] = toPx(path.landmark);
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(lx - 6, ly - 5, 12, 10);
    }
    const [tx, ty] = toPx(path.tip);
    ctx.strokeStyle = pass ? PASS_COLOR : FAIL_COLOR;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(tx, ty, selected ? 8 : 6, 0, 2 * Math.PI); ctx.stroke();
    ctx.fillStyle = EAM3D_CATHETERS[id].color;
    ctx.font = selected ? 'bold 11px sans-serif' : '10px sans-serif';
    ctx.fillText(t.placement.catheters[id], tx + 9, ty - 6);
  }

  /** Bipolar electrogram at the selected catheter's rule bipole: A, H and V with relative amplitudes. */
  function drawEgm(ctx) {
    const { egm } = siteOf(ex.selected, ex.positions[ex.selected]);
    const base = IMG_H + EGM_H * 0.62;
    ctx.fillStyle = '#0b1120';
    ctx.fillRect(0, IMG_H, W, EGM_H);
    ctx.strokeStyle = EAM3D_CATHETERS[ex.selected].color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(8, base);
    [['A', egm.a, 90], ['H', egm.h, 150], ['V', egm.v, 200]].forEach(([, amp, x]) => {
      const h = amp * EGM_H * 0.5;
      ctx.lineTo(x - 5, base); ctx.lineTo(x - 2, base - h); ctx.lineTo(x + 2, base + h * 0.6); ctx.lineTo(x + 5, base);
    });
    ctx.lineTo(W - 8, base);
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px sans-serif';
    ctx.fillText(t.placement.catheters[ex.selected], 8, IMG_H + 12);
    [['A', 90], ['H', 150], ['V', 200]].forEach(([k, x]) => ctx.fillText(k, x - 3, IMG_H + EGM_H - 4));
  }

  function draw() {
    const ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx || !t) return;
    const { results } = evaluateAll(ex.positions);
    ctx.fillStyle = '#1e232b';
    ctx.fillRect(0, 0, W, IMG_H);
    drawSpine(ctx);
    drawShadow(ctx);
    PLACEMENT_CATHETERS.filter((id) => id !== ex.selected).forEach((id) => drawCatheter(ctx, id, results[id].pass));
    drawCatheter(ctx, ex.selected, results[ex.selected].pass);
    if (drag) {
      ctx.strokeStyle = '#f8fafc';
      ctx.beginPath(); ctx.arc(drag.at[0], drag.at[1], 7, 0, 2 * Math.PI); ctx.stroke();
    }
    drawEgm(ctx);
  }

  function row(id, res, p) {
    const site = siteOf(id, ex.positions[id]);
    const mark = (ok) => (ok ? '✓' : '✗');
    const item = el(doc, 'div', 'eam3d-list-item', null, { 'data-eam3d-placement-row': id, 'data-pass': String(res.pass) });
    toggleClass(item, 'is-selected', ex.selected === id);
    toggleClass(item, 'is-applied', res.pass);
    const head = el(doc, 'div', 'eam3d-list-row');
    head.append(el(doc, 'span', 'eam3d-list-title', `${p.catheters[id]} · ${p.sites[id][site.id]}`), el(doc, 'span', 'eam3d-list-meta', res.pass ? p.pass : p.fail));
    const route = routeOf(id, ex.csRoute);
    const egm = `A ${level(site.egm.a, p.levels)} · H ${level(site.egm.h, p.levels)} · V ${level(site.egm.v, p.levels)}`;
    item.append(
      head,
      el(doc, 'div', 'eam3d-list-meta', `${p.routes[route]} · ${p.kit[id]}${id === 'cs' ? ` · ${p.csRouteNote[route]}` : ''}`),
      el(doc, 'div', 'eam3d-list-meta', `${mark(res.anatomy)} ${p.anatomy}: ${p.rules[id].anatomy}`),
      el(doc, 'div', 'eam3d-list-meta', `${mark(res.signal)} ${p.signal}: ${p.rules[id].signal} · ${egm}`)
    );
    item.addEventListener('click', () => update({ selected: id }));
    return item;
  }

  /** @param {object} text the workstation text (EAM3D_TEXT[lang]) */
  function sync(text) {
    t = text;
    const p = t.placement;
    title.textContent = p.title;
    intro.textContent = p.intro;
    access.textContent = ex.view === 'lao30' ? `${p.access} ${p.laoNote}` : p.access;
    viewBtns.forEach((b, v) => { b.textContent = p.views[v]; toggleClass(b, 'is-active', ex.view === v); });
    catBtns.forEach((b, id) => { b.textContent = p.catheters[id]; toggleClass(b, 'is-active', ex.selected === id); });
    prevBtn.textContent = p.prev;
    nextBtn.textContent = p.next;
    resetBtn.textContent = p.reset;
    routeLabel.textContent = p.csRoute;
    routeOptions.forEach((o) => { o.textContent = p.routes[o.value]; });
    routeSelect.value = ex.csRoute;
    canvas.setAttribute('aria-label', p.canvasLabel);
    const { results, passed } = evaluateAll(ex.positions);
    summary.textContent = p.summary(passed);
    list.replaceChildren(...PLACEMENT_CATHETERS.map((id) => row(id, results[id], p)));
    draw();
  }

  return {
    card,
    sync,
    /** Exercise state (tests): view, selected catheter, CS route, positions and the rule results. */
    getState: () => ({ ...ex, positions: { ...ex.positions }, ...evaluateAll(ex.positions) }),
    /** Put a catheter at a position (tests and presets). */
    place(id, siteId) {
      if (PLACEMENT_CATHETERS.includes(id)) update({ positions: { ...ex.positions, [id]: siteOf(id, siteId).id } });
    }
  };
}
