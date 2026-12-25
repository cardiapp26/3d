// URL hash state of the angiography studio (#a=-35&b=-45&sys=left).

import { CORONARY_SYSTEMS } from './angio-data.js';

/**
 * Parses URL hash parameters (#a=-35&b=-45&sys=left)
 */
export function parseHashParams() {
  const hash = (typeof window !== 'undefined' ? window.location.hash : '').replace(/^#\/?/, '');
  const params = new URLSearchParams(hash);
  let alpha = 45; // Default Spider view LAO 45
  let beta = -35; // Default Spider view CAU 35
  let system = 'left';

  if (params.has('a')) {
    const parsedA = Number(params.get('a'));
    if (!Number.isNaN(parsedA)) alpha = Math.max(-90, Math.min(90, parsedA));
  }
  if (params.has('b')) {
    const parsedB = Number(params.get('b'));
    if (!Number.isNaN(parsedB)) beta = Math.max(-45, Math.min(45, parsedB));
  }
  if (params.has('sys') && CORONARY_SYSTEMS.some(s => s.id === params.get('sys'))) {
    system = params.get('sys');
  }

  return { alpha, beta, system };
}

/**
 * Updates URL hash without page reload (#a=-35&b=-45&sys=left)
 */
export function updateHashParams(alpha, beta, system) {
  if (typeof window === 'undefined') return;
  const a = Math.round(alpha);
  const b = Math.round(beta);
  const newHash = `#a=${a}&b=${b}&sys=${system}`;
  if (window.location.hash !== newHash) {
    history.replaceState(null, '', newHash);
  }
}
