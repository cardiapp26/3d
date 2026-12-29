// Electrophysiological anatomy panel (ep-panel.js) against a minimal fake
// DOM: strip and side columns, section / case / clip / evidence flow,
// neutral diagnosis, maneuver cards and validity, the 2D schematic in place
// of the 3D zone arcs, the live tab, pharmacology strips and TR/EN.
import assert from 'node:assert/strict';
import { createEpPanel } from '../../src/eps/ep-panel.js';
import { EP_RECORDING_IDS, epRecording, epClips } from '../../src/eps/ep-cases.js';

// createEpPanel against a minimal fake DOM.
function fakeElement(tagName) {
  const node = {
    tagName, children: [], attributes: {}, listeners: {}, dataset: {}, className: '', textContent: '', hidden: false,
    value: '', clientWidth: tagName === 'canvas' ? 600 : 0, clientHeight: tagName === 'canvas' ? 240 : 0, width: 0, height: 0,
    style: {}, getContext: () => null,
    appendChild(child) { node.children.push(child); return child; },
    append(...kids) { node.children.push(...kids); },
    replaceChildren(...kids) { node.children = kids; },
    setAttribute(k, v) { node.attributes[k] = String(v); if (k.startsWith('data-')) node.dataset[k.slice(5).replace(/-(\w)/g, (_, c) => c.toUpperCase())] = String(v); },
    getAttribute(k) { return node.attributes[k] ?? null; },
    addEventListener(type, fn) { node.listeners[type] = fn; }
  };
  return node;
}
const fakeDoc = { createElement: fakeElement, createElementNS: (ns, tag) => fakeElement(tag) };
const mount = { ...fakeElement('div'), ownerDocument: fakeDoc };
mount.appendChild = (child) => { mount.children.push(child); return child; };
const picked = [];
const panel = createEpPanel(mount, { getLang: () => 'tr', onScenario: (id) => picked.push(id) });
assert.ok(panel && panel.element.className === 'egm-panel', 'panel root class');
// The lesson content sits in the .ep-lesson box (the live laboratory replaces it as a whole).
const hasClass = (c, name) => (c.className || '').split(' ').includes(name);
const lessonBox = panel.element.children.find((c) => hasClass(c, 'ep-lesson'));
// The Maneuvers recording list sits before the body; the body box holds the strip and side columns.
assert.deepEqual(lessonBox.children.map((c) => c.className), ['ep-lesson-list', 'ep-lesson-body'], 'recording list beside the lesson body');
// The body holds the reading column (strip and side) and the laboratory column (right column on wide screens).
const [readCol, labCol] = lessonBox.children[1].children;
assert.deepEqual([readCol.className, labCol.className], ['ep-lesson-read', 'ep-lesson-labs'], 'reading column beside the laboratory column');
const columns = readCol.children;
assert.deepEqual(columns.map((c) => c.className), ['ep-strip', 'ep-side'], 'strip column beside the side column');
assert.ok(labCol.children.length === 5 && labCol.children.every((c) => !columns[1].children.includes(c)), 'the five laboratories sit in their own column');
const viewBarOf = () => columns[0].children.find((c) => hasClass(c, 'ep-view'));
const byClass = (name) => [...panel.element.children, ...columns.flatMap((c) => c.children), ...labCol.children].find((c) => hasClass(c, name));
// Section tabs sit in the grouped left menu (ep-section-nav.js): .ep-nav > .ep-sections > groups > buttons.
const tabButtonsOf = (root) => root.children.find((c) => hasClass(c, 'ep-nav')).children.find((c) => hasClass(c, 'ep-sections')).children.flatMap((g) => g.children.filter((c) => c.tagName === 'button'));
const tabGroups = panel.element.children.find((c) => hasClass(c, 'ep-nav')).children.find((c) => hasClass(c, 'ep-sections')).children;
const tabs = { children: tabButtonsOf(panel.element) };
const tabOf = (list, id) => list.children.find((b) => b.attributes['data-ep-section'] === id);
const row = byClass('egm-scenarios');
const text = byClass('egm-text');
const title = byClass('egm-title');
assert.equal(tabs.children.length, 19, 'three lesson sections, live recording, mapping, pace map, substrate, mapping basics, AF mapping, EGM basics, standard EPS, SVT, wide QRS, WPW, AP signals, VES localization, EGM recording, conduction system and 3D map tabs (CSP / LBBAP moved to the CIED page)');
assert.ok(tabOf(tabs, 'ap-signals'));
assert.equal(tabOf(tabs, 'csp'), undefined, 'no CSP / LBBAP tab on the EPS page');
assert.deepEqual(tabGroups.map((g) => g.attributes['data-ep-group']), ['foundations', 'cases', 'mapping', 'localization'], 'four section groups in learning order (pacing and devices moved to the CIED page)');
const navOrder = (g) => g.children.filter((c) => c.attributes?.['data-ep-section'] || c.attributes?.['data-ep-lesson']).map((c) => c.attributes['data-ep-section'] || `3d:${c.attributes['data-ep-lesson']}`);
assert.deepEqual(navOrder(tabGroups[0]), ['conduction', '3d:ablation', 'recording', 'basics', 'stdeps'], 'foundations: conduction system, its 3D anatomy, recording, EGM basics, standard EPS');
assert.deepEqual(navOrder(tabGroups[1]), ['maneuver', 'svt', 'wct', 'diagnosis', 'treatment', 'live'], 'tachycardia work-up: maneuvers, algorithms, cases, treatment, live lab');
assert.deepEqual(tabGroups.flatMap((g) => g.children.filter((c) => c.tagName === 'a').map((a) => a.attributes.href)), ['./anatomy/#/mode/ablation'], 'only the 3D EP anatomy lesson stays in the EPS menu (device lessons live on the CIED page)');

