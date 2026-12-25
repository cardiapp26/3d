// Where each examination lesion (exam-findings.js) lives in the other modules:
// the catheterization scenario that gives its resting pressures and waveform
// flags (hemo-scenarios.js), and the jugular venous pattern (jvp-physiology.js).
// One table, so the pulse, the neck and the cross links agree.
//
// A lesion without its own catheterization scenario uses `normal`; `exact`
// tells the caller so. The pairing is a teaching choice: the scenarios are the
// severe textbook cases, the auscultation findings are not graded by severity.

import { SCENARIOS } from './hemo-scenarios.js';
import { JVP_SCENARIOS } from './jvp-physiology.js';

const FALLBACK = 'normal';

export const LESION_LINKS = Object.freeze({
  hocm: { hemoScenario: 'hocm' },
  aortic_stenosis: { hemoScenario: 'aortic_stenosis_severe' },
  aortic_regurgitation: { hemoScenario: 'aortic_regurgitation_severe' },
  mitral_stenosis: { hemoScenario: 'mitral_stenosis_severe' },
  // The catheterization case is the acute one (small atrium, giant v wave, fast rate).
  acute_mitral_regurgitation: { hemoScenario: 'mitral_regurgitation_severe' },
  vsd: { hemoScenario: 'vsd_left_to_right' },
  tricuspid_regurgitation: { jvpScenario: 'tr' },
  asd: { hemoScenario: 'asd_left_to_right' },
  tamponade_exam: { hemoScenario: 'tamponade', jvpScenario: 'tamponade' },
  constriction_exam: { hemoScenario: 'constrictive_pericarditis', jvpScenario: 'constriction' }
});

/**
 * Links of a lesion; unknown lesions and missing entries fall back to normal.
 * @returns {{ hemoScenario: string, jvpScenario: string, exact: boolean }} frozen;
 *   exact: the lesion has its own catheterization scenario
 */
export function linksFor(lesionId) {
  const link = Object.hasOwn(LESION_LINKS, lesionId) ? LESION_LINKS[lesionId] : {};
  const exact = Boolean(link.hemoScenario && SCENARIOS[link.hemoScenario]);
  return Object.freeze({
    hemoScenario: exact ? link.hemoScenario : FALLBACK,
    jvpScenario: JVP_SCENARIOS.includes(link.jvpScenario) ? link.jvpScenario : FALLBACK,
    exact
  });
}
