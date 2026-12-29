// Station: premature ventricular complexes by site of origin.
import { leads, vectorLesson } from './lead-vectors.js';
import { VES_SOURCES, vesRegion } from '../eps/ves-loc-model.js';
import { createRhythmLab } from './rhythm-lab.js';
import { mountPvcHeart } from './pvc-heart.js';
import { PVC_VIEW, TIMELINE, pvcLead } from './pvc-sites-model.js';
import { pvcMapAnimator, pvcMapArt, pvcStrip, pvcStripAnimator } from './pvc-sites-art.js';
import { PVC_TEXT, pvcRow } from './pvc-sites-text.js';

const CITED = ['morphology', 'anatomy', 'crux', 'stepwise', 'consensus', 'ratio', 'dixit', 'park', 'asirvatham', 'aortic-root'];
const SCENE = {
  key: 'pvc', text: PVC_TEXT, initial: 'rvot-septal',
  groups: [
    ['outflow', ['rvot-septal', 'rvot-free', 'lvot-cusp', 'lv-summit']],
    ['base', ['para-his', 'tricuspid', 'mitral', 'crux']],
    ['cavity', ['papillary-pm', 'papillary-al', 'fascicle', 'moderator']]
  ],
  sources: [['https://doi.org/10.1111/jce.14152', 'Yamada · Twelve-lead electrocardiographic localization of idiopathic premature ventricular contraction origins (2019)'], ...VES_SOURCES.filter(s => CITED.includes(s.id)).map(s => [s.url, s.title])],
  map: { mount: mountPvcHeart, view: PVC_VIEW, art: pvcMapArt, animator: pvcMapAnimator },
  vectors(host,id,lang,atlas,seek){
    const draw=vectorLesson(host,{
      lang,width:vesRegion(id).width,signals:leads.map(lead=>pvcLead(id,lead)),atlas,
      initial:'QRS',seek:k=>seek(TIMELINE.pvc+k)
    });
    return ms=>draw(ms-TIMELINE.pvc);
  },
  strip: pvcStrip, stripAnimator: pvcStripAnimator, followCursor: false, rows: pvcRow
};
export const createPvcSitesLab = options => createRhythmLab({ ...options, scene: SCENE });
