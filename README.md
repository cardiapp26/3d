# Cardia: cardiac anatomy studio

## Vascular angiography displays

`/angio/peripheral/` opens the existing C-arm fluoroscopy/DSA detector before the anatomy schematic. Its angle joystick, contrast bolus, roadmap and vessel selection remain available.

`/angio/carotid/` pairs the anatomy schematic with an original 3D centerline projection for all five views. It provides RAO/LAO and cranial/caudal controls, AP/oblique/lateral presets, contrast filling, DSA/native display styles and vessel picking. Angle, contrast and display settings survive view and TR/EN switches; selecting a different view clears the selected vessel. The anatomy schematic has an independent projection. These are teaching projections, not acquired radiographs: tissue attenuation, bones, devices and actual contrast transit are not simulated. Primitive intracranial variants and distal collapse in near-occlusion are explicitly excluded from the detector model. No patient videos were added.

Run `npm run test:angio-vascular` and, against a running development server, `APP_URL=http://127.0.0.1:5198 npm run test:angio-vascular-browser`.

## Coronary angiography studio: cases, cine view, virtual coronary and quick angio

All four pieces are teaching tools: lesions and anatomy are designed or procedurally generated, never patient data, and no radiographic attenuation is simulated.

**Hidden-lesion cases** (`/angio/?case=ca-003`, `?case=random`, or the case panel in the studio; `src/angio/cases/`). Fifteen cases at three levels (beginner, intermediate, advanced), each with zero, one or several designed lesions on the left or right system (a normal angiogram is one of the cases). The diagnosis stays out of the DOM until the findings are submitted. Choose LCA or RCA, move the C-arm freely, then enter each finding as a segment and a stenosis grade (25, 50, 75, 90, 99 or 100 %), or tick "No significant lesion". Each system needs at least two distinct views (more than 15° apart) to count as examined. The result lists found and missed lesions, grade within one bucket, whether the best view was used, false positives and overcalls. The point weights are designed teaching values, not a published scoring system. The schematic image draws lumen narrowing only; calcium, thrombus and dissection are not drawn, so they are not asked. Best score and completion are kept in `localStorage` (`cardia.angio.cases.v1`); missing, blocked or corrupt storage falls back to empty progress.

**Cine fluoroscopy view** (`src/angio/fluoro-*.js`, used by `/angio/` and its case mode): the schematic coronary cine adds a procedural thorax (spine, ribs, sternum, clavicles, diaphragm, lungs, heart and mediastinal shadows), quantum-noise texture, circular collimation, a catheter taken by the femoral or right radial route to the engaged ostium, and a timed contrast injection (front speed, bolus length and washout are designed values, front arrival follows the 3D path length). Stenoses are tapered lumen shapes; the apparent lumen of an eccentric lesion changes with the C-arm angle. Grey levels are display values, not an attenuation simulation; see the C-Arm Angiography Gantry bullet below.

**Virtual coronary** (`/angio/virtual/`, page id `angio-virtual`, `src/angio/virtual/`): a seeded generator builds a procedural coronary tree on a parametric epicardial surface. Each seed changes the dominance, the left main length (or its absence), a possible ramus and the branches, with frequencies that are designed teaching values rather than prevalence data. A 3D tree and the cine sit side by side at the same C-arm angle (drag, standard views, femoral or radial route, LCA, RCA or both). Place concentric, eccentric, bifurcation or occlusion lesions and read the foreshortening and overlap of the lesion segment in the current view. The state is mirrored in the address (`#seed=<base36>&sys=left&a=45&b=-35&l=...`), so a link reproduces the anatomy and the lesions; `seed=ref` opens the hand-made reference anatomy.

**Quick angio** (`/angio/quick/`, page id `angio-quick`, `src/angio/quick/`): ten-round sessions on generated anatomy at three levels. Each round shows the same coronary system in two projections side by side; pick the segment and stenosis grade (or "no significant lesion"), check, and read the instant feedback, including which projection shows the lesion better and why. Rounds are a pure function of seed and level: `?seed=<n>` replays a round, `?level=beginner|intermediate|advanced` picks the level and `?daily=1` seeds the session from the local calendar date, so everyone sees the same session that day. Totals, best streak and best session score per level are kept in `localStorage` (`cardia.angio.quick.v1`); the daily session has no separate record. `src/angio/quick/quick-descriptor.js` has no imports so other pages can link to it cheaply.

Tests: `npm run test:angio-cases`, `npm run test:angio-fluoro`, `npm run test:angio-virtual`, `npm run test:angio-quick`; with a development server running, `APP_URL=http://127.0.0.1:5173 npm run test:angio-cases-browser` and the matching `test:angio-fluoro-browser`, `test:angio-virtual-browser` and `test:angio-quick-browser`.

## Pharmacology page (`/pharmacology/`)

An independent visual module beside EPS in the header. Nine bilingual chapters cover PK/PD, antihypertensives, diuretics, heart failure, antiarrhythmics, antianginals, antithrombotics, lipid lowering and interactions. Explore an organ target map, ventricular/nodal action-potential phases and drug classes, and a first-order half-life curve. Search class cards, compare two classes across chapters, and answer six mechanism/safety questions. Each card links to its source record. Deep link: `/pharmacology/#/antiarrhythmics`. The 3D, EPS and pharmacology pages share the explicit language choice and offline worker.

Content uses the two supplied PDFs, two supplied slide decks and Cardiac Pharmacology wiki, with selected safety claims checked against DailyMed/AHA. No source files are redistributed. Visuals are schematic teaching aids, not patient responses or prescribing tools. Provenance: `research/FARMAKOLOJI_KAYNAKLAR.md`. Run `npm run test:pharmacology` and `APP_URL=http://127.0.0.1:5180 npm run test:pharmacology-browser`.

