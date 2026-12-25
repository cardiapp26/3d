import { BW_OPTIONS, BW_EXAMPLES, braunwald, wallInput, previewLeads, PRECORDIAL, LIMB, nextQuizSite, judgeQuiz } from './wpw-braunwald-model.js';
import { BW_TEXT, BW_LINKS } from './wpw-braunwald-text.js';
import { WPW_EXAMPLES } from './wpw-loc-visual.js';

/*
 * Simple three-step localization (Braunwald) as a visual workbook:
 * step cards with drawn delta waves, a live schematic 12-lead ECG, a
 * valve-plane map that narrows to side, wall and level, the caveats found
 * when the algorithm was checked against its sources, and a quiz.
 * Logic lives in wpw-braunwald-model.js; text in wpw-braunwald-text.js.
 */

const NS = 'http://www.w3.org/2000/svg';
// Site coordinates on the valve-plane map (same layout as wpw-loc-visual.js).
const DOTS = Object.freeze({
  leftLateral: [336, 134], leftPosterior: [308, 208], posteroseptalEpi: [224, 246],
  posteroseptalTricuspid: [188, 206], posteroseptalMitral: [240, 196], midseptal: [202, 131], anteroseptal: [202, 80],
  rightAnterior: [118, 52], rightLateral: [60, 131], rightPosterior: [98, 205]
});
const ZONE_X = Object.freeze({ right: [18, 212], left: [212, 362], 'right:septal': [166, 212], 'right:free': [18, 166], 'left:septal': [212, 260], 'left:free': [260, 362] });
const ZONE_Y = Object.freeze({ all: [32, 264], anterior: [32, 104], mid: [104, 170], posterior: [170, 264] });
// Leads that answer each input: highlighted on the ECG while the input is asked.
const FOCUS = Object.freeze({ v1: ['v1'], transition: PRECORDIAL, lateral: ['i', 'avl'], inferior: ['ii', 'iii', 'avf'] });
const LEAD_NAMES = Object.freeze({ v1: 'V1', v2: 'V2', v3: 'V3', v4: 'V4', v5: 'V5', v6: 'V6', i: 'I', avl: 'aVL', ii: 'II', iii: 'III', avf: 'aVF' });

/** One schematic complex: P, delta (separate path), QRS and T, baseline at y, height h. */
export function complexPaths(shape, x, y, w, h) {
  const u = w / 100;
  const X = (k) => (x + k * u).toFixed(1);
  const Y = (k) => (y + k * h).toFixed(1);
  const deltaRise = { pos: -0.22, steep: -0.42, neg: 0.22, deepNeg: 0.42, iso: 0 }[shape.delta] ?? 0;
  const p = `M${X(0)} ${Y(0)} L${X(8)} ${Y(0)} Q${X(16)} ${Y(-0.14)} ${X(24)} ${Y(0)} L${X(30)} ${Y(0)}`;
  const delta = `M${X(30)} ${Y(0)} L${X(42)} ${Y(deltaRise)}`;
  const main = shape.main === 'R' ? `L${X(50)} ${Y(-1)} L${X(58)} ${Y(0.12)} L${X(62)} ${Y(0)}`
    : shape.main === 'S' ? `L${X(52)} ${Y(Math.max(0.75, deltaRise + 0.3))} L${X(62)} ${Y(0)}`
      : `L${X(48)} ${Y(-0.55)} L${X(55)} ${Y(0.5)} L${X(62)} ${Y(0)}`;
  // Pre-excited T is discordant with the main QRS deflection.
  const tSign = shape.main === 'R' ? 0.18 : shape.main === 'S' ? -0.2 : -0.1;
  const qrs = `M${X(42)} ${Y(deltaRise)} ${main} L${X(68)} ${Y(0)} Q${X(80)} ${Y(tSign)} ${X(92)} ${Y(0)} L${X(100)} ${Y(0)}`;
  return { p, delta, qrs };
}

