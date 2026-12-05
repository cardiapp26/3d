import { FAMILIES, FAMILY_IDS, FOOTNOTES, GROUPS, evaluate } from './wct-dx-model.js';
import { WCT_DX_TEXT } from './wct-dx-text.js';
import { createSvtRecordings, WCT_EXAMPLE_GROUPS, WCT_EXAMPLE_NOTE } from './svt-dx-recordings.js';

/*
 * Wide QRS algorithm tab (handbook Figure 9c): the findings of the wide QRS
 * tachycardia work-up as buttons; the candidates beside them, grouped by the
 * figure's branches, show which finding excludes, favors or proves which
 * mechanism, and why. Same layout and classes as the SVT algorithm tab
 * (svt-dx-panel.js); pure logic lives in wct-dx-model.js. Its worked
 * recordings (VT versus aberrant SVT, scar VT, pre-excited tachycardias) sit
 * above the findings, as the SVT tab's do.
 */

const STEPS = ['ecg', 'ep', 'maneuver'];
const MARKS = ['*', '**', '†'];

export function createWctDxPanel(doc, { getLang = () => 'tr', onOpenClip = null } = {}) {
  const el = (tag, cls, attrs = {}) => {
    const n = doc.createElement(tag);
    if (cls) n.className = cls;
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    return n;
  };
  const T = () => WCT_DX_TEXT[getLang() === 'en' ? 'en' : 'tr'];
  const state = { active: false, selection: {} };

  const root = el('section', 'svt', { 'data-wct': '' });
  root.hidden = true;
  const heading = el('h3', 'amap-title');
  const intro = el('p', 'amap-note');
  const source = el('p', 'amap-source');
  const supportive = el('section', 'basics-card', { 'data-wct-supportive': '' });
  const supTitle = el('h4');
  const supList = el('ul', 'basics-lines');
  const supProof = el('p', 'amap-note');
  supportive.append(supTitle, supList, supProof);
  const layout = el('div', 'svt-layout');
  const findings = el('div', 'svt-findings');
  const aside = el('aside', 'svt-aside basics-card', { 'data-wct-candidates': '' });
  layout.append(findings, aside);
  const recordings = createSvtRecordings(doc, () => (getLang() === 'en' ? 'en' : 'tr'), { groups: WCT_EXAMPLE_GROUPS, prefix: 'wctrec', note: WCT_EXAMPLE_NOTE, onOpenClip });
  root.append(heading, intro, supportive, recordings.element, layout, source);

  const toggle = (groupId, option) => {
    const { [groupId]: current, ...rest } = state.selection;
    state.selection = current === option ? rest : { ...rest, [groupId]: option };
    render();
  };
  const stepHeads = new Map();
  const cards = [];
  for (const step of STEPS) {
    const head = el('h4', 'svt-step', { 'data-wct-step': step });
    stepHeads.set(step, head);
    findings.append(head);
    for (const group of GROUPS.filter((g) => g.step === step)) {
      const card = el('section', 'basics-card svt-group', { 'data-wct-group': group.id });
      const title = el('h4');
      const hint = el('p', 'amap-note');
      const row = el('div', 'amap-toggles');
      const buttons = new Map(Object.keys(group.options).map((option) => {
        const b = el('button', 'amap-toggle', { type: 'button', 'data-wct-option': `${group.id}:${option}` });
        b.addEventListener('click', () => toggle(group.id, option));
        row.append(b);
        return [option, b];
      }));
      card.append(title, hint, row);
      findings.append(card);
      cards.push({ title, hint, buttons, group });
    }
  }

  // Candidates by Fig 9c branch, the verdict, the footnote legend and the reasons.
  const candTitle = el('h4');
  aside.append(candTitle);
  const familyHeads = new Map();
  const items = new Map();
  for (const family of FAMILY_IDS) {
    const head = el('h4', 'svt-step', { 'data-wct-family': family });
    const list = el('ul', 'svt-candidates');
    for (const id of FAMILIES[family]) {
      const li = el('li', 'svt-candidate', { 'data-wct-mechanism': id });
      const name = el('strong');
      const note = el('span', 'svt-note');
      const badge = el('span', 'svt-badge');
      li.append(name, note, badge);
      list.append(li);
      items.set(id, { li, name, note, badge });
    }
    familyHeads.set(family, head);
    aside.append(head, list);
  }
  const verdict = el('p', 'svt-verdict', { 'data-wct-verdict': '', role: 'status' });
  const footTitle = el('h4');
  const footList = el('ul', 'basics-lines', { 'data-wct-footnotes': '' });
  const footNote = el('p', 'amap-note');
  const reasonsTitle = el('h4');
  const reasons = el('ul', 'basics-lines svt-reasons', { 'data-wct-reasons': '' });
  const reset = el('button', 'amap-toggle', { type: 'button', 'data-wct-reset': '' });
  reset.addEventListener('click', () => { state.selection = {}; render(); });
  aside.append(verdict, footTitle, footList, footNote, reasonsTitle, reasons, reset);

  const line = (text, attrs = {}) => { const li = el('li', '', attrs); li.textContent = text; return li; };
  const verdictText = (t, result) => {
    if (result.conflict) return { text: t.conflict, state: 'conflict' };
    if (result.certain) return { text: t.certain(t.mechanisms[result.certain].name, result.overridden), state: 'single' };
    if (result.single) return { text: t.single(t.mechanisms[result.single].name), state: 'single' };
    return { text: '', state: 'open' };
  };

  function render() {
    const t = T();
    heading.textContent = t.heading; intro.textContent = t.intro; source.textContent = t.source;
    recordings.render();
    supTitle.textContent = t.supportive.title; supProof.textContent = t.supportive.proof;
    supList.replaceChildren(...t.supportive.items.map((item) => line(item)));
    candTitle.textContent = t.candidates; reasonsTitle.textContent = t.reasons; reset.textContent = t.reset;
    footTitle.textContent = t.footnoteTitle; footNote.textContent = t.footnoteNote;
    footList.replaceChildren(...MARKS.map((mark) => line(`${mark} ${t.footnotes[mark]}`, { 'data-wct-footnote': mark })));
    for (const [step, head] of stepHeads) head.textContent = t.steps[step];
    for (const [family, head] of familyHeads) head.textContent = t.families[family];
    for (const { title, hint, buttons, group } of cards) {
      const text = t.groups[group.id];
      title.textContent = text.title; hint.textContent = text.hint;
      for (const [option, b] of buttons) {
        b.textContent = text.options[option].label;
        b.setAttribute('aria-pressed', String(state.selection[group.id] === option));
      }
    }
    const result = evaluate(state.selection);
    for (const m of result.mechanisms) {
      const item = items.get(m.id);
      item.name.textContent = FOOTNOTES[m.id] ? `${t.mechanisms[m.id].name} ${FOOTNOTES[m.id]}` : t.mechanisms[m.id].name;
      item.note.textContent = t.mechanisms[m.id].note;
      item.badge.textContent = t.status[m.status];
      item.li.setAttribute('data-status', m.status);
    }
    const v = verdictText(t, result);
    verdict.textContent = v.text;
    verdict.hidden = !v.text;
    verdict.setAttribute('data-state', v.state);
    const lines = result.mechanisms.flatMap((m) => [['certain', m.certainBy], ['excluded', m.excludedBy], ['favored', m.favoredBy]]
      .flatMap(([kind, refs]) => refs.map((r) => {
        const option = t.groups[r.group].options[r.option];
        return line(`${t.mechanisms[m.id].name}, ${t.status[kind]}: ${option.label} (${t.because}: ${option.why})`, { 'data-wct-reason': `${m.id}:${kind}` });
      })));
    reasons.replaceChildren(...(lines.length ? lines : [line(t.noReasons)]));
  }

  return {
    element: root,
    render,
    recordings,
    setActive(flag) { state.active = Boolean(flag); root.hidden = !state.active; recordings.setActive(state.active); if (state.active) render(); },
    /** Test hooks. */
    set(patch) { Object.assign(state, patch); render(); return { ...state, selection: { ...state.selection } }; },
    getState: () => ({ ...state, selection: { ...state.selection } })
  };
}