The antithrombotics chapter also has an interactive coagulation cascade adapted from the supplied reference image: factor selection, PT/INR and aPTT coverage, thrombin feedback, and warfarin, UFH, apixaban, dabigatran and alteplase target overlays. Factor XIII is correctly excluded from PT/aPTT screening. The classical laboratory model is distinguished from cell-based coagulation in vivo; calcium/phospholipid cofactors and the factor guide are explained. Sources and image corrections are listed inside the component.

The lipid chapter's lipoprotein traffic lab starts at 0.5× speed, with 0.25× / 0.5× / 1× / 2× controls and a shared pause button for traffic and the enlarged transformation guide. Step through VLDL → IDL → LDL, chylomicron remnant clearance, or HDL cholesterol transport; manual steps pause both animations. A dashed outline shows the previous particle size, cargo dots show qualitative lipid changes, and the surface protein remains traceable. Receptor, enzyme and transporter cards give full names, locations and functions. Reduced-motion preference starts paused; explicit Play enables motion. TR/EN changes preserve speed, pause, stage and selected target. These are teaching schematics, not molecular dynamics or calibrated kinetics. Mechanism sources are listed inside the lab. Run `npm run test:lipoprotein-browser` (starts its own local server, or uses `APP_URL`).

## Current revision: coronary registration and wall windows

Heart chambers, aortic root/arch, coronary arteries, cardiac veins and leaflets load from the **same existing local `public/models/cardiovascular.glb`**. Every source node transform is preserved before a single uniform normalization. The earlier mixture of HuBMAP chambers and hand-authored vessel curves is no longer displayed.

- Separate left main, LAD, LCx and RCA selection.
- Left/right coronary filters, with displayed tissue opacity updated to match.
- Tissue opacity also controls the atlas great-vessel walls. Procedural transparency caps remain effective; coronary arteries and valves retain their normal visibility. `npm run test:opacity` checks the slider, reset, and catheter-mode caps in Chrome.
- Aortic root viewing section; source leaflets are distinct from sinus walls and ostia.
- Independent RV anterior/free-wall-direction, LV lateral, LA posterior and RA lateral **geometric section windows**. These are viewing cuts, not labelled anatomical free-wall segments or histological layers. Only the chosen chamber is clipped. Valves, papillary muscles and vessels remain independent.
- One button restores all wall windows. Chamber checkboxes hide whole chambers.
- Selection, orbit/zoom, view presets, keyboard shortcuts and conceptual lessons remain available.

The source atlas contains no named endocardium, epicardium or RV free-wall segments. It does not establish clinical correctness, continuous coronary lumens or procedural safety. The project owner declared on 2026-10-01 that they designed this atlas themselves; it is original project-owner geometry, not a HuBMAP or Z-Anatomy asset. The original HRA files remain in the workspace but are not combined with the active atlas.

Unregistered legacy catheter curves are no longer superimposed on this anatomy. The cardiac conduction system (SA node, AV node, Bundle of His) is a 3D procedural schematic model positioned at standard anatomical landmarks, distinct from the segmented atlas meshes. The UI explicitly separates provenance:
- **Atlas structures** (`ATLAS MESH · SHARED COORDINATES`): Chambers, vessels, coronaries, cardiac veins, and valve leaflets originating from `cardiovascular.glb`.
- **Schematic 3D models** (`SCHEMATIC CONCEPT / 3D ILLUSTRATION`): Procedural conduction landmarks (SA node, halo, AV node, bundle branches) and microscopic myocyte illustrations.
- **Reference notes** (`REFERENCE NOTE / NO REGISTERED MESH`): Contextual learning landmarks without dedicated 3D geometry.

## Ablation: Koch close-up, reference catheters, EPS handoff (Mode 09)

Every ablation lesson step carries a card that opens its synthetic recording in the EPS laboratory page (`./eps/#/clip/<id>`, see below): CTI with the flutter recording, Koch with typical AVNRT, PVI with AF/PV potentials, the combined map and the EPS lesson with sinus. A diagnosis recording opens neutral (mechanism hidden), so the 3D scene draws a pathway zone only for a step whose reading is open (the Koch slow pathway with the sinus recording). The card table (`src/eps-link.js`) is checked against the lesson steps and the EPS catalog by `scripts/eps/test-eps-link.mjs`; the step flow by `npm run test:ep-koch`.

The Koch step opens in a Koch · RAO 30 close-up (Koch · LAO 45 in the header Tools tab); the camera stays outside the heart and the coronaries and valve apparatus are hidden in front of the triangle. Scene labels state their source (CS mouth estimated, septal hinge from the atlas rim, AV node and slow-pathway target schematic). Magenta His and blue CS reference catheters and the optional example RF lesions (off by default) toggle in the same Tools tab. Step 5 shows an explicitly synthetic six-channel electrogram (sinus, slow-pathway target, junctional rhythm during RF, VA block warning). Record: `research/ABLASYON_IYILESTIRME_RAPORU.md`. Run `npm run test:ep-koch` against the development server.

## EPS laboratory page (`/eps/`)