export function createBraunwaldGuide(doc, { getLang = () => 'tr', siteName = (id) => id, onLoadSite = () => {} } = {}) {
  const el = (tag, cls, attrs = {}) => {
    const n = doc.createElement(tag);
    if (cls) n.className = cls;
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    return n;
  };
  const sv = (tag, attrs = {}, text) => {
    const n = doc.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const T = () => BW_TEXT[getLang() === 'en' ? 'en' : 'tr'];
  const state = { sel: {}, quiz: null, score: { right: 0, total: 0 } };
  const button = (cls, attrs, onClick) => { const b = el('button', cls, { type: 'button', ...attrs }); b.addEventListener('click', onClick); return b; };

  const root = el('section', 'basics-card wpw-bw', { 'data-wpw-bw': '' });
  const title = el('h4'), intro = el('p', 'amap-note');
  const stepper = el('ol', 'wpw-bw-stepper', { 'data-wpw-bw-stepper': '' });
  const layout = el('div', 'wpw-bw-layout');
  const steps = el('div', 'wpw-bw-steps');
  const side = el('aside', 'wpw-bw-side');
  const mapTitle = el('h5');
  const map = sv('svg', { viewBox: '0 0 456 286', class: 'wpw-bw-map', role: 'group', 'data-wpw-bw-map': '' });
  const verdict = el('p', 'svt-verdict', { role: 'status', 'data-wpw-bw-result': '' });
  const alt = el('p', 'amap-note', { 'data-wpw-bw-alt': '' });
  const load = button('amap-toggle', { 'data-wpw-bw-load': '' }, () => { const r = current(); if (r.site) onLoadSite(r.site); });
  const reset = button('amap-toggle', { 'data-wpw-bw-reset': '' }, () => { state.sel = {}; state.quiz = null; render(); });
  const actions = el('div', 'amap-toggles'); actions.append(load, reset);
  side.append(mapTitle, map, verdict, alt, actions);
  layout.append(steps, side);
  const previewTitle = el('h5'), previewHint = el('p', 'amap-note');
  const preview = sv('svg', { viewBox: '0 0 720 236', class: 'wpw-bw-ecg', role: 'img', 'data-wpw-bw-ecg': '' });
  const flags = el('ul', 'wpw-bw-flags', { 'data-wpw-bw-flags': '' });
  // Quiz.
  const quizBox = el('section', 'wpw-bw-quiz', { 'data-wpw-bw-quiz': '' });
  const quizTitle = el('h5'), quizIntro = el('p', 'amap-note'), quizStatus = el('p', 'svt-verdict', { role: 'status', 'data-wpw-bw-quiz-status': '' });
  const quizStart = button('amap-toggle', { 'data-wpw-bw-quiz-start': '' }, () => {
    state.quiz = { site: nextQuizSite(state.quiz?.site), answer: null, verdict: null };
    state.sel = {}; render();
  });
  const quizReveal = button('amap-toggle', { 'data-wpw-bw-quiz-reveal': '' }, () => answer(state.quiz?.site));
  const quizScore = el('span', 'wpw-bw-score', { 'data-wpw-bw-score': '' });
  const quizRow = el('div', 'amap-toggles'); quizRow.append(quizStart, quizReveal, quizScore);
  quizBox.append(quizTitle, quizIntro, quizRow, quizStatus);
  // Verification.
  const verify = el('details', 'wpw-bw-verify', { 'data-wpw-bw-verify': '' });
  const verifySummary = el('summary'), okList = el('ul', 'wpw-bw-ok'), cautionList = el('ul', 'wpw-bw-caution'), verifyNote = el('p', 'amap-note');
  verify.append(verifySummary, okList, cautionList, verifyNote);
  const source = el('p', 'amap-source', { 'data-wpw-bw-source': '' });
  root.append(title, intro, stepper, layout, previewTitle, preview, previewHint, flags, quizBox, verify, source);

  // Step cards: one per input; the wall input depends on V1.
  const cards = new Map();
  for (const input of ['v1', 'transition', 'lateral', 'inferior']) {
    const card = el('div', 'wpw-bw-step', { 'data-wpw-bw-step': input });
    const head = el('div', 'wpw-bw-step-head');
    const badge = el('span', 'wpw-bw-badge'), name = el('strong'), question = el('p', 'amap-note'), note = el('p', 'wpw-bw-note');
    head.append(badge, name);
    const row = el('div', 'wpw-bw-options');
    const options = new Map(BW_OPTIONS[input].map((option) => {
      const b = button('amap-toggle', { 'data-wpw-bw-option': `${input}:${option}` }, () => choose(input, option));
      const wave = sv('svg', { viewBox: input === 'transition' ? '0 0 150 60' : '0 0 100 60', class: 'wpw-bw-wave', 'aria-hidden': 'true' });
      const caption = el('span');
      b.append(wave, caption); row.append(b);
      return [option, { b, wave, caption }];
    }));
    card.append(head, question, row, note);
    steps.append(card);
    cards.set(input, { card, badge, name, question, note, options });
  }

  function choose(input, option) {
    if (state.quiz && !state.quiz.verdict) return;   // the quiz ECG is hidden until answered
    const sel = { ...state.sel };
    if (sel[input] === option) delete sel[input]; else sel[input] = option;
    if (input === 'v1') { delete sel.transition; delete sel.lateral; }
    state.sel = sel; state.quiz = null; render();
  }
  function answer(site) {
    const q = state.quiz;
    if (!q || q.verdict || !site) return;
    const verdictKey = judgeQuiz(q.site, site);
    state.quiz = { ...q, answer: site, verdict: verdictKey };
    state.score = { right: state.score.right + (verdictKey === 'wrong' ? 0 : 1), total: state.score.total + 1 };
    state.sel = { ...BW_EXAMPLES[q.site] };   // show the reasoning
    render();
  }
  function pickSite(site) {
    if (state.quiz && !state.quiz.verdict) { answer(site); return; }
    if (BW_EXAMPLES[site]) { state.sel = { ...BW_EXAMPLES[site] }; state.quiz = null; render(); }
  }
  const current = () => braunwald(state.sel);
  // While a quiz case waits for an answer, the ECG shows the case but nothing is decided yet.
  const hiddenQuiz = () => Boolean(state.quiz && !state.quiz.verdict);

  function drawOptionWave(svg, input, option) {
    svg.replaceChildren(sv('line', { x1: 0, y1: 36, x2: input === 'transition' ? 150 : 100, y2: 36, class: 'wpwv-baseline' }));
    const shapes = input === 'transition'
      ? PRECORDIAL.map((id, k) => [previewLeads({ v1: 'negIso', transition: option })[id], k * 25, 25])
      : [[input === 'v1' ? previewLeads({ v1: option }).v1
        : input === 'lateral' ? previewLeads({ v1: 'pos', lateral: option }).avl
          : previewLeads({ inferior: option }).ii, 4, 92]];
    for (const [shape, x, w] of shapes) {
      const d = complexPaths(shape, x, 36, w, input === 'transition' ? 22 : 26);
      svg.append(sv('path', { d: d.p, class: 'wpwv-wave' }), sv('path', { d: d.qrs, class: 'wpwv-wave' }), sv('path', { d: d.delta, class: 'wpwv-delta' }));
    }
  }

  function drawPreview(t, sel, focus) {
    const leads = previewLeads(sel);
    preview.replaceChildren(sv('title', {}, t.preview));
    preview.setAttribute('aria-label', t.preview);
    for (let gx = 0; gx <= 720; gx += 24) preview.append(sv('line', { x1: gx, y1: 0, x2: gx, y2: 236, class: 'wpw-bw-grid' }));
    for (let gy = 0; gy <= 236; gy += 24) preview.append(sv('line', { x1: 0, y1: gy, x2: 720, y2: gy, class: 'wpw-bw-grid' }));
    const rows = [[PRECORDIAL, 6, 70], [LIMB, 5, 186]];
    const transitionLead = sel.v1 === 'pos' ? 'v1' : { v2: 'v2', v3: 'v3', v4plus: 'v4' }[sel.transition];
    for (const [ids, n, y] of rows) {
      const w = 720 / n;
      ids.forEach((id, k) => {
        const shape = leads[id];
        const g = sv('g', { 'data-wpw-bw-lead': id, 'data-known': String(Boolean(shape)), 'data-focus': String(focus.includes(id)), class: 'wpw-bw-cell' });
        g.append(sv('rect', { x: k * w + 3, y: y - 56, width: w - 6, height: 104, rx: 6, class: 'wpw-bw-cell-bg' }),
          sv('text', { x: k * w + 12, y: y - 38, class: 'wpw-bw-lead-name' }, LEAD_NAMES[id]));
        if (shape) {
          const d = complexPaths(shape, k * w + 14, y, w - 28, 34);
          g.append(sv('path', { d: d.p, class: 'wpwv-wave' }), sv('path', { d: d.qrs, class: 'wpwv-wave' }), sv('path', { d: d.delta, class: 'wpwv-delta' }));
        } else {
          g.append(sv('line', { x1: k * w + 14, y1: y, x2: (k + 1) * w - 14, y2: y, class: 'wpw-bw-unknown' }), sv('text', { x: k * w + w / 2, y: y - 6, class: 'wpw-bw-q' }, '?'));
        }
        if (id === transitionLead) g.append(sv('path', { d: `M${k * w + w / 2 - 7} ${y + 44} l7 -9 l7 9 z`, class: 'wpw-bw-transition', 'data-wpw-bw-transition': id }));
        preview.append(g);
      });
    }
  }

  function drawMap(t, r) {
    const z = t.mapZones;
    map.replaceChildren(sv('title', {}, t.mapTitle));
    map.setAttribute('aria-label', t.mapTitle);
    map.append(sv('rect', { x: 166, y: 32, width: 94, height: 232, class: 'wpw-bw-septum' }),
      sv('ellipse', { cx: 124, cy: 134, rx: 65, ry: 81, class: 'wpwv-ring' }),
      sv('ellipse', { cx: 277, cy: 134, rx: 61, ry: 76, class: 'wpwv-ring' }),
      sv('path', { d: 'M224.2 96 A61 76 0 0 1 329.8 96', class: 'wpwv-fibrous' }),
      sv('path', { d: 'M185 222 Q239 250 305 206 Q333 178 337 151', class: 'wpwv-cs' }),
      sv('text', { x: 100, y: 22, class: 'wpw-bw-zone' }, z.right), sv('text', { x: 300, y: 22, class: 'wpw-bw-zone' }, z.left),
      sv('text', { x: 213, y: 22, class: 'wpw-bw-zone' }, z.septal),
      sv('text', { x: 452, y: 72, class: 'wpw-bw-level' }, z.anterior), sv('text', { x: 452, y: 141, class: 'wpw-bw-level' }, z.mid),
      sv('text', { x: 452, y: 222, class: 'wpw-bw-level' }, z.posterior),
      sv('text', { x: 124, y: 138, class: 'wpwv-ring-label' }, 'TV'), sv('text', { x: 277, y: 138, class: 'wpwv-ring-label' }, 'MV'),
      sv('circle', { cx: 183, cy: 66, r: 5, class: 'wpwv-his' }), sv('text', { x: 166, y: 56, class: 'wpwv-caption' }, 'His'),
      sv('text', { x: 268, y: 280, class: 'wpwv-caption' }, 'CS'));
    // Focus window: side, then wall, then level.
    if (r.side && !hiddenQuiz()) {
      const [x1, x2] = ZONE_X[r.wall ? `${r.side}:${r.wall}` : r.side];
      // The left lateral site covers the anterolateral wall too: its window spans anterior and mid.
      const [y1, y2] = r.side === 'left' && r.wall === 'free' && r.level === 'anterior' ? [ZONE_Y.anterior[0], ZONE_Y.mid[1]] : ZONE_Y[r.level || 'all'];
      map.append(sv('rect', { x: x1, y: y1, width: x2 - x1, height: y2 - y1, rx: 10, class: 'wpw-bw-focus', 'data-wpw-bw-focus': [r.side, r.wall, r.level].filter(Boolean).join(':') }));
    }
    const order = Object.keys(WPW_EXAMPLES);
    const q = state.quiz;
    for (const [id, [x, y]] of Object.entries(DOTS)) {
      const status = hiddenQuiz() ? 'idle'
        : q?.verdict && id === q.site ? 'answer'
          : q?.verdict && id === q.answer ? 'picked'
            : r.site === id ? 'best' : r.sites.includes(id) ? 'candidate' : 'idle';
      const g = sv('g', { role: 'button', tabindex: '0', class: 'wpw-bw-dot', 'data-wpw-bw-site': id, 'data-status': status, 'aria-label': siteName(id) });
      g.append(sv('title', {}, siteName(id)), sv('circle', { cx: x, cy: y, r: 14 }), sv('text', { x, y: y + 4 }, String(order.indexOf(id) + 1)));
      g.addEventListener('click', () => pickSite(id));
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault?.(); pickSite(id); } });
      map.append(g);
    }
  }

  function render() {
    const t = T();
    const quizOpen = hiddenQuiz();
    const r = quizOpen ? braunwald({}) : current();
    const sel = quizOpen ? BW_EXAMPLES[state.quiz.site] : state.sel;
    title.textContent = t.title; intro.textContent = t.intro;
    mapTitle.textContent = t.mapTitle; previewTitle.textContent = t.preview; previewHint.textContent = t.previewHint;
    load.textContent = t.loadArruda; reset.textContent = t.reset;
    root.setAttribute('data-quiz', String(quizOpen));

    // Stepper and step cards: the wall step is "transition" on the right, "lateral" on the left.
    const wall = wallInput(state.sel.v1) || 'transition';
    const order = ['v1', wall, 'inferior'];
    stepper.replaceChildren(...order.map((input, i) => {
      const li = el('li', '', { 'data-wpw-bw-stage': input });
      const done = r.path.find((p) => p.input === input);
      li.setAttribute('data-state', done ? 'done' : r.next === input ? 'next' : 'locked');
      li.textContent = `${i + 1} · ${t.steps[input].name}${done ? `: ${t.means[done.means]}` : ''}`;
      return li;
    }));
    for (const [input, parts] of cards) {
      const s = t.steps[input];
      const index = order.indexOf(input);
      parts.card.hidden = index < 0;
      parts.card.setAttribute('data-state', r.path.some((p) => p.input === input) ? 'done' : r.next === input ? 'next' : 'locked');
      parts.badge.textContent = `${t.stepLabel} ${index + 1}`;
      parts.name.textContent = s.name; parts.question.textContent = s.question;
      parts.note.textContent = input === 'lateral' ? t.lateralNote : '';
      parts.note.hidden = input !== 'lateral';
      for (const [option, { b, wave, caption }] of parts.options) {
        caption.textContent = s.options[option];
        b.setAttribute('aria-pressed', String(state.sel[input] === option));
        b.setAttribute('aria-label', `${s.name}: ${s.options[option]}`);
        b.disabled = quizOpen;
        drawOptionWave(wave, input, option);
      }
    }

    // Result.
    verdict.setAttribute('data-site', r.site || '');
    verdict.setAttribute('data-state', r.site ? 'single' : r.sites.length || !r.level ? 'open' : 'conflict');
    verdict.textContent = quizOpen ? t.quiz.ask
      : r.site ? `${t.result}: ${siteName(r.site)}`
        : r.level ? `${t.result}: ${t.none}`
          : `${t.next} ${t.steps[r.next].name}`;
    alt.hidden = quizOpen || r.sites.length < 2;
    alt.textContent = r.sites.length > 1 ? `${t.alternatives}: ${r.sites.slice(1).map(siteName).join(', ')}` : '';
    load.hidden = quizOpen || !r.site;

    drawPreview(t, sel, quizOpen ? [] : FOCUS[r.next] || []);
    drawMap(t, r);
    flags.hidden = quizOpen || !r.flags.length;
    flags.replaceChildren(...(quizOpen ? [] : r.flags).map((key) => { const li = el('li', '', { 'data-wpw-bw-flag': key }); li.textContent = t.flags[key]; return li; }));

    // Quiz.
    const qt = t.quiz, q = state.quiz;
    quizTitle.textContent = qt.title; quizIntro.textContent = qt.intro;
    quizStart.textContent = qt.start; quizReveal.textContent = qt.reveal; quizReveal.hidden = !quizOpen;
    quizScore.textContent = `${qt.score}: ${state.score.right} / ${state.score.total}`;
    quizStatus.hidden = !q;
    quizStatus.setAttribute('data-verdict', q?.verdict || 'open');
    quizStatus.textContent = !q ? '' : !q.verdict ? qt.ask
      : q.verdict === 'exact' ? `${qt.exact} ${siteName(q.site)}`
        : `${qt[q.verdict]} ${siteName(q.site)}`;

    // Verification and sources.
    const v = t.verify;
    verifySummary.textContent = v.title;
    okList.replaceChildren(...v.ok.map((line) => { const li = el('li'); li.textContent = line; return li; }));
    cautionList.replaceChildren(...v.caveats.map((line) => { const li = el('li'); li.textContent = line; return li; }));
    verifyNote.textContent = v.sourceNote;
    const label = el('span'); label.textContent = t.source;
    source.replaceChildren(label, ...BW_LINKS.flatMap(([text, href]) => {
      const sep = el('span'); sep.textContent = ' · ';
      const a = el('a', '', { href, target: '_blank', rel: 'noopener noreferrer' }); a.textContent = text;
      return [sep, a];
    }));
  }

  render();
  return {
    element: root,
    render,
    /** Test hooks. */
    getState: () => ({ sel: { ...state.sel }, quiz: state.quiz && { ...state.quiz }, score: { ...state.score } }),
    startQuiz(site) { state.quiz = { site, answer: null, verdict: null }; state.sel = {}; render(); },
    answer
  };
}
