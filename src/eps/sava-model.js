// SA-VA and post-pacing interval after RV apex entrainment of an SVT.
// Sources (checked on PubMed):
//  - Michaud GF et al. J Am Coll Cardiol 2001;38:1163-7: pace the RV apex 10-40 ms
//    faster than the TCL; SA-VA > 85 ms and PPI-TCL > 115 ms: atypical AVNRT, not
//    orthodromic tachycardia over a SEPTAL pathway.
//  - Gonzalez-Torrecilla E et al. Heart Rhythm 2006;3:674-9: corrected PPI-TCL
//    (minus the AV nodal delay increment) < 110 ms: orthodromic tachycardia.
//  - Gonzalez-Torrecilla E et al. J Cardiovasc Electrophysiol 2011;22:915-21: VA > 100 ms:
//    SA-VA > 110 ms atypical AVNRT; SA-VA < 50 ms septal rather than free wall pathway.
// Case timings are teaching values shaped to these results, not patient data.

export const PACING_WINDOW = Object.freeze([10, 40]);   // ms faster than the TCL (Michaud)
export const CUTOFFS = Object.freeze({ saVa: 85, ppi: 115, cppi: 110, longVa: 100, saVaLong: 110, saVaSeptal: 50 });

/*
 * Each case: tcl, va (surface V onset to the atrial electrogram), saBase (stimulus to
 * entrained A when pacing 10 ms faster), retroDecrement (extra SA per ms faster pacing,
 * decremental retrograde limb), ppiBase (PPI-TCL without AV nodal delay increment),
 * avDecrement (AV nodal delay added per ms faster pacing), response ('VAV' | 'VAAV').
 */
export const SAVA_CASES = Object.freeze({
  avnrtTypical: Object.freeze({ truth: 'avnrt', tcl: 360, va: 5, saBase: 135, retroDecrement: 0.2, ppiBase: 145, avDecrement: 1.0, response: 'VAV' }),
  avnrtAtypical: Object.freeze({ truth: 'avnrt', tcl: 400, va: 135, saBase: 275, retroDecrement: 0.4, ppiBase: 160, avDecrement: 1.0, response: 'VAV' }),
  ortSeptal: Object.freeze({ truth: 'ort', tcl: 340, va: 95, saBase: 130, retroDecrement: 0, ppiBase: 62, avDecrement: 1.2, response: 'VAV' }),
  ortLeftLateral: Object.freeze({ truth: 'ort', tcl: 330, va: 125, saBase: 215, retroDecrement: 0, ppiBase: 98, avDecrement: 1.2, response: 'VAV' }),
  pjrt: Object.freeze({ truth: 'ort', tcl: 440, va: 230, saBase: 275, retroDecrement: 1.4, ppiBase: 85, avDecrement: 0.6, response: 'VAV', decremental: true }),
  at: Object.freeze({ truth: 'at', tcl: 380, va: 160, saBase: 170, retroDecrement: 0.3, ppiBase: 190, avDecrement: 0.8, response: 'VAAV' })
});
export const SAVA_CASE_IDS = Object.freeze(Object.keys(SAVA_CASES));
export const DIAGNOSES = Object.freeze(['avnrt', 'ort', 'at']);

/** How many ms faster than the TCL the pacing train is; also flags the window. */
export function pacingCheck(tcl, pcl) {
  const faster = tcl - pcl;
  return { faster, status: faster < PACING_WINDOW[0] ? 'tooSlow' : faster > PACING_WINDOW[1] ? 'tooFast' : 'ok' };
}

/**
 * Intervals after entrainment of case `id` at pacing cycle length `pcl`.
 * Returns { tcl, pcl, va, sa, saVa, ppi, ppiTcl, deltaAh, cppiTcl, response, applicable, check }.
 * `applicable` is false for a V-A-A-V response (atrial tachycardia): SA-VA and PPI mean nothing there.
 */
export function savaMeasure(id, pcl) {
  const c = SAVA_CASES[id];
  if (!c) throw new Error(`unknown SA-VA case ${id}`);
  const check = pacingCheck(c.tcl, pcl);
  const extra = Math.max(0, check.faster - PACING_WINDOW[0]);
  const sa = Math.round(c.saBase + c.retroDecrement * extra);
  const deltaAh = Math.round(c.avDecrement * extra);
  const ppiTcl = Math.round(c.ppiBase + deltaAh + c.retroDecrement * extra);
  return {
    tcl: c.tcl, pcl, va: c.va, sa, saVa: sa - c.va, ppi: c.tcl + ppiTcl, ppiTcl, deltaAh, cppiTcl: ppiTcl - deltaAh,
    response: c.response, applicable: c.response === 'VAV', check
  };
}

/**
 * Reads the three published criteria on measured values.
 * Each criterion: { id, value, cutoff, says: 'avnrt' | 'ort' | 'septal' | 'freeWall' | 'grey' | null }.
 */