// Lesson entry: the legacy scenario ids open the treatment clips.
panel.openLesson('sinus');
assert.deepEqual(panel.getState(), { section: 'treatment', caseId: 'avnrt-typical', clipId: 'sinus', evidence: false, live: false });
assert.deepEqual(row.children.map((b) => b.attributes['data-egm-scenario']), ['sinus', 'slow-target', 'junctional-rf', 'junctional-va-block', 'junctional-av-block', 'rf-pac-mimic', 'avj-ablation'], 'legacy treatment clips in order, then the F36 RF warning strips (Handbook 8.3B) and the F57 AV node ablation strip (Tracing 8.2a-ii)');
assert.equal(row.children[0].attributes['aria-pressed'], 'true');
row.children[2].listeners.click();
assert.deepEqual(picked, ['junctional-rf'], 'onScenario called on click');
assert.ok(text.textContent.includes('tek başına'), 'junctional text warns');
assert.ok(byClass('ep-endpoint').textContent.includes('indüklenememesi'), 'endpoint shown in treatment');

// Diagnosis: numbered cases, neutral title, evidence toggle.
tabOf(tabs, 'diagnosis').listeners.click();
assert.equal(panel.getState().section, 'diagnosis');
// Diagnosis uses the grouped list too, with its groups numbered so the list does not name the mechanism.
assert.equal(lessonBox.attributes['data-layout'], 'list', 'diagnosis tab: list layout');
assert.equal(lessonBox.children[0].hidden, false, 'recording list shown in Diagnosis');
// The list holds its fold toggle, then the items (collapsible-list.js).
const dxItems = lessonBox.children[0].children.find((n) => n.className === 'sublist-body').children;
assert.equal(dxItems[0].textContent, 'Olgu 01', 'diagnosis groups are numbered, not named');
assert.equal(dxItems.filter((n) => n.attributes['data-ep-lesson-lab']).length, 0, 'no laboratory entry in Diagnosis');
assert.equal(title.textContent, 'Taşikardi kaydı (mekanizma gizli)', 'mechanism hidden');
const caseSelect = byClass('ep-case').children[1];
assert.ok(caseSelect.children.every((o) => /^Olgu \d\d$/.test(o.textContent)), 'diagnosis cases are numbered, not named');
assert.ok(text.textContent.includes('Kanıtı göster'), 'neutral prompt');
const evidence = byClass('ep-evidence');
assert.equal(evidence.hidden, false);
evidence.listeners.click();
assert.equal(panel.getState().evidence, true);
assert.ok(title.textContent.includes('AVNRT'), 'evidence reveals the mechanism');
assert.ok(byClass('ep-compare').textContent.includes('CS ağzı karşılaştırması'), 'CS ostium comparison note');
evidence.listeners.click();
assert.equal(panel.getState().evidence, false, 'evidence toggles back');

