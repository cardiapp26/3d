/*
 * Standardized AV nodal anatomy and circuit schematic for all node-related rhythms.
 * Shows the fibrous Atrium/Ventricle boundary pierced by the His bundle (H),
 * the AV nodal complex (CN compact node, RIE right inferior extension, LIE left
 * inferior extension), the fast (FP, blue) and slow (SP, red) pathways, and
 * rhythm-specific overlays (cNVP from TVA, pacing pulse, collision bars, and
 * SP / cNVP ablation targets). Pure DOM/SVG, minimal-DOM safe, TR/EN.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';
export const NODAL_VIEW = Object.freeze({ w: 360, h: 256 });

export const NODAL_PRESETS = Object.freeze([
  'sinus-dual',
  'ah-jump',
  'ah-jump-echo',
  'avnrt-sf',
  'avnrt-fs',
  'avnrt-ss',
  'avnrt-hispvc',
  'avnrt-bystander-cnvp',
  'nv-ort',
  'jet',
  'junctional-va-block',
  'avj-ablation'
]);

export const NODAL_TEXT = Object.freeze({
  tr: Object.freeze({
    heading: 'AV düğüm anatomisi ve devre şeması',
    atrium: 'Atriyum',
    ventricle: 'Ventrikül',
    spAbl: 'SP Ablasyonu',
    cnvpAbl: 'cNVP Ablasyonu',
    cnAbl: 'AVN Ablasyonu',
    compareLabel: 'Ayırıcı mekanizma karşılaştırması:',
    presets: Object.freeze({
      'sinus-dual': {
        title: 'Sinüs ritmi · Çift AV düğüm fizyolojisi',
        caption: 'Normal sinüs iletimi hızlı yoldan (FP) kompakt düğüme (CN) ve His\'e (H) iner; RIE üzerindeki yavaş yol (SP) ablasyon hedefleri için referanstır.'
      },
      'ah-jump': {
        title: 'AH sıçraması (FP bloğu → SP iletimi)',
        caption: 'Erken atriyal uyarı hızlı yolda (FP) bloke olur (||), RIE üzerinden yavaş yola (SP) geçerek uzun AH ile His\'e (H) ulaşır.'
      },
      'ah-jump-echo': {
        title: 'AH sıçraması + atriyal eko (FP retrograd dönüş)',
        caption: 'Yavaş yoldan (SP) inen uyarı His\'e giderken toparlanmış hızlı yoldan (FP) geri dönerek tek bir konsentrik atriyal eko (A) üretir.'
      },
      'avnrt-sf': {
        title: 'Tipik AVNRT (Yavaş–Hızlı · Slow–Fast)',
        caption: 'Antegrad iletim LIE/RIE üzerinden yavaş yoldan (SP, kırmızı) His\'e iner; retrograd iletim hızlı yoldan (FP, mavi) atriyuma (A) ve üst kavşağa döner. Hedef: RIE\'de SP ablasyonu.'
      },
      'avnrt-fs': {
        title: 'Atipik AVNRT (Hızlı–Yavaş · Fast–Slow)',
        caption: 'Antegrad iletim hızlı yoldan (FP, mavi) CN ve His\'e iner; retrograd iletim RIE/yavaş yoldan (SP, kırmızı) geç çıkarak uzun VA/HA oluşturur.'
      },
      'avnrt-ss': {
        title: 'Atipik AVNRT (Yavaş–Yavaş · RIE ↔ LIE)',
        caption: 'Her iki kol da alt düğüm uzantılarını (RIE ve LIE) kullanır; hem AH hem HA görece uzundur ve en erken retrograd A sıklıkla CS ağzı/sol uzantı komşuluğundadır.'
      },
      'avnrt-hispvc': {
        title: 'Tipik AVNRT · His-refrakter PVC (etkisiz)',
        caption: 'Ventrikül uyarısı (⊓) refrakter His (H) altında antegrad dalga ile çarpışır (→←); aksesuar yol olmadığından AVNRT devresi ve atriyum zamanlaması değişmez.'
      },
      'avnrt-bystander-cnvp': {
        title: 'AVNRT + seyirci cNVP (Reset dizilimi: A → H)',
        caption: 'Bazal devre S–F AVNRT\'dir (SP antegrad, FP retrograd). 280 ms His-refrakter PVC His altında çarpışırken TVA\'daki gizli nodoventriküler yoldan (cNVP) üst LIE/FP kavşağına çıkar: önce A\'yı erkene çeker (350 ms), ardından SP üzerinden sonraki H\'yi resetler (340 ms). Kür için RIE\'de SP ablasyonu gerekir.'
      },
      'nv-ort': {
        title: 'Nodoventriküler ORT (cNVP devrenin parçası)',
        caption: 'Karşılaştırma: cNVP zorunlu retrograd koldur (SP → H → V → TVA → cNVP → AVN); atriyum (A) pasif olarak FP üzerinden uyarılır. cNVP ablasyonu (mavi halka) taşikardiyi sonlandırır.'
      },
      jet: {
        title: 'Kavşak ritmi / RF sırasında kavşak atımları',
        caption: 'Kompakt düğüm (CN) / yavaş yol çevresinden çıkan odak His\'e antegrad, sağlam FP üzerinden atriyuma 1:1 retrograd iletir.'
      },
      'junctional-va-block': {
        title: 'RF sırasında kavşak ritmi · Retrograd VA bloğu',
        caption: 'Kavşak atımları sırasında hızlı yolda (FP) retrograd blok (||) gelişmesi kompakt düğüm/FP hasarının erken uyarısıdır: RF derhal durdurulmalıdır.'
      },
      'avj-ablation': {
        title: 'AV bileşke (kompakt düğüm) ablasyonu',
        caption: 'Kompakt düğüm (CN) / proksimal His üzerinde kalıcı tam AV blok (||) oluşturularak hızlı atriyal uyarıların ventriküle geçişi kesilir.'
      }
    })
  }),
  en: Object.freeze({
    heading: 'AV nodal anatomy and circuit schematic',
    atrium: 'Atrium',
    ventricle: 'Ventricle',
    spAbl: 'SP Ablation',
    cnvpAbl: 'cNVP Ablation',
    cnAbl: 'AVN Ablation',
    compareLabel: 'Differential mechanism view:',
    presets: Object.freeze({
      'sinus-dual': {
        title: 'Sinus rhythm · Dual AV nodal physiology',
        caption: 'Normal sinus conduction travels down the fast pathway (FP) to the compact node (CN) and His (H); the rightward slow pathway (SP) over RIE marks the ablation target region.'
      },
      'ah-jump': {
        title: 'AH jump (FP block → SP conduction)',
        caption: 'A premature atrial beat blocks in the fast pathway (FP, ||) and shifts to the slow pathway (SP) via RIE, reaching the His (H) with a prolonged AH.'
      },
      'ah-jump-echo': {
        title: 'AH jump + atrial echo (retrograde FP return)',
        caption: 'After slow-pathway (SP) delay, the impulse conducts to the His while returning retrogradely over the recovered fast pathway (FP) to produce a concentric atrial echo (A).'
      },
      'avnrt-sf': {
        title: 'Typical AVNRT (Slow–Fast)',
        caption: 'Antegrade conduction descends the slow pathway (SP, red) through LIE/RIE to His (H); retrograde conduction ascends the fast pathway (FP, blue) to atrium (A) and upper turnaround. Target: SP ablation at RIE.'
      },
      'avnrt-fs': {
        title: 'Atypical AVNRT (Fast–Slow)',
        caption: 'Antegrade conduction descends the fast pathway (FP, blue) to CN and His; retrograde conduction exits slowly via RIE/SP (red), yielding a long VA/HA.'
      },
      'avnrt-ss': {
        title: 'Atypical AVNRT (Slow–Slow · RIE ↔ LIE)',
        caption: 'Both reentrant limbs engage the inferior nodal extensions (RIE and LIE), giving prolonged AH and HA with earliest retrograde A near the CS ostium or left extension.'
      },
      'avnrt-hispvc': {
        title: 'Typical AVNRT · His-refractory PVC (no effect)',
        caption: 'The ventricular stimulus (⊓) collides below the refractory His (H, →←); without an accessory connection, the AVNRT circuit and atrial timing remain unchanged.'
      },
      'avnrt-bystander-cnvp': {
        title: 'AVNRT with bystander cNVP (Reset sequence: A → H)',
        caption: 'The baseline circuit is S–F AVNRT (antegrade SP, retrograde FP). A 280 ms His-refractory PVC collides below His while ascending a concealed nodoventricular pathway (cNVP) from TVA to the upper LIE/FP junction: advancing A first (350 ms), then descending SP to reset the next H (340 ms). Curative ablation targets SP at RIE.'
      },
      'nv-ort': {
        title: 'Nodoventricular ORT (cNVP in the circuit)',
        caption: 'Comparison: the cNVP forms the obligatory retrograde limb (SP → H → V → TVA → cNVP → AVN), while the atrium (A) is activated passively via FP. Ablating the cNVP (blue ring) eliminates tachycardia.'
      },
      jet: {
        title: 'Junctional rhythm / RF junctional beats',
        caption: 'Automaticity from the compact node (CN) / slow-pathway zone conducts antegradely to His and 1:1 retrogradely over the intact FP to the atrium.'
      },
      'junctional-va-block': {
        title: 'Junctional rhythm during RF · Retrograde VA block',
        caption: 'Retrograde block (||) in the fast pathway (FP) during junctional beats warns of impending compact-node/FP injury: stop RF immediately.'
      },
      'avj-ablation': {
        title: 'AV junction (compact node) ablation',
        caption: 'Lesioning the compact node (CN) / proximal His creates permanent AV block (||), isolating the ventricles from rapid atrial rates.'
      }
    })
  })
});

/**
 * Resolves the standardized AV nodal preset for a recording/clip/live case,
 * or returns null for non-nodal rhythms (free-wall AVRT, focal AT, flutter, VT).
 */
