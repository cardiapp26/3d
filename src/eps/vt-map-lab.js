import { createDeepTool, createTwgpTool, createHiddenTool, createVoltageTool } from './vt-map-tools.js';
import { VT_MAP_TEXT } from './vt-map-text.js';
import { createBenchLab } from './ep-bench-lab.js';

// Scar VT functional mapping laboratory below the Substrate tab (shell: ep-bench-lab.js).
const label = (id) => ({ tr: VT_MAP_TEXT.tr.tabs[id], en: VT_MAP_TEXT.en.tabs[id] });
const TOOLS = [
  { id: 'deep', label: label('deep'), create: createDeepTool },
  { id: 'twgp', label: label('twgp'), create: createTwgpTool },
  { id: 'hidden', label: label('hidden'), create: createHiddenTool },
  { id: 'voltage', label: label('voltage'), create: createVoltageTool }
];
const TEXT = { tr: VT_MAP_TEXT.tr.lab, en: VT_MAP_TEXT.en.lab };

export function createVtMapLab(doc, getLang = () => 'tr') {
  return createBenchLab(doc, getLang, { attr: 'vt-lab', text: TEXT, tools: TOOLS });
}
