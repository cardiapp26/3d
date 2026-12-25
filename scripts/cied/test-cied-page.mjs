// CIED page (cardiac implantable electronic devices): the section menu groups, the 3D device
// lessons on their own page, the header and welcome entries, and the old EPS addresses that now
// land on the CIED page.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CIED_NAV_GROUPS, CIED_SECTION_LABELS, createCiedNav, lessonHref } from '../../src/cied/cied-nav.js';
import { viewFromHash, paramsFromHash, resolveLang, APP_TEXT } from '../../src/cied/app-text.js';
import { movedSectionHref } from '../../src/eps/moved-sections.js';
import { EP_VIEWS } from '../../src/eps/ep-panel.js';
import { EP_NAV_GROUPS } from '../../src/eps/ep-section-nav.js';
import { CARDIA_PAGES, pageOfMode } from '../../src/cardia-pages.js';
import { SITE_MODULES, SITE_BADGES } from '../../src/site-modules.js';
import { HOME_MODULES } from '../../src/home/home-data.js';

const root = new URL('../../', import.meta.url);
const bilingual = (text, where) => assert.ok(text?.tr && text?.en, `${where}: TR and EN`);

// Sections: the cied-panel views (read from the source, so the CSP model is not loaded in Node).
const panelSource = fs.readFileSync(new URL('src/cied/cied-panel.js', root), 'utf8');
const views = JSON.parse(panelSource.match(/CIED_VIEWS = Object\.freeze\((\[[^\]]*\])\)/)[1].replace(/'/g, '"'));
assert.deepEqual(views, ['csp', 'followup', 'temp'], 'CSP / LBBAP, the device follow-up and the temporary pacemaker are the CIED sections');
assert.deepEqual(CIED_NAV_GROUPS.flatMap((g) => g.sections), views, 'every section is listed once in the menu');
for (const id of views) bilingual(CIED_SECTION_LABELS[id], `section ${id}`);
for (const group of CIED_NAV_GROUPS) {
  bilingual(group.label, `group ${group.id}`);
  for (const lesson of group.lessons || []) { bilingual(lesson.label, `lesson ${lesson.mode}`); assert.equal(pageOfMode(lesson.mode), 'cied-anatomy', `${lesson.mode}: hosted by the CIED 3D page`); }
  for (const link of group.links || []) bilingual(link.label, `link ${link.id}`);
}
assert.equal(lessonHref('pacemaker'), './anatomy/#/mode/pacemaker');
assert.equal(viewFromHash('#/csp', views), 'csp');
assert.equal(viewFromHash('#/unknown', views), 'csp', 'unknown section opens the first');
assert.equal(viewFromHash('#/followup?case=pm-003', views), 'followup', 'route query does not change the section');
assert.equal(paramsFromHash('#/followup?case=pm-003').get('case'), 'pm-003');
assert.equal(viewFromHash('#/temp?case=capture', views), 'temp');
assert.equal(paramsFromHash('#/csp').toString(), '', 'no query');
assert.equal(resolveLang('?lang=en'), 'en');
for (const key of ['title', 'langLabel', 'shortcuts', 'disclaimer']) bilingual({ tr: APP_TEXT.tr[key], en: APP_TEXT.en[key] }, key);

// EPS keeps only EP content; old EPS addresses of the device sections move to the CIED page.
assert.ok(!EP_VIEWS.includes('csp'), 'no CSP view on the EPS page');
assert.ok(!EP_NAV_GROUPS.some((g) => g.id === 'pacing'), 'no pacing group in the EPS menu');
assert.deepEqual(EP_NAV_GROUPS.flatMap((g) => (g.lessons || []).map((l) => l.mode)), ['ablation'], 'EPS lists only the EP anatomy lesson');
assert.equal(movedSectionHref('#/csp'), '../cied/#/csp');
assert.equal(movedSectionHref('#/csp', '?lang=en'), '../cied/?lang=en#/csp', 'language query kept');
assert.equal(movedSectionHref('#/live'), null, 'EP sections stay');
assert.equal(movedSectionHref('#/constructor'), null, 'only own keys move');
// 3D device lessons: the EP anatomy page hands them to the CIED 3D page (main.js follows modeHref).
assert.deepEqual(CARDIA_PAGES['ep-anatomy'].groups.flatMap(([, ids]) => ids), ['ablation']);
assert.deepEqual(CARDIA_PAGES['cied-anatomy'].groups.flatMap(([, ids]) => ids), ['pacemaker', 'bachmann']);
assert.ok(fs.existsSync(new URL('cied/anatomy/index.html', root)) && fs.existsSync(new URL('cied/index.html', root)), 'CIED pages exist');
assert.match(fs.readFileSync(new URL('cied/anatomy/index.html', root), 'utf8'), /data-cardia-page="cied-anatomy"/);

// Header, badges and welcome card.
const order = SITE_MODULES.map((m) => m.id);
assert.equal(order.indexOf('cied'), order.indexOf('eps') + 1, 'CIED follows EPS in the module menu');
const cied = SITE_MODULES.find((m) => m.id === 'cied');
assert.equal(cied.path, './cied/');
assert.deepEqual(cied.aliases, ['cied-anatomy']);
bilingual(SITE_BADGES.cied, 'badge cied');
bilingual(SITE_BADGES['cied-anatomy'], 'badge cied-anatomy');
assert.ok(HOME_MODULES.some((m) => m.id === 'cied' && m.path === './cied/'), 'welcome card for CIED');

// Menu DOM on a minimal document: groups, tabs, lesson and related links, labels per language.
function node(tagName) {
  return {
    tagName, children: [], attributes: {}, listeners: {}, textContent: '', hidden: false, className: '',
    setAttribute(k, v) { this.attributes[k] = String(v); }, getAttribute(k) { return this.attributes[k]; },
    append(...kids) { this.children.push(...kids); }, replaceChildren(...kids) { this.children = kids; },
    addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); },
    click() { for (const fn of this.listeners.click || []) fn({ target: this }); }
  };
}
const doc = { createElement: node };
let lang = 'tr';
const chosen = [];
const nav = createCiedNav(doc, { getLang: () => lang, onSection: (id) => chosen.push(id) });
nav.render('csp');
const [toggle, body] = nav.element.children;
assert.equal(toggle.attributes['data-sublist-toggle'], '', 'shared collapsible toggle on top');
const groups = body.children;
assert.deepEqual(groups.map((g) => g.attributes['data-cied-group']), ['implant', 'related']);
const tab = groups[0].children.find((c) => c.attributes['data-cied-section'] === 'csp');
assert.equal(tab.textContent, 'CSP / LBBAP');
assert.equal(tab.attributes['aria-current'], 'page');
tab.click();
assert.deepEqual(chosen, ['csp']);
const followTab = groups[0].children.find((c) => c.attributes['data-cied-section'] === 'followup');
assert.equal(followTab.textContent, 'Cihaz kontrolü', 'follow-up tab in the implant and pacing group');
assert.deepEqual(groups[0].children.filter((c) => c.attributes['data-cied-lesson']).map((a) => a.attributes.href), ['./anatomy/#/mode/pacemaker', './anatomy/#/mode/bachmann']);
assert.equal(groups[1].children.find((c) => c.attributes['data-cied-link']).attributes.href, '../ecg/?lesson=pacing', 'paced ECG stays in the ECG module, linked here');
assert.equal(groups[0].children[0].textContent, 'İmplantasyon ve pacing');
lang = 'en';
nav.render('csp');
assert.equal(groups[0].children[0].textContent, 'Implantation and pacing');
assert.equal(nav.element.attributes['aria-label'], 'Sections');

console.log('PASS cied-page: CSP / LBBAP, device follow-up and temporary pacemaker sections, route query, 3D device lessons on the CIED 3D page, header and welcome entries, old EPS #/csp moves to CIED, bilingual menu');
