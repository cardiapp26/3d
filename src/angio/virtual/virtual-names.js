// Names, AHA segment numbers and territories of the generated coronary vessels. Plain data.
//
// Segment numbers follow the project's reference tree (angio-data.js, AHA 1975 numbering with
// the project's decimal sub-numbers for unnumbered branches: S1 9.1, Conus 1.1 and so on).
// Additions for generated trees are marked as designed sub-numbers:
//   D3 10.1, S3-S5 9.3-9.5, OM3 14.1, RV branches 2.2-2.3, SNA from the LCx 11.1;
//   PDA from the LCx 15 (AHA), posterolateral branch from the LCx 14.2 (AHA groups it with 14,
//   which the project already gives to OM2), AV node artery from the LCx 13.1.

const n = (tr, en, aha, territory) => Object.freeze({ tr, en, aha, territory });

/** Fixed entries by vessel id (origin-dependent ones are in ORIGIN_NAMES). */
export const VESSEL_NAMES = Object.freeze({
  LMCA: n('Sol ana koroner arter (LMCA)', 'Left main coronary artery (LMCA)', 5, 'lad'),
  pLAD: n('Proksimal LAD', 'Proximal LAD', 6, 'lad'),
  mLAD: n('Orta LAD', 'Mid LAD', 7, 'lad'),
  dLAD: n('Distal LAD', 'Distal LAD', 8, 'lad'),
  D1: n('Birinci diagonal (D1)', 'First diagonal (D1)', 9, 'lad'),
  D2: n('İkinci diagonal (D2)', 'Second diagonal (D2)', 10, 'lad'),
  D3: n('Üçüncü diagonal (D3)', 'Third diagonal (D3)', 10.1, 'lad'),
  S1: n('Birinci septal perforatör (S1)', 'First septal perforator (S1)', 9.1, 'lad'),
  S2: n('İkinci septal perforatör (S2)', 'Second septal perforator (S2)', 9.2, 'lad'),
  S3: n('Üçüncü septal perforatör (S3)', 'Third septal perforator (S3)', 9.3, 'lad'),
  S4: n('Dördüncü septal perforatör (S4)', 'Fourth septal perforator (S4)', 9.4, 'lad'),
  S5: n('Beşinci septal perforatör (S5)', 'Fifth septal perforator (S5)', 9.5, 'lad'),
  RI: n('Ramus intermedius (RI)', 'Ramus intermedius (RI)', 17, 'lad'),
  pLCx: n('Proksimal sirkumfleks (pLCx)', 'Proximal circumflex (pLCx)', 11, 'lcx'),
  dLCx: n('Distal sirkumfleks (dLCx)', 'Distal circumflex (dLCx)', 13, 'lcx'),
  OM1: n('Birinci obtüz marjinal (OM1)', 'First obtuse marginal (OM1)', 12, 'lcx'),
  OM2: n('İkinci obtüz marjinal (OM2)', 'Second obtuse marginal (OM2)', 14, 'lcx'),
  OM3: n('Üçüncü obtüz marjinal (OM3)', 'Third obtuse marginal (OM3)', 14.1, 'lcx'),
  pRCA: n('Proksimal RCA', 'Proximal RCA', 1, 'rca'),
  mRCA: n('Orta RCA', 'Mid RCA', 2, 'rca'),
  dRCA: n('Distal RCA', 'Distal RCA', 3, 'rca'),
  Conus: n('Konus dalı', 'Conus branch', 1.1, 'rca'),
  AM: n('Akut marjinal dal (AM)', 'Acute marginal branch (AM)', 2.1, 'rca'),
  RV1: n('Sağ ventrikül dalı (RV1)', 'Right ventricular branch (RV1)', 2.2, 'rca'),
  RV2: n('Sağ ventrikül dalı (RV2)', 'Right ventricular branch (RV2)', 2.3, 'rca')
});

/** Dominance-dependent vessels: names and numbers by the artery they arise from. */
export const ORIGIN_NAMES = Object.freeze({
  PDA: Object.freeze({
    rca: n('Posterior desendan arter (PDA, RCA kaynaklı)', 'Posterior descending artery (PDA, from the RCA)', 4, 'rca'),
    lcx: n('Posterior desendan arter (PDA, LCx kaynaklı)', 'Posterior descending artery (PDA, from the LCx)', 15, 'lcx')
  }),
  PLB: Object.freeze({
    rca: n('Posterolateral dal (PLB, RCA kaynaklı)', 'Posterolateral branch (PLB, from the RCA)', 16, 'rca'),
    lcx: n('Posterolateral dal (PLB, LCx kaynaklı)', 'Posterolateral branch (PLB, from the LCx)', 14.2, 'lcx')
  }),
  AVNA: Object.freeze({
    rca: n('AV düğüm arteri (AVNA, RCA kaynaklı)', 'AV node artery (AVNA, from the RCA)', 3.1, 'rca'),
    lcx: n('AV düğüm arteri (AVNA, LCx kaynaklı)', 'AV node artery (AVNA, from the LCx)', 13.1, 'lcx')
  }),
  SNA: Object.freeze({
    rca: n('Sinüs düğümü arteri (SNA, RCA kaynaklı)', 'Sinus node artery (SNA, from the RCA)', 1.2, 'rca'),
    lcx: n('Sinüs düğümü arteri (SNA, LCx kaynaklı)', 'Sinus node artery (SNA, from the LCx)', 11.1, 'lcx')
  })
});

/** Territory colours of the 3D tubes and the segment list (LM + LAD, LCx, RCA). */
export const TERRITORY_COLORS = Object.freeze({ lad: '#ef4444', lcx: '#38bdf8', rca: '#34d399' });

/**
 * Name entry of a vessel id; `origin` ('rca' | 'lcx') picks the entry of dominance-dependent ones.
 * @param {string} id
 * @param {'rca'|'lcx'} [origin]
 * @returns {{tr:string, en:string, aha:number, territory:string}}
 */
export function vesselName(id, origin = 'rca') {
  if (ORIGIN_NAMES[id]) return ORIGIN_NAMES[id][origin];
  return VESSEL_NAMES[id];
}
