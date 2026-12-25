// Station: flutter in both directions round the tricuspid and the mitral annulus, focal and multifocal atrial tachycardia.
import { createRhythmLab } from './rhythm-lab.js';
import { ATRIAL_VIEW } from './atrial-rhythms-model.js';
import { atrialMapAnimator, atrialMapArt, atrialStrip } from './atrial-rhythms-art.js';
import { ATRIAL_TEXT } from './atrial-rhythms-text.js';
import { mountAtrialHeart } from './atrial-heart.js';

const doi = id => `https://doi.org/${id}`;
const SCENE = {
  key: 'atrial', text: ATRIAL_TEXT, initial: 'typical-ccw',
  groups: [
    ['macro', ['typical-ccw', 'typical-cw', 'mitral-ccw', 'mitral-cw']],
    ['focal', ['at-crista', 'at-csos', 'at-rspv', 'at-lspv']],
    ['multi', ['mat']],
    ['reference', ['sinus']]
  ],
  sources: [
    [doi('10.1053/euhj.2001.2658'), 'Saoudi et al. · 2001'], [doi('10.1111/j.1540-8167.1997.tb00775.x'), 'Kalman et al. · 1997'],
    [doi('10.1007/s003920070225'), 'Ndrepepa et al. · 2000'], [doi('10.1016/j.hrthm.2007.05.008'), 'Gerstenfeld et al. · 2007'],
    [doi('10.1161/01.cir.101.25.2928'), 'Jaïs et al. · 2000'], [doi('10.1016/j.jacc.2005.01.042'), 'Kistler et al. · 2005'],
    [doi('10.1016/j.jacc.2006.03.058'), 'Kistler et al. · 2006'], [doi('10.1016/j.jacep.2021.05.005'), 'Kistler et al. · 2021'],
    [doi('10.1378/chest.113.1.203'), 'McCord &amp; Borzak · 1998'], [doi('10.1093/eurheartj/ehz467'), 'ESC SVT · 2019']
  ],
  map: { mount: mountAtrialHeart, view: ATRIAL_VIEW, art: atrialMapArt, animator: atrialMapAnimator },
  strip: atrialStrip,
  rows: (id, t) => t.rows[id]
};
export const createAtrialRhythmsLab = options => createRhythmLab({ ...options, scene: SCENE });
