import { pathPoints } from './activation-mesh.js';
import { FRONT, PVC_PLACES, PVC_VIEW, VENTRICLES_FRONT } from './pvc-sites-model.js';

// Orthographic rotation of a schematic anterior shell. Depth is illustrative.
// Keep oblique views within the modeled surface, without inventing a posterior map.
function vertex(x, y) {
  const u = (x - 296) / 168, v = (y - 228) / 158;
  return [x - 296, y - 228, 62 - 65 * u * u - 48 * v * v];
}
const boundary = pathPoints(VENTRICLES_FRONT).map(p => vertex(...p));
const faces = FRONT.cells.map(({ d }) => d.slice(1, -1).split('L').map(pair => vertex(...pair.split(' ').map(Number))));
const limit = (v, max) => Math.min(max, Math.max(-max, v));

export function enablePvcOrbit(svg, signal) {
  let yaw = 0, pitch = 0, drag;
  svg.tabIndex = 0;
  function render() {
    const tilted = !!(yaw || pitch);
    svg.querySelectorAll('[data-anterior]').forEach(g => { g.style.display = tilted ? 'none' : ''; });
    const shell = svg.querySelector('[data-shell]');
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const project = ([x,y,z]) => {
      const px = 296 + cy*x + sy*z;
      const py = 228 + cp*y + sp*(cy*z - sy*x);
      return px.toFixed(1) + ' ' + py.toFixed(1);
    };
    const outline = svg.querySelector(shell.dataset.shell.slice(4, -1) + ' path');
    outline.setAttribute('d', tilted ? 'M' + boundary.map(project).join('L') + 'Z' : VENTRICLES_FRONT);
    shell.querySelectorAll('[data-rl-cell]').forEach(node => {
      const i = Number(node.dataset.rlCell);
      node.setAttribute('d', tilted ? 'M' + faces[i].map(project).join('L') + 'Z' : FRONT.cells[i].d);
    });
    svg.querySelectorAll('[data-rl-site]').forEach(node => {
      const { at, deep } = PVC_PLACES[node.dataset.rlSite];
      const p = vertex(...at);
      if (deep) p[2] -= node.dataset.rlSite === 'crux' ? 85 : 40;
      node.setAttribute('transform', 'translate(' + project(p) + ')');
    });
    const view = svg.querySelector('[data-front-caption]');
    view.style.display = tilted ? 'none' : '';
    svg.querySelector('[data-oblique]').style.display = tilted ? '' : 'none';
  }
  function rotate(x,y) {
    yaw = limit(x, .76);
    pitch = limit(y, .48);
    render();
  }
  svg.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button || svg.viewBox.baseVal.width < PVC_VIEW.width) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw, pitch };
  }, { signal });
  svg.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId || !e.buttons) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.hypot(dx,dy) < 4) return;
    svg.setPointerCapture(e.pointerId);
    const scale = 3 / svg.getBoundingClientRect().width;
    rotate(drag.yaw + dx*scale, drag.pitch + dy*scale);
  }, { signal });
  for (const type of ['pointerup','pointercancel','lostpointercapture']) {
    svg.addEventListener(type, e => { if (drag?.id === e.pointerId && (type !== 'lostpointercapture' || e.target === svg)) drag = null; }, { signal });
  }
  svg.addEventListener('keydown', e => {
    const step = { ArrowRight:[.12,0], ArrowLeft:[-.12,0], ArrowDown:[0,.12], ArrowUp:[0,-.12], Home:[-yaw,-pitch] }[e.key];
    if (!step) return;
    e.preventDefault();
    rotate(yaw + step[0], pitch + step[1]);
  }, { signal });
  const observer = new MutationObserver(() => { if (svg.querySelector('[data-shell]')) render(); });
  observer.observe(svg, { childList: true });
  signal.addEventListener('abort', () => observer.disconnect());
  return () => rotate(0,0);
}