export function nodalPresetFor({ id = '', caseId = '', mechanism = '', maneuver = '', variant = '' } = {}) {
  const clip = String(id || '');
  const cId = String(caseId || '');
  const mech = String(mechanism || '');
  if (clip === 'avnrt-bystander-cnvp' || mech === 'avnrt-bystander-cnvp') return 'avnrt-bystander-cnvp';
  if (clip === 'nv-ort' || mech === 'nv-ort') return 'nv-ort';
  if (clip === 'avj-ablation' || cId === 'af-avj') return 'avj-ablation';
  if (clip === 'junctional-va-block' || clip === 'junctional-av-block') return 'junctional-va-block';
  if (clip === 'junctional-rf' || clip === 'rf-pac-mimic' || cId === 'jet' || mech === 'jet') return 'jet';
  if (clip === 'avnrt-ah-jump' || cId === 'avnrt-jump' || cId === 'avnrt-retro-dual') return 'ah-jump';
  if (clip === 'avnrt-jump-echo' || clip === 'two-for-one' || cId === 'avnrt-echo') return 'ah-jump-echo';
  if (clip === 'avnrt-atyp-slowslow' || cId === 'avnrt-slow-slow') return 'avnrt-ss';
  if (clip === 'avnrt-atyp-vablock') return 'junctional-va-block';
  if (clip === 'avnrt-atyp-svt' || clip === 'avnrt-atyp-post' || cId === 'avnrt-atypical' || mech === 'avnrt-atypical') return 'avnrt-fs';
  if (clip === 'avnrt-typ-hispvc' || (maneuver === 'his-pvc' && (cId === 'avnrt-typical' || mech === 'avnrt-typical'))) return 'avnrt-hispvc';
  if (variant === 'lcp-block' && (cId === 'avnrt-typical' || mech === 'avnrt-typical')) return 'avnrt-sf';
  if (clip === 'sinus' || clip === 'slow-target') {
    if (cId === 'avnrt-typical' || mech === 'avnrt-typical') return 'sinus-dual';
  }
  if (clip.startsWith('avnrt-') || cId === 'avnrt-typical' || mech === 'avnrt-typical') return 'avnrt-sf';
  return null;
}