A second page of the same build (`eps/index.html`, sources in `src/eps/`, no Three.js): a full-screen electrophysiology study workstation. **Live recording** (`#/live`): a sweeping multichannel monitor on a discrete-event conduction model, a programmable stimulator (S1 × N, S2-S4, burst), maneuvers (His-refractory PVC, ventricular and atrial overdrive), automatic protocols (incremental pacing from 560 ms in 10 ms steps without pauses, read for AH jump, PR > PP and the Wenckebach cycle; programmed extrastimuli for ERPs, AH jump and the echo's CS sequence; SNRT; see `research/EP_DUAL_FIZYOLOJI_PROTOKOL.md`), RF ablation, cardioversion, freeze, review and calipers, optional wave names and a ladder diagram under the strip (`src/eps/ep-ladder.js`: fast / slow pathway, accessory pathway, retrograde conduction and block, read from the model's events; the lesson clips get the same strip, their origins inferred from the events and the case mechanism, locked until the reading is open; optionally the same ladder on the channels, `src/eps/ep-strip-links.js`: each activation's A on HRA, His and CS and V on RV joined row to row, His potentials marked and the conduction lines tied to the deflections they join), and a hidden-case quiz. **Diagnosis / Maneuvers / Treatment** (`#/diagnosis`, `#/maneuver`, `#/treatment`): the case recordings and the exercises below; the pathway zone, Halo, AVRT circuit, pacing routes and source region show on a 2D valve-plane schematic (`src/eps/ep-schematic.js`), and the PVI exercise runs on a 2D left atrial lesion map (`src/eps/pvi-map.js`). **Mapping** (`#/mapping`, `src/eps/amap-*.js`): an activation map of both atria on a teaching pixel grid with a reference, a window of interest (symmetric, De Ponti, MGH, manual), the mapped region and colour scale; five scenarios teach the pitfalls (reference shift in macroreentry, incomplete mapping, a line of block, one wrong point, windowing when the chamber activation time exceeds the cycle), with a timeline of every point over three beats. **Pace map** (`#/pacemap`, `src/eps/pmap-*.js`): the left ventricle unrolled on a teaching grid; click a pacing site and the paced twelve-lead QRS is compared with the clinical template (correlation aligned at QRS onset, stim-QRS, optional match map); four scenarios teach the pitfalls (output and the virtual electrode, coupling interval, fusion, papillary muscle contact, a fascicular source, and in scar the exit, a bystander, an isthmus that mismatches in sinus rhythm but matches during VT with PPI - TCL, an adjacent strand at high output, the paired VT). **EGM basics** (`#/basics`, `src/eps/egm-basics-*.js`): an interactive page of diagram cards: one wave past a unipolar and a bipolar pair (QS at a focus, far field reduced but not erased, signal lost across the pair axis), the filter band on a unipolar QS, the four catheters on a heart schematic with their strips, PA / AH / HV against their ranges (HV limits 55, 70, 100 ms), the level of AV block from A-H-V (nodal, intra-His with a split His, infra-His, a wide-QRS Mobitz 1 that is infra-Hisian) and the decremental AV node with the AH jump. The header EPS button opens the page; its header links back; both pages share the TR/EN choice (`src/entry-language.js`). Tests: `npm run test:eps` (part of `npm test`) and `npm run test:eps-browser`.

## CIED page (`/cied/`)

Cardiac implantable electronic devices have their own module in the header, after EPS (`cied/index.html`, sources in `src/cied/`). A collapsible, grouped section menu (`src/cied/cied-nav.js`, built on the shared `src/collapsible-list.js`) sits beside the open section. **CSP / LBBAP** (`#/csp`, `src/cied/csp/`): the implant console with sheath torque, RAO drag, lead turns, the live threshold test, acceptance criteria, the analysis, blind and case-log pages and the CT/atlas fluoroscopy (`src/cied/assets/`). The 3D device lessons, **pacemaker leads** (RA, RV septal, CSP / LBBAP and CRT CS leads) and **Bachmann bundle pacing**, run on their own 3D page (`cied/anatomy/`, page id `cied-anatomy`). The paced-ECG chapter (NBG code, AAI / VVI / DDD, malfunctions) stays in the ECG module and is linked from the menu (`ecg/?lesson=pacing`). Old addresses still work: `eps/#/csp` redirects to `cied/#/csp` (`src/eps/moved-sections.js`) and `eps/anatomy/#/mode/pacemaker` or `#/mode/bachmann` open the CIED 3D page. **Cihaz kontrolü / Device follow-up** (`#/followup`, `#/followup?case=pm-003`, `?case=random`, `src/cied/followup/`): a generic pacemaker programmer console with ten hidden cases (`pm-001` to `pm-010`, difficulty 1 to 3). A beat-by-beat timing model (`fu-model.mjs`) drives the surface ECG, the EGM channels and the marker channel (AS, AP, VS, VP). The learner reads the programmed settings, the earlier checks and the counters, runs the threshold test (the output steps down every few paced beats; the learner stops it when capture is lost) and the sensing test, checks the battery against the BOL, ERI and EOL scale, then picks the findings and the handling, and only then sees the expected answer. The score uses designed teaching rules (output at least twice the threshold, sensitivity at most half the measured wave); all numbers are designed teaching values in conventional textbook ranges, not data of any manufacturer or patient. Best scores are kept in `localStorage` (`cardia.cied.followup.best.v1`). Tests: `npm run test:cied` (unit, run by `npm test`, includes the follow-up model and case tests), `npm run test:cied-followup-browser` and `npm run test:csp-browser`.

**Geçici pacemaker / Temporary pacemaker** (`#/temp`, `#/temp?case=capture`, `src/cied/temp/`): a bedside monitor (lead II, arterial pressure, pleth, live numbers) beside a generic external dual chamber pacing box with PACE / SENSE lamps, eight modes, rate, output, sensitivity, AV interval, PVARP, PAUSE and an emergency DOO key. Six cases (`af`, `sync`, `capture`, `undersensing`, `oversensing`, `crosstalk`) open only the dials they teach and check their tasks from the model events; free practice opens every dial. The monitor can be stopped and stepped back or forward by 0.25 s. The timing model (`tp-model.mjs`) and the windkessel pressure model (`tp-monitor.mjs`) are pure; cases are in `tp-scenarios.mjs`. Sources and limits: original schematic model with designed teaching values and invented patients, not checked against a device manual or a guideline; there is no mode switch, rate hysteresis or safety pacing, and VT / VF do not occur. Tests: `npm run test:cied` and `npm run test:cied-temp-browser`.

## EGM recording laboratory

Open `/eps/#/recording` or **EGM Kayıt / EGM Recording**, also linked from EGM basics. Eight bilingual guided lessons follow Haq et al. (IPEJ 2026): recording chain, filters, noise, unipolar morphology and LAT, bipolar construction, orientation and spacing, omnipolar, near-field discrimination. Each lesson has a concept summary, experiment steps detected from the simulated state (with revealed observations), a live interpretation, lesson-specific diagrams and plots, two quiz questions and a clinical pearl. Display scale changes no samples; analog pre-gain changes ADC clipping and quantization. Progress, controls and answers survive language/tab changes; restart clears one lesson.

All signals/geometry are synthetic. Omnipolar uses a known-velocity, common-aperture field approximation; the spatial mean and frequency view do not reproduce proprietary vendor algorithms. Source, proof ambiguities, modeling limits and verification: [research/EGM_RECORDING_LAB.md](research/EGM_RECORDING_LAB.md). Run `npm run test:recording` and `APP_URL=http://127.0.0.1:5191 npm run test:recording-browser`; both join the EPS gates.

## Visual WPW localization workbook

Open `/eps/#/wpw` for four interactive learning pages: localization, coronary-sinus activation, before/after ablation and refractory period. Select one of nine regions on the schematic valve-plane map to load its ECG example, or read the illustrated lead choices step by step. The selected result and decision trail update together; TR/EN switching keeps inputs. ECGs and anatomical regions are teaching schematics. Provenance and limits: `research/WPW_VISUAL_WORKBOOK.md`. Run `npm run test:wpw-browser` against the development server.

## Visual VES / PVC localization workbook

Open `/eps/#/ves` or the **VES localization / PVC localization** tab beside WPW. Two pages connect a visual ECG reading to 12 selectable anatomical examples: septal/free-wall RVOT, LVOT/aortic sinuses, LV summit, para-Hisian septum, tricuspid/mitral annuli, posteromedial/anterolateral papillary muscles, left posterior fascicle, moderator band and cardiac crux. Switch between a basal valve-plane map and a ventricular cutaway. Each example loads a synthetic 12-lead QRS. Manual II/III, lead I, aVL, V1, transition, V6 R/S and duration findings walk the stepwise approach of Enriquez et al. (Heart Rhythm 2019) to named sites and a reading trail; a V2 transition ratio calculator is restricted to LBBB-like, inferior-axis, V3-transition patterns. Manual inputs clear the unrelated example ECG and recordings. Scar context suppresses idiopathic region suggestions.

The anatomy/recordings page connects each selected region to surface II/V1, His/RVOT/LVOT/distal-CS reference channels and a movable ABL bipolar/unipolar pair. Near, adjacent and remote sampling examples update local V minus QRS onset, QS/rS morphology and, for the fascicle/moderator-band examples, a separate Purkinje potential. TR/EN switching preserves state. All anatomy, timings and waveforms are original teaching schematics, not registered clinical geometry or patient recordings. Easy PVC inspired the reading order; this is not a reproduction or clinical validation of EASY-PVC. Sources, modeling limits and verification: `research/VES_VISUAL_WORKBOOK.md`. Run `npm run test:ves` and `APP_URL=http://127.0.0.1:5189 npm run test:ves-browser`; both also join the EPS gates.

## Atrial pacing laboratory (Mode 09, Maneuvers tab)

The Maneuvers tab of the EPS laboratory has an atrial pacing laboratory for six catalog cases (typical AVNRT, three concealed pathways, the manifest left lateral pathway, focal AT). The learner sets the drive (S1 × 4/6/8, 300-700 ms), an optional S2 or incremental pacing, and the pacing site (HRA, proximal or distal CS). A beat-by-beat model (AV nodal recovery curve, dual pathways, non-decremental accessory pathway, single echo after the test beat) builds the recording; AH, HV, H-delta and S-delta are measured from its events, and two S2 deliveries 10 ms apart show the AH jump. A route question ("which route conducted the test beat?") is graded with the observed evidence and what the recording cannot tell; the schematic conduction routes appear after the answer. Designed teaching numbers, not clinical validation. Sources and storyboard: `research/EP_ATRIYAL_PACING_KAYNAK_STORYBOARD.md`; tests: `scripts/eps/test-ep-pacing.mjs` and `npm run test:eps-browser`.

## Narrow QRS task and PAC / PVC source regions (Mode 09, Diagnosis tab)

The Diagnosis tab of the EPS laboratory has two exercises. **Narrow QRS task:** a hidden case (typical or atypical AVNRT, three concealed pathways, PJRT, focal AT); the learner reads the tachycardia recording and delivers His-refractory PVCs, ventricular overdrive and para-Hisian pacing (the interactive maneuver model); every piece of evidence is classified against five mechanisms as supports / argues against (does not exclude) / does not exclude / uninterpretable, from its measured events; the title and schematic zone stay neutral until the answer. **Source region:** a synthetic 12-lead ECG from a single dipole (Einthoven-consistent) for six PVC and five atrial-focus examples, including a scar counterexample; the features are read back from the leads and matched to region patterns with a confidence reason (never a definite target or accuracy percentage); atrial foci also show the catheter activation and its sampling limit; the schematic region marker appears after the answer. Sources, rules and storyboards: `research/EP_FAZ_BCD_KAYNAK_STORYBOARD.md`; tests: `scripts/eps/test-ep-task.mjs`, `scripts/eps/test-ep-origin.mjs` and `npm run test:eps-browser`.

## Intracardiac echo (Mode 14) and EAPCI-sourced lesson content

Mode 14 adds ICE to the echo module: a phased-array catheter from the IVC into the right atrium whose side-looking sector contains the catheter axis; advance, clockwise rotation (home = 0°) and two deflections move it. Eight views follow the PCR-EAPCI ICE chapter's clockwise sequence (home, RVOT, LVOT/AV, mitral/LAA, left PVs, septal short axis as the transseptal working view, right PVs, SVC); presets were calibrated on this atlas and every view meets its criteria at rest and through the beat (`npm run test:echo`). The transseptal lesson (Ducrocq et al.), the angiography steps (Pighi, Piazza et al., fluoroscopic anatomy) and the catheterization lesson (Kern; right and left heart catheterisation chapters) carry paraphrased content from the PCR-EAPCI Textbook; digests with page references are in `research/eapci/`. The P-V tab has an interactive time-varying elastance model with condition presets (decompensated HFrEF, HFpEF, AS, AR, acute MR, hypovolaemia, inotrope) against a dashed normal loop (`scripts/test-hemo-pv-model.mjs`).

## Transseptal simulator (`/angio/3d/#/mode/transseptal?panel=simulator`)

A page of the angiography module with its own address, menu entry and badge, not a dialog. It moves the page's 3D viewport next to four synthetic views (femoral hub, RAO 30, LAO 30, RA close-up of the fossa) and returns it on leaving. All views share one heartbeat: devices, fossa and landmarks take the atlas displacement field (`src/overlay-follow.js`), and the fluoroscopic heart shadow is rasterized for 14 phases and blended (`src/transseptal-beat.js`). With reduced motion on, the heart stays still.

Wires (`src/transseptal-wire.js`): a 0.014 inch floppy runs inside the BRK needle; a 0.032 inch J wire and a 0.035 inch Amplatz need the needle out, which is possible across the septum only after the sheath has followed into the LA. The wire can be aimed at the LSPV or the LAA, and the sheath can be pulled back once a wire holds the crossing. Courses and stiffness are teaching shapes. Run `npm run test:transseptal-simulator-browser` against a running server; `ONLY=beatAndWires` runs one part.

## Advanced EP cases and the PVI exercise (Mode 09)

Three advanced cases (`src/eps/ep-cases-advanced.js`, sources R16-R28 in the EP report): para-Hisian focal AT (long RP with the earliest A at the His, VA dissociation under ventricular overdrive, a noncoronary-cusp mapping clip, preserved AH/HV afterwards), left posterior fascicular VT (diastolic P1 base-to-apex and presystolic P2 apex-to-base on LV septal channels, retrograde His, RV entrainment with orthodromic P1 capture, preserved conduction after ablation) and bundle branch reentry VT (long sinus HV with an RB potential, H and RB before every V, the H-H change leading the V-V, post-ablation RBBB with a longer HV and the interfascicular reentry pitfall). The report's phase D precondition (expert review first) was overridden at the user's request and expert review remains open. **PVI exercise** (case "AF: pulmonary vein isolation", Treatment tab): schematic rings of ten candidate dots around each pulmonary vein ostium on the 2D lesion map; clicking a dot (or Enter on it) sets a lesion; a completed ring silences the near-field PV potentials on the Lasso channel (entrance block, far field remains), and completing all four rings returns sinus in this exercise, a stated simplification (sources R29-R31). Tests: `scripts/eps/test-ep-advanced.mjs`, `scripts/eps/test-ep-pvi.mjs`, `scripts/eps/test-ep-labs-browser.cjs`.

## Blood flow view and WebXR

The flow layer draws capsule streamlets stretched along their flow tangents plus a faint additive tube per stream whose opacity follows the cardiac-cycle gating (educational path cues, not CFD). A velocity legend (relative jet scale) appears while the layer is on. On WebXR-capable devices the viewport shows AR / VR buttons (`src/xr.js`): the heart is placed room-scale in front of the viewer during the session and restored afterwards; devices without WebXR see no button. Quest browsers offer both modes; Safari on visionOS exposes WebXR VR sessions only, so no AR button appears there.

## Pressure-volume loop (Mode 05, catheterization and hemodynamics)

The hemodynamics panel can draw the LV pressure-volume loop of the current scenario (`src/hemo-pv-loop.js`; toggle "P-V loop" or the lesson's last step): the pressure is the scenario's LV curve, the volume the schematic LV volume curve scaled to the scenario's stroke volume and end-diastolic volume. The loop is traced by phase (filling, isovolumetric contraction, ejection, isovolumetric relaxation) with the cursor on the shared cardiac clock; ESPVR (Ees), EDPVR and the Ea line are teaching reference lines drawn through the loop corners, not fitted data, and regurgitant lesions show the forward stroke volume only (stated on the panel). Tests: `scripts/test-hemo-pv-loop.mjs`.

## Echocardiography (Modes 12 TTE, 13 TEE)

TTE, TEE and ICE anatomical section training: the probe and its imaging fan in the 3D scene, the 2D sector section of the same plane (same beat phase) in the right panel, 8 TTE and 10 TEE starting views (including the multiplane-angle presets 45° AV SAX, 75° RV inflow-outflow, 90° bicaval, 120° long axis and 135° LAA with the left upper PV neighbourhood), separate TEE motions, explainable feedback and a find-the-view task. It is not an ultrasound simulator (no B-mode, Doppler or measurement) and the presets were tuned automatically on this atlas without expert review. Record: `research/echo/README.md`. Run `npm run test:echo`, `npm run echo:calibrate` and `npm run echo:audit` against the development server.

## Atrial inspection (Modes 02 & 03)

Mode **02 Sol atriyum & LAA / Left atrium & LAA** shows only the left atrium and the LAA orifice marker (the schematic gold ring indicating the transition from the LA body to the left atrial appendage). Focus buttons and the filtered structure selector inspect LA and LAA. The LA wall cut slider exposes the internal cavity and ridge anatomy.

Mode **03 Sağ atriyum / Right atrium** provides an isolated view of the right atrium alone. It includes its own RA focus button and wall section slider to inspect internal pectinate muscles and caval inflows without interference from other chambers.

Both modes isolate their respective anatomy, keep surrounding structures and flow hidden, and automatically restore original layer preferences when navigating back to other modes. Deep links: `#/mode/atria?structure=laa` and `#/mode/ra?structure=ra`.

Run `APP_URL=http://127.0.0.1:5177 npm run test:atria` against the development server.

LA surface shading shares normals at coincident vertices without changing atlas positions or openings. The LAA marker follows a closed intersection of the LA surface with the estimated neck plane when available; otherwise it retains the circular estimate. The thinner contour moves with LA contraction. LA focus fits the full chamber to the viewport; LAA focus uses an oblique view and translucent surrounding tissue to expose the neck. These changes improve inspection, not anatomical segmentation or source mesh resolution.

## Mitral scallop view

Use **Mitral** in the camera controls, or select a mitral structure in anatomy mode, to open an isolated atrial view. A1–A3 anterior segments and P1–P3 posterior scallops have paired colors and labels that follow leaflet animation. Leaflet visibility controls remain active. Another camera preset, selecting another structure, or reset restores the surrounding anatomy.

These are approximate teaching regions along the measured commissural axis, not atlas-segmented fissures or patient-specific scallop boundaries. Number 1 is lateral, number 3 medial. Anterior regions are segments, not natural scallops. Anatomical nomenclature: [Echocardiography of the mitral valve](https://pmc.ncbi.nlm.nih.gov/articles/PMC3727372/). Run `APP_URL=http://127.0.0.1:5177 npm run test:mitral` against a running development server.

## Interactive Features & Ergonomics

- **Personal notes**: The right panel's Personal notes tab opens a section-specific editor, initially hidden. Notes save automatically in this browser's local storage and survive reloads; TR/EN share the same note. Hide notes returns to Learn. On phones, open Learn from the bottom bar, then Personal notes. Notes do not sync across devices; clearing browser site data removes them. Run `APP_URL=http://127.0.0.1:5173 npm run test:notes` against a running development server.

- **Bachmann bundle (06)**: Independently selectable, atlas-anchored schematic atrial roof band under the conduction layer, with its own visibility toggle. A separate bilingual lesson compares RAA pacing with a right-sided Bachmann-area lead in AP and LAO 40° views. The progress slider advances the lead. The endocardial teaching target is offset inward from the band anchor; this is not measured wall thickness or segmented conduction tissue. Fluoroscopy does not establish electrical capture. Run `npm run test:bachmann` for the dedicated browser checks.

- **Catheterization and hemodynamics (07)**: One module for right-heart (Swan-Ganz) and left-heart catheterization and interactive hemodynamics. The 3D catheter route and measurement stations drive the tracing panel: lesson steps advance the catheters to the stations in view, picking a 3D station adds its channel, and toggling channels in the panel advances or withdraws the catheters. The former `#/mode/hemodynamics` link opens this mode. Right and left heart pressure tracings (RA, RV, PA, PCWP, LV, aorta) synthesized on the shared cardiac clock, so they stay in step with the ECG strip, the Wiggers diagram and the 3D valve motion. Fifteen scenarios (normal, aortic and mitral stenosis, mitral and aortic regurgitation, HOCM, constriction, restriction, tamponade, pre- and post-capillary pulmonary hypertension, RV infarction, ASD, VSD, acute LV failure) set per-station targets, saturations, output and waveform signs (giant v wave, square-root sign, spike-and-dome, Brockenbrough after a triggered PVC, pulsus paradoxus and Kussmaul with respiration on, ventricular interdependence). Overlaid channels shade the LV-aortic or LV-wedge gradient; Gorlin and Hakki areas, Fick output, SVR/PVR, TPG/DPG, mixed venous saturation, oximetry step-up and Qp/Qs are computed from the same curves and are editable in the calculators. Scenario values are textbook figures interpolated inside the ranges and worked examples cited in `research/HEMODYNAMICS_REFERENCE.md` (page-referenced) and `research/hemodynamics-scenarios.json`; they are teaching caricatures, not patient recordings, and no diagnostic use is intended. Run `node scripts/test-hemodynamics.mjs` for the model checks.

- **Physical examination (08)**: Auscultation findings (HOCM with dynamic LVOT obstruction, aortic stenosis, mitral regurgitation, VSD, MVP, aortic regurgitation, mitral stenosis, tricuspid regurgitation, pulmonic stenosis, innocent murmur) and bedside maneuvers (respiration, Valsalva strain and release, squat and stand, passive leg raise, handgrip, transient arterial occlusion, amyl nitrite, post-PVC beat, phenylephrine, left lateral decubitus, brief exercise). Each maneuver perturbs preload, right-heart return, afterload, contractility, heart rate and apex proximity; each finding responds through declared sensitivities, and the model is tested against the textbook response table and the Lembo 1988 (NEJM) accuracies. A phonocardiogram on the shared cardiac clock, an optional synthesized schematic sound, an LVOT gradient gauge and five schematic 3D auscultation areas complete the mode. Data driven so it can grow: see `research/PHYSICAL_EXAM.md`. Run `node scripts/test-exam.mjs`.

- **C-Arm Angiography Gantry**: 2D trackpad joystick, standard projections (Spider, RAO/LAO Cranial/Caudal), and grayscale fluoroscopy shading. Fluoroscopy uses a light detector background, translucent anatomy, dark procedural devices and dark coronary contrast in angiography mode. This is an educational mesh projection, without radiographic tissue-density simulation. The schematic coronary cine on `/angio/` (procedural thorax, catheter by femoral or right radial route, timed contrast injection with washout, tapered and eccentric stenoses) is a procedural teaching projection, not a patient radiograph and not a physical attenuation simulation. Original materials remain intact when leaving the mode. Starts collapsed (`+`) in anatomy mode and opens automatically in angiography mode.
- **Segmentation-style view**: The `Segmentation` button in the view dock (shortcut `G`) draws every atlas structure in one flat label colour, as a cardiac CT label map is displayed, with a legend of the labels on screen. Fourteen labels cover the chambers, great vessels, coronary arteries by vessel, cardiac veins, valve leaflets and papillary muscles (`src/segmentation-view.js`). Selection, tissue opacity, wall windows and layer toggles keep working; schematic overlays (conduction, annuli, devices) keep their own material because they are not atlas meshes. It recolours the atlas and is not a segmentation of patient imaging. Fluoroscopy and this view are mutually exclusive. Run `npm run test:segmentation` and, against the development server, `APP_URL=http://127.0.0.1:5173 npm run test:segmentation-browser`.
- **Unified Reset**: Keyboard shortcut `0` and the `#reset` button execute the exact same state restoration (camera, opacity, all wall cut windows, layer toggles, coronary filters, and fluoroscopy).
- **Bilingual Interface**: Seamless Turkish / English (`TR` / `EN`) switcher preserving active selection and lesson context.
- **On-Demand Rendering**: Dirty-flag rendering loop idles when camera and animations are static, significantly lowering GPU/CPU consumption.

## Welcome page (`/`)

The site root (`index.html`, `src/home/`) is a bilingual welcome page with one card per module; the 3D anatomy shell loads only for `#/mode/...` and `#/structure/...` routes. Cards are plain data in `src/home/home-data.js` (a test checks that every page of the header menu has a card, a 640x400 WebP thumbnail and an existing page). `scripts/make-home-thumb.cjs` makes a thumbnail from a screenshot of a running page (Chrome through Playwright, then `cwebp`).

**Case of the day** sits between the hero and the module grid (`src/home/home-daily*.js`). For the local calendar day it picks one hidden-lesion angiography case, one pacemaker follow-up case and the quick angio daily session, each with a difficulty badge and a one-line task that names no finding. The same day gives the same items; the rotation steps through the case list so every case comes up once before any repeats. A "Random case" button opens one of the three exercise types with its `random` link (or a fresh quick angio seed). When the learner has already finished a case, a "Done" mark with the best score is read from the angiography and follow-up stores; the quick angio session has no per-day record, so it shows no mark. Missing, blocked or corrupt storage shows no mark and breaks nothing. The case lists are imported dynamically after first paint, so the welcome bundle does not carry the angiography model; if that import fails, the block removes itself.

Tests: `node scripts/test-home.mjs` (part of `npm test`: determinism, full rotation, links, neutral wording, storage tolerance, card thumbnails) and, with a development server running, `APP_URL=http://127.0.0.1:5173 npm run test:home-browser`.

## Run

```sh
npm install
npm run dev
```

Open the URL printed by Vite. Port 5173 is preferred; Vite chooses the next available port if occupied.

## Verify

`npm test` covers Node/model checks; it does not run browser geometry, echo or mobile checks. The application gate runs syntax checks, unit tests, production build and eight Chrome checks (resize-observer, atlas geometry, echo, mobile, mitral, atria, Bachmann and EP):

```sh
npm run verify:app
```

Chrome and Playwright must be installed. `verify:browser` starts a local Vite server unless `APP_URL` is supplied; generated screenshots go to a temporary directory. Passing this gate verifies implementation, not clinical accuracy or WCAG compliance.

```sh
npm run check
npm test
npm run build
```

Browser integration tests require Playwright and installed Chrome:

```sh
PLAYWRIGHT_MODULE=/absolute/path/to/playwright APP_URL=http://127.0.0.1:5174 npm run test:browser
```

The script defaults to this workstation's bundled Playwright. It verifies source-to-browser geometry registration, chamber-specific clipping, coronary filtering, selection, modes, root section, conduction toggle and SA halo hiding, reset equality, and mobile overflow. Screenshots are written to `research/screenshots` after camera transitions settle.

Geometry tests use the actual Draco mesh, its checksum, node transforms, boundary loops and relative distances. Passing tests detects implementation regressions; it is **not clinical anatomical validation**. See `research/CORONARY_FIX.md` and `research/coronary-geometry-report.json`.

Vendor chunking splits Three.js into a separate cacheable chunk (`vendor-three`); the configured warning threshold is 1000 kB. Google Fonts is optional; system fonts remain available offline.

## Distribution gate

The project owner declared original authorship of the local atlas on 2026-10-01. `ASSET_PROVENANCE.json` binds that declaration to the exact shipped mesh checksum. `npm run verify:license` and the Docker builder check the recorded ownership declaration and asset identity; an external creator's licence or source URL is not required for this owner-authored atlas. This records the owner's statement rather than issuing a legal certification or assigning an open-source licence to the mesh. Clinical validation remains separate.

Before public distribution:

1. Keep the asset record and checksum aligned with the owner's declared atlas. For any future third-party replacement, record and review its source and redistribution permission before shipping it.
2. Run `npm run release:stamp -- VERSION "release description"` once per release. It updates the Istanbul date, HTML version/build, version JSON and service-worker cache revision together. Inspect its diff.
3. Run `npm run verify:release` (rights check plus application gate).
4. Build and test the Docker image. Against a server using `nginx.conf`, run `APP_URL=http://127.0.0.1:8080 npm run test:deployment` to verify actual cache headers and release identity. This check cannot be replaced by a Vite response.

Only content-hashed files under `/assets/` get one-year immutable caching. HTML, service worker and fixed-name models/Draco files revalidate; version JSON is not stored. The legacy `heart.glb` is preserved under `research/before-coronary-fix/`, excluded from public assets and Docker. Already-distributed browser/CDN cache entries require validation after rollout; these source fixes do not change a running server.

Audit findings and remaining gates: [distribution review](research/DAGITIM_DENETIMI_2026-10-01.md).

Farmakoloji Diüretikler: `/pharmacology/#/diuretics`, etkileşimli nefron, altı ilaç sınıfı, kullanım/yan etki ve serum K⁺/idrar Ca²⁺/asit-baz karşılaştırması. Kaynak ve düzeltmeler bileşenin kaynak bölümünde.

Fizyoloji görselleri: Farmakoloji → Antiaritmikler altında ventriküler iyon akımları, kalsiyum döngüsü ve AV iletim; Hemodinami → Fizyoloji altında pompa eğrileri, P-V fazları/enerji ve Wiggers. Etkileşimli çizimler TR/EN destekler. Eğriler öğretim amaçlıdır; görsellerden ölçüm çıkarılmamıştır. [Görsel eşleştirmesi ve kaynaklar](research/PHYSIOLOGY_IMAGE_AUDIT.md). Doğrulama: `npm run test:physiology` ve çalışan Vite sunucusuna karşı `APP_URL=http://127.0.0.1:5189 npm run test:physiology-browser`.

Vazopressör / İnotrop: `/pharmacology/?lang=tr#/vasoactive`, üç hemodinamik profil, 10 ilaç hedefi, beş şok senaryosu, kaynak doz kartları ve perfüzyon izlemi. [Kaynak doğrulaması ve görsel düzeltmeleri](research/VASOACTIVE_MODULE_AUDIT.md). Testler: `npm run test:vasoactive` ve `npm run test:vasoactive-browser`.

### Canlı Wiggers

Hemodinami → **Canlı Wiggers**: özgün 3D atlas üzerinde LA, mitral kapak, LV, aort kapağı ve aorta kesiti; ortak saatle basınç renkleri, kapaklar ve canlı Wiggers diyagramı. [Model ve doğrulama](research/LIVE_WIGGERS.md). Test: `npm run test:live-wiggers`; tarayıcı: `APP_URL=http://127.0.0.1:5196 npm run test:live-wiggers-browser`.

### Cardi note transfer

Personal notes → **Send all notes to Cardi** opens `https://cardi.drtr.uk/transfer.html`.
Each nonempty section becomes a Cardi note; originals stay here. Success appears only
after Cardi confirms its local database transaction. Drive sync runs through Cardi.
Unchanged resends do not duplicate notes; changed content creates a new snapshot.
Both sites must deploy this change; Cardi must configure `VITE_CARDIA_ORIGIN` with
this site's exact origin and use the transfer page's nginx opener policy.
Local end-to-end test: Cardia at `http://127.0.0.1:5199`, Cardi at
`http://127.0.0.1:5205`, then `npm run test:notes-transfer`.
Production fixture check: build both projects, then `npm run test:notes-transfer-production`.
It serves both deployed origins from local build files and does not send live notes.

### Cardiac MR

`/cardiac-mr/` opens the independent Cardiac MR learning module, also linked from
main navigation and the welcome page. Turkish and English controls compare SAX,
2CH, 3CH and 4CH planning schematics and the purposes of cine bSSFP, LGE,
T1/T2 mapping, phase-contrast and perfusion sequences. Original schematics are
educational illustrations, not acquired MR images.

The first panel is a real cine viewer: five short-axis SSFP cine studies from the ACDC
training set, one per group (normal, dilated cardiomyopathy, hypertrophic cardiomyopathy,
previous myocardial infarction, abnormal right ventricle). It plays the cine, shows the slice
stack from base to apex and draws the expert ED/ES contours. LV and RV volumes, EF, LV mass,
ED wall thickness and per-slice systolic thickening are computed from those contours and
checked against the ACDC group definitions (`src/cardiac-mr/cmr-real-data.js`).

Real MR data: ACDC, MICCAI 2017 challenge ([CREATIS](https://www.creatis.insa-lyon.fr/Challenge/acdc/)),
CC BY-NC-SA 4.0, non-commercial scientific use only; Bernard O et al., IEEE Trans Med Imaging
2018;37(11):2514-2525, doi:10.1109/TMI.2018.2837502. `scripts/cmr/prepare-acdc-case.py` crops
each case around the heart and writes `public/cmr-data/<case>/` (cine as one lossy WebP
sheet, labels gzip, metadata). Run `node scripts/test-cardiac-mr-real.mjs`.
Source: [SCMR standardized CMR protocols (2020)](https://pmc.ncbi.nlm.nih.gov/articles/PMC7038611/).
Run `npm run test:cardiac-mr`; with Vite running, use
`APP_URL=http://127.0.0.1:5198 npm run test:cardiac-mr-browser`.

### Cardiac CT

`/ct/` opens the Cardiac CT studio. The first tab shows a real contrast-enhanced chest CT
(TAVI planning study) with axial, coronal and sagittal MPR, HU windows, thick-slab MIP and a
20-structure segmentation (heart chambers, myocardium, aorta, pulmonary artery, IVC, five lung
lobes, trachea, esophagus, liver, bones). The other tabs are schematic teaching models
(MPR/CPR and CT-FFR, CAD-RADS 2.0, TAVI and LAA planning, artifacts and calculators).

Real CT data: case s0019 of the TotalSegmentator dataset v1.0
([Zenodo 10.5281/zenodo.6802614](https://doi.org/10.5281/zenodo.6802614), CC BY 4.0);
Wasserthal J et al., Radiol Artif Intell 2023;5(5):e230024. `scripts/ct/prepare-totalseg-case.py`
crops the thorax and writes `public/ct-data/s0019/` (companded 8-bit HU, gzip). Run
`npm run test:ct`; with Vite running, `APP_URL=http://localhost:5173 npm run test:ct-browser`.


Pathophysiology diagrams offer zoom, pan and reset. Ringed handles on the PV and Starling plots change EDV directly; Laplace cavity and wall handles change radius and wall thickness. Handles support pointer, touch and arrow-key input and update the existing model controls. The experiment form and completion badges have been removed. Run `npm run test:visual-interaction-browser`.