// Maneuvers: card fields and validity state.
tabOf(tabs, 'maneuver').listeners.click();
panel.setScenario('avnrt-typ-vop-noncapture');
assert.equal(byClass('ep-result').dataset.result, 'invalidCapture');
assert.ok(byClass('ep-result').textContent.includes('yakalama yok'));
const card = byClass('ep-card');
assert.equal(card.children.length, 10, 'five dt/dd pairs on the maneuver card');
assert.ok(byClass('ep-measures').textContent.includes('TCL 360 ms'), 'measurements from the events');
// Maneuvers use the grouped recording list (as in the SVT tab): one group per case, its clips, then its laboratory.
const lessonList = lessonBox.children[0];
const listBody = lessonList.children.find((n) => n.className === 'sublist-body');
assert.equal(lessonBox.attributes['data-layout'], 'list', 'maneuver tab: list layout');
assert.equal(lessonList.hidden, false, 'recording list shown in Maneuvers');
const listItems = listBody.children.filter((n) => n.attributes['data-ep-lesson-item']);
const maneuverIds = EP_RECORDING_IDS.filter((id) => epRecording(id).section === 'maneuver');
const listedIds = listItems.map((n) => n.attributes['data-ep-lesson-item']);
assert.ok(maneuverIds.every((id) => listedIds.includes(id)), 'every maneuver clip in the list');
// The rest are baselines: the first Diagnosis strip of a laboratory-only case (no maneuver clip of its own).
const baselines = listedIds.filter((id) => !maneuverIds.includes(id));
assert.ok(baselines.length > 0, 'laboratory-only cases open on a baseline strip');
for (const id of baselines) {
  const rec = epRecording(id);
  assert.equal(rec.section, 'diagnosis', `${id}: baseline from Diagnosis`);
  assert.equal(epClips(rec.caseId, 'diagnosis')[0], id, `${id}: the case's first Diagnosis strip`);
  assert.equal(epClips(rec.caseId, 'maneuver').length, 0, `${id}: only for a case without maneuver clips`);
}
assert.equal(listItems.filter((n) => n.attributes['aria-pressed'] === 'true').map((n) => n.attributes['data-ep-lesson-item']).join(), 'avnrt-typ-vop-noncapture', 'open clip pressed');
assert.equal(listBody.children[0].textContent, 'Tipik AVNRT (slow-fast)', 'first group names its case');
const labItems = listBody.children.filter((n) => n.attributes['data-ep-lesson-lab']);
assert.ok(labItems.length >= 9 && labItems.some((n) => n.attributes['data-ep-lesson-lab'] === 'avnrt-atypical'), 'a case without clips is reached through its laboratory entry');
listItems.find((n) => n.attributes['data-ep-lesson-item'] === 'ap-ll-hispvc').listeners.click();
assert.equal(panel.getState().caseId, 'ap-left-lateral', 'a list item opens its case');
assert.equal(panel.getScenario(), 'ap-ll-hispvc', 'and its clip');
panel.setScenario('avnrt-typ-vop-noncapture');

// Language switch and unknown ids.
panel.setLanguage('en');
assert.equal(tabOf(tabs, 'live').textContent, 'Live recording');
assert.ok(byClass('ep-result').textContent.includes('no capture'));
panel.setScenario('bogus');
assert.equal(panel.getScenario(), 'avnrt-typ-vop-noncapture', 'unknown scenario ignored');
assert.doesNotThrow(() => panel.draw({ phase: 0.3 }));
assert.doesNotThrow(() => panel.draw(null));