const s = (doc, tag, attrs = {}, text) => {
  const n = doc.createElementNS ? doc.createElementNS(SVG_NS, tag) : doc.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  if (text !== undefined) n.textContent = text;
  return n;
};

/** Small filled arrowhead centered at (x, y) pointing along angle deg (0 = east, 90 = south). */
function head(doc, x, y, deg, cls, size = 4.8) {
  const b = (size * 1.4).toFixed(1), w = (size * 0.82).toFixed(1);
  return s(doc, 'polygon', {
    points: `0,0 -${b},-${w} -${b},${w}`,
    transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${deg.toFixed(1)})`,
    class: cls
  });
}

/** Double bar || marking conduction block or collision at (x, y) perpendicular to angle deg. */
function blockBars(doc, x, y, deg, cls = 'avn-block') {
  const g = s(doc, 'g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${deg.toFixed(1)})`, class: cls });
  g.append(
    s(doc, 'line', { x1: '-2', y1: '-6', x2: '-2', y2: '6' }),
    s(doc, 'line', { x1: '2', y1: '-6', x2: '2', y2: '6' })
  );
  return g;
}

// Anatomical base geometry (shared across all node-related presets).
const HALO_PATH = 'M106 132 C100 112 126 70 156 49 C180 42 216 64 240 94 L263 128 L252 146 L210 135 C172 130 132 152 106 132 Z';
const CORE_PATH = 'M258 131 L216 97 C194 74 176 58 158 60 C142 62 141 76 156 88 C170 98 164 109 144 113 C123 117 117 129 129 135 C145 142 178 125 214 129 L251 143';
const CNVP_PATH = 'M68 174 C38 142 40 84 82 58 C118 36 164 40 198 57';

