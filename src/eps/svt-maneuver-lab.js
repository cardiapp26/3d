import { createSavaTool } from './sava-tool.js';
import { createPvcSvtTool } from './pvc-svt-tool.js';
import { createJetAvnrtTool } from './jet-avnrt-tool.js';
import { createBenchLab } from './ep-bench-lab.js';

// SVT maneuver laboratory on the SVT algorithm tab (shell: ep-bench-lab.js).
const TOOLS = [
  { id: 'sava', label: { tr: 'SA-VA ve PPI', en: 'SA-VA and PPI' }, create: createSavaTool },
  { id: 'pvc', label: { tr: 'SVT sırasında PVC', en: 'PVC during SVT' }, create: createPvcSvtTool },
  { id: 'jet', label: { tr: 'JT mi AVNRT mi?', en: 'JT or AVNRT?' }, create: createJetAvnrtTool }
];
const TEXT = {
  tr: { title: 'SVT manevra laboratuvarı', intro: 'Manevrayı kendiniz uygulayın, kaydı ölçün ve ölçütlerin nerede yanıldığını görün.' },
  en: { title: 'SVT maneuver laboratory', intro: 'Deliver the maneuver yourself, measure the recording and see where the criteria fail.' }
};

export function createSvtManeuverLab(doc, getLang = () => 'tr') {
  return createBenchLab(doc, getLang, { attr: 'svt-lab', text: TEXT, tools: TOOLS });
}