export function savaCriteria(m) {
  if (!m.applicable) return [];
  const rows = [
    { id: 'michaudSaVa', value: m.saVa, cutoff: CUTOFFS.saVa, says: m.saVa > CUTOFFS.saVa ? 'avnrt' : 'ort' },
    { id: 'michaudPpi', value: m.ppiTcl, cutoff: CUTOFFS.ppi, says: m.ppiTcl > CUTOFFS.ppi ? 'avnrt' : 'ort' },
    { id: 'correctedPpi', value: m.cppiTcl, cutoff: CUTOFFS.cppi, says: m.cppiTcl < CUTOFFS.cppi ? 'ort' : 'avnrt' }
  ];
  if (m.va > CUTOFFS.longVa) {
    const says = m.saVa > CUTOFFS.saVaLong ? 'avnrt' : m.saVa < CUTOFFS.saVaSeptal ? 'septal' : 'freeWall';
    rows.push({ id: 'longVa', value: m.saVa, cutoff: `${CUTOFFS.saVaSeptal}/${CUTOFFS.saVaLong}`, says });
  }
  return rows;
}

/**
 * 'avnrt' | 'ort' | 'at' | 'indeterminate' from the criteria. With a VA > 100 ms the
 * 2011 long-VA criterion decides (it was derived for these tachycardias and covers
 * free wall pathways); otherwise the Michaud pair must agree, the corrected PPI breaks a tie.
 */
export function savaVerdict(m) {
  if (!m.applicable) return 'at';
  const [sa, ppi, cppi, longVa] = savaCriteria(m);
  if (longVa) return longVa.says === 'avnrt' ? 'avnrt' : 'ort';
  if (sa.says === ppi.says) return sa.says;
  // Discordant pair: the corrected PPI breaks the tie.
  return cppi.says === sa.says ? sa.says : 'indeterminate';
}

/** Pitfalls to show for this case and measurement. */
export function savaPitfalls(id, m) {
  const c = SAVA_CASES[id];
  const out = [];
  if (m.check.status !== 'ok') out.push(m.check.status);
  if (!m.applicable) { out.push('vaav'); return out; }
  const crit = savaCriteria(m);
  const wrong = crit.filter((r) => (r.says === 'avnrt' || r.says === 'ort') && r.says !== c.truth).map((r) => r.id);
  if (wrong.includes('michaudPpi') && !wrong.includes('correctedPpi')) out.push('avDelay');
  if (id === 'ortLeftLateral') out.push('freeWall');
  if (c.decremental) out.push('decremental');
  if (id === 'avnrtTypical') out.push('typicalVa');
  return out;
}

/**
 * Event list for ep-mini-egm.js: three tachycardia beats, four paced beats, then the
 * return cycle and two tachycardia beats. Channels: surface, HRA, His, RVA.
 * Returns { events, span, marks: { lastS, lastA, vaBeat, ret } } (times in ms).
 */
export function savaTimeline(id, pcl) {
  const c = SAVA_CASES[id];
  const m = savaMeasure(id, pcl);
  const ev = [];
  const beat = (v, tone = '') => {
    ev.push({ ch: 'surf', t: v, kind: 'qrs', width: 80, tone }, { ch: 'his', t: v - 45, kind: 'H' }, { ch: 'his', t: v + 4, kind: 'V', amp: 0.8, tone }, { ch: 'rva', t: v + 12, kind: 'V', tone });
  };
  const atrium = (t, tone = '') => { ev.push({ ch: 'hra', t, kind: 'A', tone }, { ch: 'his', t: t + 6, kind: 'A', amp: 0.5, tone }); };
  // Tachycardia.
  const vs = [0, c.tcl, 2 * c.tcl];
  vs.forEach((v) => { beat(v); atrium(v + c.va); });
  // Pacing train: from the RV apex, stimulus to local V ~ 12 ms, surface V wide.
  const s0 = 2 * c.tcl + Math.round(pcl * 0.7);
  const stims = [0, 1, 2, 3].map((k) => s0 + k * pcl);
  stims.forEach((s, k) => {
    ev.push({ ch: 'rva', t: s, kind: 'S' }, { ch: 'surf', t: s + 5, kind: 'qrs', width: 140, tone: 'paced' }, { ch: 'rva', t: s + 12, kind: 'V', tone: 'paced' }, { ch: 'his', t: s + 30, kind: 'V', amp: 0.6, tone: 'paced' });
    atrium(s + m.sa, k === 3 ? 'early' : 'paced');
  });
  const lastS = stims[3];
  const lastA = lastS + m.sa;
  const ret = lastS + m.ppi;
  if (c.response === 'VAAV') {
    // Atrial tachycardia: the focus fires again before any ventricle.
    const nextA = lastA + c.tcl;
    atrium(nextA);
    beat(nextA + c.tcl - c.va);
    atrium(nextA + c.tcl);
    beat(nextA + 2 * c.tcl - c.va);
  } else {
    beat(ret - 12);
    atrium(ret - 12 + c.va);
    beat(ret - 12 + c.tcl);
    atrium(ret - 12 + c.tcl + c.va);
  }
  return { events: ev, span: [-40, ret + c.tcl + 120], marks: { lastS, lastA, vaBeat: 2 * c.tcl, ret }, measure: m };
}