/** Pure SVG renderer for a standardized AV nodal schematic preset. */
export function renderNodalSvg(doc, svg, preset, lang = 'tr', uid = 'avn') {
  const L = lang === 'en' ? 'en' : 'tr';
  const t = NODAL_TEXT[L];
  const info = t.presets[preset] || t.presets['avnrt-sf'];
  const patId = `${uid}-hatch`;

  const defs = s(doc, 'defs');
  const pat = s(doc, 'pattern', { id: patId, width: '6', height: '6', patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(28)' });
  pat.append(
    s(doc, 'rect', { width: '6', height: '6', class: 'avn-halo-bg' }),
    s(doc, 'line', { x1: '0', y1: '0', x2: '0', y2: '6', class: 'avn-halo-stripe' })
  );
  defs.append(pat);

  const gBase = s(doc, 'g', { class: 'avn-base' });
  gBase.append(
    // Atrium / Ventricle fibrous boundary
    s(doc, 'path', { d: 'M44 186 Q142 150 255 144', class: 'avn-annulus' }),
    s(doc, 'path', { d: 'M275 133 L334 91', class: 'avn-annulus' }),
    s(doc, 'text', { x: 292, y: 100, transform: 'rotate(-35 292 100)', class: 'avn-chamber' }, t.atrium),
    s(doc, 'text', { x: 308, y: 123, transform: 'rotate(-35 308 123)', class: 'avn-chamber' }, t.ventricle),
    // AV nodal complex: light-blue striped halo + CN / LIE / RIE outline
    s(doc, 'path', { d: HALO_PATH, fill: `url(#${patId})`, class: 'avn-halo' }),
    s(doc, 'path', { d: CORE_PATH, class: 'avn-core' }),
    s(doc, 'text', { x: 166, y: 76, class: 'avn-node-lbl' }, 'LIE'),
    s(doc, 'text', { x: 198, y: 105, class: 'avn-node-lbl avn-cn-lbl' }, 'CN'),
    s(doc, 'text', { x: 135, y: 129, class: 'avn-node-lbl' }, 'RIE'),
    // Callout leaders for FP and SP
    s(doc, 'line', { x1: 238, y1: 103, x2: 264, y2: 88, class: 'avn-leader' }),
    s(doc, 'text', { x: 268, y: 88, class: 'avn-path-lbl avn-lbl-fp' }, 'FP'),
    s(doc, 'line', { x1: 212, y1: 127, x2: 222, y2: 158, class: 'avn-leader' }),
    s(doc, 'text', { x: 223, y: 170, class: 'avn-path-lbl avn-lbl-sp' }, 'SP'),
    // Atrium (A) label at top
    s(doc, 'text', { x: 224, y: 24, class: 'avn-atrial-a' }, 'A'),
    // Bundle branches emerging from His into ventricle
    s(doc, 'path', { d: 'M272 150 Q298 176 314 205', class: 'avn-his-branch' }),
    s(doc, 'path', { d: 'M263 155 Q286 184 300 208', class: 'avn-his-branch' })
  );

  const gFlow = s(doc, 'g', { class: 'avn-flow', 'data-nodal-flow': preset });
  const showSpAbl = ['sinus-dual', 'ah-jump', 'ah-jump-echo', 'avnrt-sf', 'avnrt-fs', 'avnrt-ss', 'avnrt-hispvc', 'avnrt-bystander-cnvp', 'jet'].includes(preset);
  const showCnvp = preset === 'avnrt-bystander-cnvp' || preset === 'nv-ort';
  const showCnAbl = preset === 'avj-ablation';

  // ---- Optional cNVP conduit (TVA -> upper LIE/FP junction) ----
  if (showCnvp) {
    gFlow.append(
      s(doc, 'path', { d: CNVP_PATH, class: 'avn-cnvp-tube', 'data-nodal-part': 'cnvp' }),
      s(doc, 'path', { d: CNVP_PATH, class: preset === 'nv-ort' ? 'avn-cnvp-active' : 'avn-cnvp-dash' }),
      head(doc, 49, 108, -76, 'avn-head-red', 4.6),
      head(doc, 104, 48, -22, 'avn-head-red', 4.6),
      head(doc, 198, 57, 16, 'avn-head-red', 5.0),
      s(doc, 'text', { x: 35, y: 69, class: 'avn-cnvp-lbl' }, 'cNVP'),
      s(doc, 'text', { x: 46, y: 201, class: 'avn-tva-lbl' }, 'TVA')
    );
  }

  // ---- Preset-specific intranodal conduction arrows ----
  if (preset === 'sinus-dual') {
    gFlow.append(
      // Antegrade FP (blue) down to His
      s(doc, 'path', { d: 'M222 30 Q218 52 208 66 Q224 94 246 124', class: 'avn-fp-line' }),
      head(doc, 246, 124, 52, 'avn-head-blue'),
      // Antegrade His -> Ventricle
      s(doc, 'path', { d: 'M275 156 L296 184', class: 'avn-his-arrow' }),
      head(doc, 296, 184, 54, 'avn-head-ink'),
      // Idle SP (faint red dashed)
      s(doc, 'path', { d: 'M192 64 C166 52 146 66 138 90 C130 112 132 128 158 124 C188 119 218 122 242 135', class: 'avn-sp-idle' })
    );
  } else if (preset === 'ah-jump' || preset === 'ah-jump-echo') {
    gFlow.append(
      // Atrial beat enters and blocks in FP
      s(doc, 'path', { d: 'M222 30 Q216 52 210 66 Q220 82 228 96', class: 'avn-fp-line' }),
      blockBars(doc, 230, 99, 55, 'avn-block-blue'),
      // Shifts to SP (red) down via LIE/RIE to His
      s(doc, 'path', { d: 'M202 64 C174 52 148 64 139 88 C130 112 133 128 158 124 C188 119 218 122 244 134', class: 'avn-sp-line' }),
      head(doc, 244, 134, 24, 'avn-head-red'),
      s(doc, 'path', { d: 'M275 156 L296 184', class: 'avn-his-arrow' }),
      head(doc, 296, 184, 54, 'avn-head-ink')
    );
    if (preset === 'ah-jump-echo') {
      gFlow.append(
        // Single retrograde FP echo back to A
        s(doc, 'path', { d: 'M252 124 Q236 94 218 68 Q224 50 226 32', class: 'avn-fp-dash' }),
        head(doc, 226, 32, -84, 'avn-head-blue')
      );
    }
  } else if (preset === 'avnrt-sf' || preset === 'avnrt-hispvc' || preset === 'avnrt-bystander-cnvp') {
    gFlow.append(
      // Antegrade SP (red solid): upper LIE -> RIE -> lower CN -> H
      s(doc, 'path', { d: 'M198 63 C172 52 146 65 138 89 C129 112 133 129 158 124 C188 118 216 122 244 134', class: 'avn-sp-line' }),
      head(doc, 136, 102, 104, 'avn-head-red', 4.4),
      head(doc, 244, 134, 24, 'avn-head-red', 5.0),
      // Retrograde FP (blue solid): H -> CN margin -> upper turnaround -> splits to A and LIE
      s(doc, 'path', { d: 'M251 124 Q234 96 218 72 Q226 52 224 32', class: 'avn-fp-line' }),
      head(doc, 224, 32, -94, 'avn-head-blue', 4.8),
      head(doc, 227, 86, -124, 'avn-head-blue', 4.4),
      s(doc, 'path', { d: 'M218 72 Q212 63 201 63', class: 'avn-fp-line' }),
      head(doc, 201, 63, 180, 'avn-head-blue', 4.2),
      // Antegrade His -> Ventricle
      s(doc, 'path', { d: 'M274 155 L292 178', class: 'avn-his-arrow' }),
      head(doc, 292, 178, 52, 'avn-head-ink', 4.5)
    );
    if (preset === 'avnrt-hispvc' || preset === 'avnrt-bystander-cnvp') {
      // Ventricular PVC pulse icon (square pulse) at bottom
      gFlow.append(
        s(doc, 'path', { d: 'M194 214 L201 214 L201 198 L213 198 L213 214 L220 214', class: 'avn-pulse', 'data-nodal-part': 'pulse' }),
        // Right limb toward His -> collision below refractory His
        s(doc, 'path', { d: 'M226 208 Q272 206 298 189', class: 'avn-stim-line' }),
        s(doc, 'path', { d: 'M298 184 L283 166', class: 'avn-his-arrow' }),
        head(doc, 283, 166, -128, 'avn-head-ink', 4.5),
        blockBars(doc, 286, 170, 50, 'avn-block')
      );
      if (preset === 'avnrt-bystander-cnvp') {
        gFlow.append(
          // Left limb from pulse to TVA -> cNVP
          s(doc, 'path', { d: 'M186 208 Q128 202 78 179', class: 'avn-stim-line' }),
          head(doc, 78, 179, -155, 'avn-head-ink', 4.6),
          // Reset badge A -> H
          s(doc, 'text', { x: 112, y: 24, class: 'avn-reset-badge' }, 'Reset: A → H')
        );
      }
    }
  } else if (preset === 'avnrt-fs') {
    gFlow.append(
      // Antegrade FP (blue solid): A / upper turnaround -> CN -> His
      s(doc, 'path', { d: 'M228 31 Q228 52 222 70 Q235 96 249 124', class: 'avn-fp-line' }),
      head(doc, 249, 124, 58, 'avn-head-blue', 5.0),
      // Retrograde SP (red solid): His -> lower CN -> RIE -> LIE -> upper A exit
      s(doc, 'path', { d: 'M246 136 C218 123 188 120 158 125 C133 129 129 112 138 89 C147 66 172 54 198 62 Q212 56 218 33', class: 'avn-sp-line' }),
      head(doc, 138, 89, -70, 'avn-head-red', 4.5),
      head(doc, 218, 33, -76, 'avn-head-red', 4.6),
      // Antegrade His -> Ventricle
      s(doc, 'path', { d: 'M275 156 L296 184', class: 'avn-his-arrow' }),
      head(doc, 296, 184, 54, 'avn-head-ink')
    );
  } else if (preset === 'avnrt-ss') {
    gFlow.append(
      // Antegrade RIE slow limb (red solid)
      s(doc, 'path', { d: 'M140 128 C168 120 206 122 244 134', class: 'avn-sp-line' }),
      head(doc, 244, 134, 22, 'avn-head-red', 4.8),
      // Retrograde LIE slow limb (amber/red dashed) up to left/posterior atrial exit
      s(doc, 'path', { d: 'M242 126 C214 106 188 86 164 66 C148 56 134 68 134 94 C134 112 136 120 140 126', class: 'avn-sp-dash' }),
      head(doc, 164, 66, -142, 'avn-head-red', 4.5),
      s(doc, 'path', { d: 'M164 66 Q192 48 220 32', class: 'avn-sp-dash' }),
      head(doc, 220, 32, -30, 'avn-head-red', 4.4),
      s(doc, 'path', { d: 'M275 156 L296 184', class: 'avn-his-arrow' }),
      head(doc, 296, 184, 54, 'avn-head-ink')
    );
  } else if (preset === 'nv-ort') {
    gFlow.append(
      // Antegrade SP (red solid) -> His -> Ventricle -> TVA -> cNVP (obligatory loop!)
      s(doc, 'path', { d: 'M198 63 C172 52 146 65 138 89 C129 112 133 129 158 124 C188 118 216 122 244 134', class: 'avn-sp-line' }),
      head(doc, 244, 134, 24, 'avn-head-red', 5.0),
      // His -> Ventricle -> loops through RV myocardium to TVA
      s(doc, 'path', { d: 'M275 156 Q300 188 260 202 Q168 214 78 180', class: 'avn-sp-line' }),
      head(doc, 182, 206, 176, 'avn-head-red', 4.6),
      head(doc, 78, 180, -158, 'avn-head-red', 4.8),
      // Passive bystander retrograde FP -> A (dashed blue)
      s(doc, 'path', { d: 'M208 64 Q220 48 224 32', class: 'avn-fp-dash' }),
      head(doc, 224, 32, -80, 'avn-head-blue', 4.4)
    );
  } else if (preset === 'jet' || preset === 'junctional-va-block') {
    gFlow.append(
      // Junctional automatic focus starburst in CN
      s(doc, 'circle', { cx: 204, cy: 112, r: 7.5, class: 'avn-focus' }),
      // Antegrade to His -> Ventricle
      s(doc, 'path', { d: 'M212 116 L248 134', class: 'avn-sp-line' }),
      head(doc, 248, 134, 26, 'avn-head-red', 4.8),
      s(doc, 'path', { d: 'M275 156 L296 184', class: 'avn-his-arrow' }),
      head(doc, 296, 184, 54, 'avn-head-ink')
    );
    if (preset === 'jet') {
      gFlow.append(
        s(doc, 'path', { d: 'M208 104 Q222 72 224 32', class: 'avn-fp-line' }),
        head(doc, 224, 32, -88, 'avn-head-blue', 4.8)
      );
    } else {
      gFlow.append(
        s(doc, 'path', { d: 'M208 104 Q218 84 221 70', class: 'avn-fp-line' }),
        blockBars(doc, 222, 66, -78, 'avn-block-blue')
      );
    }
  } else if (preset === 'avj-ablation') {
    gFlow.append(
      s(doc, 'path', { d: 'M222 30 Q218 58 214 82', class: 'avn-fp-line' }),
      blockBars(doc, 212, 92, 98, 'avn-block'),
      s(doc, 'circle', { cx: 210, cy: 108, r: 17, class: 'avn-abl-cn', 'data-nodal-target': 'cn' })
    );
  }

  // ---- Ablation rings (drawn above pathways) ----
  const gAbl = s(doc, 'g', { class: 'avn-ablations' });
  if (showSpAbl) {
    gAbl.append(s(doc, 'circle', { cx: 135, cy: 126, r: 17, class: 'avn-abl-sp', 'data-nodal-target': 'sp' }));
  }
  if (showCnvp) {
    gAbl.append(s(doc, 'circle', { cx: 68, cy: 174, r: 16, class: 'avn-abl-cnvp', 'data-nodal-target': 'cnvp' }));
  }

  // ---- Solid blue His bundle block (H) piercing the annulus ----
  const gHis = s(doc, 'g', { transform: 'translate(263 141) rotate(44)', class: 'avn-his-box' });
  gHis.append(
    s(doc, 'rect', { x: -12, y: -7.5, width: 24, height: 15, rx: 2.5 }),
    s(doc, 'text', { x: 0, y: 3.6, transform: 'rotate(-44)' }, 'H')
  );

  // ---- Compact bottom legend for ablation rings ----
  const gLegend = s(doc, 'g', { class: 'avn-legend' });
  if (showCnvp && showSpAbl) {
    gLegend.append(
      s(doc, 'circle', { cx: 74, cy: 240, r: 6.5, class: 'avn-abl-cnvp' }),
      s(doc, 'text', { x: 86, y: 244, class: 'avn-leg-txt' }, t.cnvpAbl),
      s(doc, 'circle', { cx: 214, cy: 240, r: 6.5, class: 'avn-abl-sp' }),
      s(doc, 'text', { x: 226, y: 244, class: 'avn-leg-txt' }, t.spAbl)
    );
  } else if (showCnvp) {
    gLegend.append(
      s(doc, 'circle', { cx: 118, cy: 240, r: 6.5, class: 'avn-abl-cnvp' }),
      s(doc, 'text', { x: 130, y: 244, class: 'avn-leg-txt' }, t.cnvpAbl)
    );
  } else if (showSpAbl) {
    gLegend.append(
      s(doc, 'circle', { cx: 124, cy: 240, r: 6.5, class: 'avn-abl-sp' }),
      s(doc, 'text', { x: 136, y: 244, class: 'avn-leg-txt' }, t.spAbl)
    );
  } else if (showCnAbl) {
    gLegend.append(
      s(doc, 'circle', { cx: 124, cy: 240, r: 6.5, class: 'avn-abl-cn' }),
      s(doc, 'text', { x: 136, y: 244, class: 'avn-leg-txt' }, t.cnAbl)
    );
  }

  svg.setAttribute('viewBox', `0 0 ${NODAL_VIEW.w} ${NODAL_VIEW.h}`);
  svg.setAttribute('aria-label', `${info.title}. ${info.caption}`);
  svg.replaceChildren(s(doc, 'title', {}, info.title), defs, gBase, gFlow, gAbl, gHis, gLegend);
}

/**
 * Reusable AV nodal schematic widget for ep-panel, svt-dx-recordings, and ep-live-panel.
 * When preset is 'avnrt-bystander-cnvp' (or 'nv-ort'), shows a compact differential toggle
 * so the learner can compare AVNRT + bystander cNVP against Nodoventricular ORT directly.
 */
export function createNodalSchematic(doc) {
  const uid = `avn${Math.random().toString(36).slice(2, 8)}`;
  const root = doc.createElement('figure');
  root.className = 'ep-nodal-schematic';
  root.setAttribute('data-ep-nodal-schematic', '');
  root.hidden = true;

  const headRow = doc.createElement('div');
  headRow.className = 'ep-nodal-head';
  const badge = doc.createElement('span');
  badge.className = 'ep-nodal-kicker';
  const title = doc.createElement('strong');
  title.className = 'ep-nodal-title';
  headRow.append(badge, title);

  const compareBar = doc.createElement('div');
  compareBar.className = 'ep-nodal-compare';
  compareBar.setAttribute('data-nodal-compare', '');
  compareBar.hidden = true;
  const compareBtns = new Map();
  let basePreset = null;
  let activePreset = null;
  let currentLang = 'tr';

  for (const id of ['avnrt-bystander-cnvp', 'nv-ort']) {
    const b = doc.createElement('button');
    b.type = 'button';
    b.className = 'amap-toggle';
    b.setAttribute('data-nodal-mode', id);
    b.addEventListener('click', () => {
      activePreset = id;
      redraw();
    });
    compareBar.append(b);
    compareBtns.set(id, b);
  }

  const svg = s(doc, 'svg', { role: 'img', class: 'ep-nodal-svg' });
  const caption = doc.createElement('figcaption');
  root.append(headRow, compareBar, svg, caption);

  function redraw() {
    if (!activePreset) {
      root.hidden = true;
      root.setAttribute('data-nodal-preset', '');
      return;
    }
    const L = currentLang === 'en' ? 'en' : 'tr';
    const t = NODAL_TEXT[L];
    const info = t.presets[activePreset] || t.presets['avnrt-sf'];
    root.hidden = false;
    root.setAttribute('data-nodal-preset', activePreset);
    badge.textContent = t.heading;
    title.textContent = info.title;
    caption.textContent = info.caption;
    const isCnvpCompare = basePreset === 'avnrt-bystander-cnvp' || basePreset === 'nv-ort';
    compareBar.hidden = !isCnvpCompare;
    if (isCnvpCompare) {
      compareBtns.get('avnrt-bystander-cnvp').textContent = L === 'en' ? 'AVNRT + bystander cNVP (A → H)' : 'AVNRT + seyirci cNVP (A → H)';
      compareBtns.get('nv-ort').textContent = L === 'en' ? 'Compare: Nodoventricular ORT' : 'Karşılaştır: Nodoventriküler ORT';
      for (const [id, b] of compareBtns) b.setAttribute('aria-pressed', String(activePreset === id));
    }
    renderNodalSvg(doc, svg, activePreset, L, uid);
  }

  function update(preset, lang = 'tr') {
    currentLang = lang;
    if (preset !== basePreset) {
      basePreset = preset || null;
      activePreset = basePreset;
    }
    redraw();
  }

  return {
    element: root,
    update,
    getPreset: () => activePreset
  };
}
