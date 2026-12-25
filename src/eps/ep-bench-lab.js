import { domKit } from './ep-mini-egm.js';

/*
 * Tabbed shell for the teaching workbenches (SVT maneuvers, VT mapping,
 * ablation biophysics, AF/flutter). One workbench per tab; each tool is
 * { id, label: { tr, en }, create(doc, getLang) } and returns { element, render }.
 * `attr` names the data attributes: data-<attr> on the shell,
 * data-<attr>-tool on the tab buttons.
 */
export function createBenchLab(doc, getLang, { attr, text, tools: defs }) {
  const { el, button } = domKit(doc);
  const L = () => (getLang() === 'en' ? 'en' : 'tr');
  const state = { tool: defs[0].id };
  const root = el('section', 'basics-card ep-lab', { [`data-${attr}`]: '' });
  const title = el('h4'), intro = el('p', 'amap-note');
  const nav = el('nav', 'wpw-page-nav', { [`data-${attr}-nav`]: '' });
  const body = el('div', 'ep-lab-body');
  root.append(title, intro, nav, body);
  const tools = defs.map((tool) => {
    const instance = tool.create(doc, L);
    const b = button('amap-toggle', { [`data-${attr}-tool`]: tool.id }, () => { state.tool = tool.id; render(); });
    nav.append(b); body.append(instance.element);
    return { ...tool, instance, b };
  });
  nav.hidden = tools.length < 2;
  function render() {
    const t = text[L()];
    title.textContent = t.title; intro.textContent = t.intro;
    for (const tool of tools) {
      const on = tool.id === state.tool;
      tool.b.textContent = tool.label[L()];
      tool.b.setAttribute('aria-pressed', String(on));
      tool.instance.element.hidden = !on;
      if (on) tool.instance.render();
    }
  }
  render();
  return { element: root, render, tool: (id) => tools.find((t) => t.id === id)?.instance, select(id) { state.tool = id; render(); } };
}
