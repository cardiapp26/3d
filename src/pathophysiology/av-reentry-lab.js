// Station: preexcitation (Kent, Mahaim), orthodromic and antidromic AVRT, typical and atypical AVNRT.
import { createRhythmLab } from './rhythm-lab.js';
import { REENTRY_VIEW, reentryMapAnimator, reentryMapArt, reentryStrip } from './av-reentry-art.js';
import { mountAvReentryHeart } from './av-reentry-heart.js';
import { REENTRY_TEXT } from './av-reentry-text.js';

const doi = id => `https://doi.org/${id}`;
const SCENE = {
  key: 'reentry', text: REENTRY_TEXT, initial: 'wpw',
  groups: [['sinus', ['normal', 'wpw', 'mahaim-sinus']], ['avrt', ['orthodromic', 'antidromic', 'mahaim']], ['avnrt', ['avnrt', 'avnrt-atypical']]],
  sources: [
    [doi('10.1093/eurheartj/ehz467'), 'ESC SVT · 2019'], [doi('10.1016/0735-1097(93)90720-l'), 'Kalbfleisch et al. · 1993'],
    [doi('10.1016/s0735-1097(96)00490-1'), 'Tai et al. · 1997'], [doi('10.1093/europace/eus354'), 'Brembilla-Perrot et al. · 2013'],
    [doi('10.15420/aer.2022.12'), 'Sternick et al. · 2022']
  ],
  map: { mount: mountAvReentryHeart, view: REENTRY_VIEW, art: reentryMapArt, animator: reentryMapAnimator },
  strip: reentryStrip,
  rows: (id, t) => t.rows[id]
};
export const createAvReentryLab = options => createRhythmLab({ ...options, scene: SCENE });
