// One cine pane of the quiz: the existing cine controller (virtual-cine.js, the fluoroscopy
// renderer on a 72 bpm clock) plus selection, pointer drag and arrow keys that change the C-arm
// angle. Browser only.

import { createCine } from '../virtual/virtual-cine.js';
import { dragAngles, clampAngles } from '../virtual/virtual-camera.js';

/** Pointer travel (CSS px) below which a press is a tap that only selects the pane. */
const DRAG_THRESHOLD_PX = 4;
/** Degrees per arrow key press. */
const KEY_STEP_DEG = 5;

/** Arrow key to C-arm change: left RAO, right LAO, up cranial, down caudal. */
const KEY_DELTA = Object.freeze({ ArrowLeft: [-KEY_STEP_DEG, 0], ArrowRight: [KEY_STEP_DEG, 0], ArrowUp: [0, KEY_STEP_DEG], ArrowDown: [0, -KEY_STEP_DEG] });

/**
 * Creates a pane.
 * @param {{index:number, canvas:HTMLCanvasElement, getState:() => object, getAngles:() => {alpha:number, beta:number},
 *   onSelect:(index:number) => void, onAngles:(index:number, angles:{alpha:number, beta:number}) => void}} options
 * @returns {{cine:ReturnType<typeof createCine>, dispose:() => void}}
 */
export function createPane({ index, canvas, getState, getAngles, onSelect, onAngles }) {
  const cine = createCine({ canvas, getState, onPick: () => {} });
  let drag = null;

  const onDown = e => {
    onSelect(index);
    drag = { x: e.clientX, y: e.clientY, start: getAngles(), moved: false };
    canvas.setPointerCapture?.(e.pointerId);
  };
  const onMove = e => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
    drag.moved = true;
    onAngles(index, dragAngles(drag.start, dx, dy));
  };
  const onUp = e => {
    drag = null;
    canvas.releasePointerCapture?.(e.pointerId);
  };
  const onKey = e => {
    const delta = KEY_DELTA[e.key];
    if (!delta) return;
    e.preventDefault();
    const a = getAngles();
    onSelect(index);
    onAngles(index, clampAngles(a.alpha + delta[0], a.beta + delta[1]));
  };

  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  canvas.addEventListener('keydown', onKey);
  canvas.addEventListener('focus', () => onSelect(index));

  return {
    cine,
    dispose: () => {
      cine.dispose();
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('keydown', onKey);
    }
  };
}