// Pharmacological examples own the strip only while active, and their phase
// title follows the selected drug and language.
panel.setScenario('avnrt-typ-parahis');
const pharma = byClass('ep-pharma');
const pharmaAction = (id) => pharma.children.find((n) => n.className === 'ep-pace-actions').children.find((b) => b.dataset.epPharmaAction === id);
pharmaAction('show').listeners.click();
assert.equal(panel.getRecording().lab, 'pharma');
assert.equal(panel.getRecording().phase, 'after');
assert.ok(title.textContent.includes('Atropine') && title.textContent.includes('After'));
assert.equal(panel.getZone(), null, 'drug effect is not an ablation target');
const phaseRow = pharma.children.find((n) => n.dataset.epPharmaPhases === '');
phaseRow.children[0].listeners.click();
assert.equal(panel.getRecording().phase, 'before');
panel.setLanguage('tr');
assert.ok(title.textContent.includes('Atropin') && title.textContent.includes('Önce'));
panel.setScenario('avnrt-typ-parahis');
assert.equal(pharma.children.find((n) => n.tagName === 'table').hidden, true, 'comparison retires when another strip is active');
tabOf(tabs, 'diagnosis').listeners.click();
assert.equal(pharma.hidden, true, 'drug panel stays in Maneuvers');
panel.hide();
assert.equal(panel.element.hidden, true);
panel.show();
assert.equal(panel.element.hidden, false);


// The schematic shows the zone only once the reading is open; nodal rhythms also show the standardized AVN diagram.
panel.setScenario('sinus');
assert.equal(panel.getState().section, 'treatment');
assert.equal(panel.schematic.getOptions().zone, 'koch-slow-pathway', 'zone on the schematic');
assert.equal(panel.nodalSchematic.getPreset(), 'sinus-dual', 'nodal schematic active on AVNRT treatment clip');
assert.equal(panel.nodalSchematic.element.hidden, false);
tabOf(tabs, 'diagnosis').listeners.click();
assert.equal(panel.schematic.getOptions().zone, null, 'neutral diagnosis hides the zone');
assert.equal(panel.nodalSchematic.element.hidden, true, 'neutral diagnosis hides the nodal schematic');

// Ladder: locked while the diagnosis is neutral, open with the evidence.
const ladderBtn = viewBarOf().children.find((c) => c.attributes['data-ep-ladder'] === '');
tabOf(tabs, 'diagnosis').listeners.click();
panel.setScenario('avnrt-typ-svt');
ladderBtn.listeners.click();
assert.equal(ladderBtn.disabled, true, 'locked in the neutral diagnosis');
assert.equal(panel.getView().ladder, false);
assert.equal(panel.nodalSchematic.element.hidden, true, 'nodal schematic stays hidden while diagnosis is neutral');
byClass('ep-evidence').listeners.click();
assert.equal(ladderBtn.disabled, false, 'open with the evidence');
assert.equal(panel.getView().ladder, true);
assert.equal(panel.nodalSchematic.element.hidden, false, 'evidence reveals the standardized AVN schematic');
assert.equal(panel.nodalSchematic.getPreset(), 'avnrt-sf');

// Views: the live tab replaces the lesson box; onSection reports tab clicks.
const seen = [];
const mount2 = { ...fakeElement('div'), ownerDocument: fakeDoc };
mount2.appendChild = (child) => { mount2.children.push(child); return child; };
const panel2 = createEpPanel(mount2, { getLang: () => 'tr', initial: 'live', onSection: (id) => seen.push(id) });
assert.equal(panel2.getActiveView(), 'live', 'initial live view');
const lesson2 = panel2.element.children.find((c) => hasClass(c, 'ep-lesson'));
assert.equal(lesson2.hidden, true, 'lesson hidden in live view');
const tabs2 = { children: tabButtonsOf(panel2.element) };
tabOf(tabs2, 'diagnosis').listeners.click();
assert.equal(panel2.getActiveView(), 'diagnosis');
assert.equal(lesson2.hidden, false);
tabOf(tabs2, 'live').listeners.click();
assert.deepEqual(seen, ['diagnosis', 'live']);
panel2.showView('treatment');
assert.equal(panel2.getActiveView(), 'treatment');
panel2.openEam3d({ scenario: 'vt-ischemic', mapMode: 'voltage', rail: 'survey' });
assert.equal(panel2.getActiveView(), 'eam3d');
assert.equal(panel2.eam3d.getState().scenarioId, 'vt-ischemic');
assert.equal(panel2.eam3d.getState().mapMode, 'voltage');
panel2.showView('treatment');
panel2.showView('bogus');
assert.equal(panel2.getActiveView(), 'treatment', 'unknown view ignored');
panel2.live.setActive(false);

console.log('PASS ep-panel: strip + side columns, sections, neutral diagnosis with evidence toggle, maneuver cards and validity, schematic zone, live view and onSection, pharmacology strips, TR/EN');
