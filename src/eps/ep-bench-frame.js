import { domKit } from './ep-mini-egm.js';

/*
 * Common frame of one workbench: title, intro, "how it works", option rows,
 * a range slider, a figure, a readout list, the reading, the pitfalls and
 * the sources. A tool fills the slots on each render. `attr` prefixes the
 * data attributes (data-<attr>, data-<attr>-range, data-<attr>-reading, ...).
 */
export function createBenchFrame(doc, attr) {
  const kit = domKit(doc);
  const { el, svg, button, list, links } = kit;
  const root = el('section', 'ep-bench', { [`data-${attr}`]: '' });
  const title = el('h4'), intro = el('p', 'amap-note');
  const how = el('details', 'ep-bench-how'), howSummary = el('summary'), howList = el('ul');
  how.append(howSummary, howList);
  const controls = el('div', 'ep-bench-controls');
  const zone = el('p', 'ep-bench-window', { [`data-${attr}-zone`]: '' });
  zone.hidden = true;
  const figure = svg('mini-egm', { [`data-${attr}-figure`]: '' });
  const caption = el('p', 'amap-note');
  const layout = el('div', 'ep-bench-layout');
  const readout = el('dl', 'amap-readout', { [`data-${attr}-readout`]: '' });
  const side = el('div', 'ep-bench-side');
  const reading = el('p', 'svt-verdict', { role: 'status', [`data-${attr}-reading`]: '' });
  const extra = el('div');
  side.append(reading, extra);
  layout.append(readout, side);
  const pitTitle = el('h5'), pitList = el('ul', 'ep-bench-pitfalls', { [`data-${attr}-pitfalls`]: '' });
  const source = el('p', 'amap-source');
  root.append(title, intro, how, controls, zone, figure, caption, layout, pitTitle, pitList, source);

  /** A row of toggle buttons; returns update(labels, current). */
  function choices(name, ids, onPick) {
    const row = el('div', 'amap-toggles');
    const map = new Map(ids.map((id) => {
      const b = button('amap-toggle', { [`data-${attr}-${name}`]: id }, () => onPick(id));
      row.append(b); return [id, b];
    }));
    controls.append(row);
    const update = (labels, current) => {
      for (const [id, b] of map) { b.textContent = labels[id]; b.setAttribute('aria-pressed', String(id === current)); }
    };
    update.row = row;
    return update;
  }
  /** A labelled range slider; returns update(label, value, out, {min,max,step}). */
  function range(name, onInput) {
    const wrap = el('label', 'amap-field ep-bench-slider');
    const name0 = el('span'), out = el('output', '', { [`data-${attr}-${name}-out`]: '' });
    const input = el('input', '', { type: 'range', [`data-${attr}-${name}`]: '' });
    input.addEventListener('input', () => onInput(Number(input.value)));
    wrap.append(name0, input, out);
    controls.append(wrap);
    return (label, value, text, { min, max, step }) => {
      input.setAttribute('min', String(min)); input.setAttribute('max', String(max)); input.setAttribute('step', String(step));
      input.value = String(value); name0.textContent = label; out.textContent = text;
    };
  }
  function header(t, howLines) {
    title.textContent = t.title; intro.textContent = t.intro; howSummary.textContent = t.howTitle || (t.lang === 'en' ? 'How does it work?' : 'Nasıl çalışır?');
    list(howList, howLines || t.how);
  }
  function rows(pairs) {
    readout.replaceChildren(...pairs.flatMap(([a, b]) => { const dt = el('dt'); dt.textContent = a; const dd = el('dd'); dd.textContent = b; return [dt, dd]; }));
  }
  function say(text, key, open) {
    reading.textContent = text;
    reading.setAttribute('data-reading', key);
    reading.setAttribute('data-state', open ? 'open' : 'single');
  }
  function pitfalls(heading, lines, keys) {
    pitTitle.textContent = heading;
    pitList.replaceChildren(...lines.map((line, i) => { const li = el('li', '', { [`data-${attr}-pitfall`]: keys ? keys[i] : String(i) }); li.textContent = line; return li; }));
  }
  function setZone(text, status) {
    zone.hidden = !text; zone.textContent = text || ''; if (status) zone.setAttribute('data-status', status);
  }
  return { kit, root, figure, caption, extra, source, choices, range, header, rows, say, pitfalls, setZone, links: (label, items) => links(source, label, items) };
}
