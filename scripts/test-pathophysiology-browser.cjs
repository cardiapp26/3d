const { chromium } = require(process.env.PLAYWRIGHT_MODULE || '/Users/yh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
const { startApp } = require('./lib/app-server.cjs');

(async () => {
  const app = await startApp();
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });

  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 950 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));

    console.log(`Navigating to ${app.url}/pathophysiology/?lang=tr ...`);
    await page.goto(`${app.url}/pathophysiology/?lang=tr`, { waitUntil: 'networkidle' });

    assert.equal(errors.length, 0, `Page errors: ${errors.join('; ')}`);

    // Verify Header modules order: Pathophysiology must be right after Anatomy
    const moduleLinks = await page.$$eval('.site-modules .site-module', (links) => links.map(l => l.getAttribute('data-site-link') || l.id));
    const anatIdx = moduleLinks.findIndex(id => id.includes('anatomy'));
    const pathoIdx = moduleLinks.findIndex(id => id.includes('pathophysiology'));
    assert.ok(anatIdx !== -1, 'Anatomy link must exist');
    assert.ok(pathoIdx !== -1, 'Pathophysiology link must exist');
    assert.equal(pathoIdx, anatIdx + 1, `Pathophysiology (${pathoIdx}) must be immediately next to Anatomy (${anatIdx})`);

    // Verify Active module tab
    const activeModule = await page.$eval('.site-module[aria-current="page"]', el => el.textContent.trim());
    assert.ok(activeModule.toLowerCase().includes('patofizyoloji') || activeModule.toLowerCase().includes('pathophysiology'), 'Active module should be Patofizyoloji');

    assert.equal(await page.locator('.side-rail-body .pathophys-sidebar').count(),1);
    await page.setViewportSize({ width:390,height:844 });
    await page.locator('.pathophys-workspace .pathophys-sidebar').waitFor();
    await page.setViewportSize({ width:1440,height:950 });
    await page.locator('.side-rail-body .pathophys-sidebar').waitFor();
    // Verify all stations are numbered in sidebar order.
    const stations = await page.$$eval('.pathophys-nav-item', els => els.map(e => e.textContent.replace(/\s+/g, ' ').trim()));
    assert.equal(stations.length, 24, `Should have 24 stations in nav, found: ${stations.length}`);
    assert.equal(await page.locator('.pathophys-nav-group').count(), 5, 'five station groups');
    assert.equal(await page.locator('[data-station]').first().getAttribute('data-station'), 'electrophys');
    assert.deepEqual(await page.locator('.nav-item-num').allTextContents(), Array.from({ length: 24 }, (_, i) => String(i + 1).padStart(2, '0')));
    await page.waitForSelector('[data-ep-film] svg');
    assert.equal(await page.locator('[data-pathophys-station-num]').textContent(), 'İSTASYON 01');

    // Flutter to AF: second station of the electrophysiology group.
    await page.click('[data-station="flutter-af"]');
    assert.equal(await page.locator('[data-pathophys-station-num]').textContent(), 'İSTASYON 02');
    assert.equal(await page.evaluate(() => location.hash), '#flutter-af');
    assert.ok(await page.locator('[data-avc-cell]').count() > 50, 'AV node cells render');
    await page.click('[data-avc-case="slowFlutter"]');
    assert.match(await page.locator('[data-avc-row="ventricular"]').textContent(), /150\/dk.*200\/dk/);

    // Open the PV loop.
    await page.click('[data-station="pv-loop"]');
    assert.ok(await page.$('.pathophys-pv-svg'), 'PV loop SVG should render');
    const efReadout = await page.$eval('[data-pv-out="ef"]', el => el.textContent.trim());
    assert.ok(efReadout.includes('%'), `EF readout should be percentage, got: ${efReadout}`);

    // Station 2: preload / afterload explorer (moved here from the catheter panel)
    await page.click('[data-station="loads"]');
    await page.waitForSelector('.pathophys-loads-lab .hemo-loads');
    assert.equal(Number(await page.getAttribute('[data-load-stress]', 'data-load-stress')), 15, 'baseline preload wall stress');
    await page.click('[data-load-mode="afterload"]');
    assert.equal(Number(await page.getAttribute('[data-load-stress]', 'data-load-stress')), 125, 'baseline afterload wall stress');

    await page.click('.station-topics [data-topic="systolic"]');
    await page.waitForSelector('.lvf-scenes svg');
    const sizes = await page.evaluate(() => [
      '.pathophys-header h2', '.lvf-head h3', '.lvf-intro'
    ].map(selector => getComputedStyle(document.querySelector(selector)).fontSize));
    assert.deepEqual(sizes, ['18px', '16px', '14px']);
    assert.ok(await page.locator('.pathophys-station-intro').isHidden());
    await page.click('.station-overview summary');
    assert.ok(await page.locator('.pathophys-station-intro').isVisible());
    await page.click('.station-overview summary');

    // Click Station 3: Starling & Laplace
    await page.click('[data-station="starling-laplace"]');
    await page.waitForTimeout(200);
    assert.ok(await page.$('.starling-svg'), 'Starling SVG should render');
    assert.ok(await page.$('.laplace-svg'), 'Laplace SVG should render');
    const topic = id => page.locator(`.station-topics [data-topic="${id}"]`).click();
    await topic('laplace');
    assert.ok(await page.locator('.starling-svg').isHidden());
    await page.click('[data-lap-preset="radius"]');
    assert.match(await page.locator('[data-laplace-comparison]').textContent(), /150 → 210 mmHg.*P, h sabit/);
    await page.click('[data-lap-preset="thickness"]');
    assert.match(await page.locator('[data-laplace-comparison]').textContent(), /150 → 100 mmHg.*P, r sabit/);
    await page.click('[data-lap-preset="eccentric"]');
    assert.equal(await page.locator('[data-laplace-slider="h"]').inputValue(), '0.75');
    assert.equal(await page.locator('[data-laplace-val="h"]').textContent(), '0.75 cm');

    // Click Station 3: Atherogenesis
    await page.click('[data-station="atherogenesis"]');
    await page.waitForTimeout(200);
    assert.ok(await page.$('.athero-stepper'), 'Atherogenesis stepper should render');
    assert.ok(await page.$('.athero-cum-svg polyline'), 'Cumulative LDL curve should render');
    await page.click('[data-mod-id="masld"]');
    await page.click('[data-statin-age="35"]');
    assert.equal(await page.locator('.athero-cum-svg polyline').count(), 2, 'treated and untreated LDL trajectories');
    await page.screenshot({ path: '/Users/yh/.gemini/antigravity/brain/65400f76-60ad-41ef-8e98-3578bd82623f/athero_screenshot.png' });

    // New source-based stations
    const shots = '/Users/yh/.gemini/antigravity/brain/65400f76-60ad-41ef-8e98-3578bd82623f';
    await page.click('[data-station="blood-pressure"]');
    const bp = page.locator('.bp-lab');
    assert.ok(await bp.locator('.bp-sim').isHidden());
    await topic('pulse');
    const wide=bp.locator('.bp-wide-pulse');
    await wide.locator('[data-at="0.6"]').click();
    for (const [i, gap] of [40,110,85,70].entries()) {
      await wide.locator(`[data-case="${i}"]`).click();
      assert.equal(await wide.locator('[data-gap]').textContent(), String(gap));
      assert.equal((await wide.locator('[data-direction]').textContent()).includes('geri kaçış'), i === 1);
    }
    await wide.locator('[data-at="0.16"]').click();
    assert.match(await wide.locator('[data-direction]').textContent(), /ileri akım/);
    await topic('narrow');
    const narrow=bp.locator('.bp-narrow');
    assert.ok(await wide.isHidden());
    for(const [i,gap] of [40,20,18,14].entries()){
      await narrow.locator(`[data-case="${i}"]`).click();
      await narrow.locator('[data-at="0.16"]').click();
      assert.equal(await narrow.locator('[data-gap]').textContent(),String(gap));
      assert.equal(await narrow.locator('[data-sac]').isVisible(),i===2);
      assert.equal(await narrow.locator('[data-dot]').getAttribute('cx'),i===1?'131':'95');
      await narrow.locator('[data-at="0.6"]').click();
      assert.equal(await narrow.locator('[data-stream]').getAttribute('d'),'');
    }
    await topic('paradox');
    const paradox=bp.locator('.bp-paradox');
    await paradox.locator('[data-position="0"]').click();
    const septum=paradox.locator('[data-septum]');
    const reference=await septum.getAttribute('d');
    assert.match(await paradox.locator('[data-current]').textContent(), /102 mmHg/);
    await paradox.locator('[data-position="3"]').click();
    assert.notEqual(await septum.getAttribute('d'),reference);
    assert.equal(await paradox.locator('[data-ref]').getAttribute('d'),reference);
    assert.match(await paradox.locator('[data-current]').textContent(), /84 mmHg/);
    assert.match(await paradox.locator('[data-drop]').textContent(), /= 18 mmHg/);
    await paradox.locator('[data-mode-pp="normal"]').click();
    assert.match(await paradox.locator('[data-drop]').textContent(), /= 5 mmHg/);
    await paradox.locator('[data-run]').click();
    await page.waitForFunction(()=>document.querySelector('[data-breath]').value!=='3');
    await topic('cuff');
    assert.ok(await bp.locator('.bp-organs').isHidden());
    assert.equal(await bp.locator('[data-bp]').innerText(), '120 / 80 mmHg');
    await bp.locator('[data-sound]').click();
    assert.equal(await bp.locator('[data-sound]').getAttribute('aria-pressed'), 'true');
    for (let i=0; i<=5; i++) {
      const btn = bp.locator(`[data-jump="${i}"]`);
      await btn.click();
      assert.equal(await btn.getAttribute('aria-pressed'), 'true');
    }
    await bp.locator('[data-auto]').click();
    await page.waitForFunction(() => Number(document.querySelector('[data-cuff]').textContent)<132);
    await bp.locator('[data-auto]').click();
    await topic('regulation');
    assert.ok(await bp.locator('.bp-regulation').isVisible());
    await topic('organs');
    const targets = [['ace'],['at1'],['calcium'],['ncc'],['heart','kidney'],['mr']];
    for (let i=0; i<6; i++) {
      await bp.locator(`[data-drug="${i}"]`).click();
      assert.deepEqual(await bp.locator('[data-mode="block"]').evaluateAll(nodes=>nodes.map(n=>n.dataset.node)), targets[i]);
      assert.equal(await bp.locator("svg [data-heart]").count(),1);
      assert.ok(parseInt(await bp.locator('[data-bp]').innerText()) < 120);
      assert.equal(await bp.locator('[data-effect] .bp-columns>div').count(),2);
    }
    await page.waitForFunction(()=>document.querySelector('[data-live]').textContent==='103/68',{timeout:6000});
    await bp.locator('[data-motion-bp]').click();
    assert.equal(await bp.locator('[data-node="pressure"]').evaluate(n=>getComputedStyle(n).animationPlayState),'paused');
    await bp.locator('[data-drug="-1"]').click();
    assert.equal(await bp.locator('[data-mode="block"]').count(),0);
    await page.click('[data-station="hypertension-vascular"]');
    const raas = page.locator('[data-salt-raas-lab]');
    await raas.locator('[data-raas-step="0"]').click();
    assert.match(await raas.locator('[data-salt-delta]').textContent(), / = \+/);
    await raas.locator('[data-raas-step="2"]').click();
    assert.match(await raas.locator('[data-raas-value="raas"]').textContent(), /düşük/);
    await raas.locator('[data-raas-step="4"]').click();
    assert.match(await raas.locator('[data-raas-value="output"]').textContent(), /yüksek/);
    assert.match(await raas.locator('[data-raas-value="pressure"]').textContent(), /yaklaşır/);
    await raas.locator('[data-raas-scenario="low"]').click();
    await raas.locator('[data-raas-step="0"]').click();
    assert.match(await raas.locator('[data-salt-delta]').textContent(), / = -/);
    await raas.locator('[data-raas-step="2"]').click();
    assert.match(await raas.locator('[data-raas-value="raas"]').textContent(), /yüksek/);
    await raas.locator('[data-raas-scrub]').press('End');
    assert.equal(await raas.getAttribute('data-raas-stage'), '4');
    assert.match(await raas.locator('[data-salt-delta]').textContent(), / = 0$/);
    assert.match(await raas.locator('[data-raas-value="output"]').textContent(), /düşük/);
    await page.locator('[data-pathophys-lang="en"]').click();
    assert.equal(await raas.getAttribute('data-raas-stage'), '4', 'language retains salt stage');
    assert.match(await raas.locator('[data-raas-title]').textContent(), /lower intake/);
    await page.locator('[data-pathophys-lang="tr"]').click();
    assert.equal(await page.locator('.htn-svg').count(),0);
    await topic('pwv');
    assert.equal(await raas.count(),0);
    await page.waitForSelector('.htn-svg');
    const bpBefore = await page.locator('.pathophys-htn-lab .readout-value').first().textContent();
    await page.click('[data-htn-drug="baxdrostat"]');
    assert.notEqual(await page.locator('.pathophys-htn-lab .readout-value').first().textContent(), bpBefore, 'drug lowers central BP');
    await page.screenshot({ path: `${shots}/htn_screenshot.png` });

    // Vessel wall stresses (Laplace + Hagen-Poiseuille) under the vascular station
    await topic('wall');
    assert.equal(await page.locator('.htn-svg').count(),0);
    await page.waitForSelector('[data-vessel-wall-lab] [data-vw-hoop]');
    const toggleVw = page.locator('[data-vw-toggle]');
    if ((await toggleVw.getAttribute('aria-pressed')) !== 'true') await toggleVw.click();
    await page.locator('[data-vw-card="shear"]').scrollIntoViewIfNeeded();
    const rbcBefore = await page.locator('.vw-rbc').first().getAttribute('cx');
    await page.waitForTimeout(400);
    assert.notEqual(await page.locator('.vw-rbc').first().getAttribute('cx'), rbcBefore, 'red cells move with the flow');
    assert.equal(await page.locator('[data-vw-shear-zone]').getAttribute('data-zone'), 'protective', 'coronary laminar shear is protective');
    await page.click('[data-vw-preset="shear.bifurcation"]');
    assert.equal(await page.locator('[data-vw-shear-zone]').getAttribute('data-zone'), 'low', 'bifurcation outer wall is atheroprone');
    await page.click('[data-vw-preset="shear.stenosis"]');
    assert.equal(await page.locator('[data-vw-shear-zone]').getAttribute('data-zone'), 'high', 'stenosis throat has very high shear');
    const hoopBefore = await page.locator('[data-vw-bar="hoop"] em').textContent();
    await page.click('[data-vw-preset="lap.htn"]');
    assert.notEqual(await page.locator('[data-vw-bar="hoop"] em').textContent(), hoopBefore, 'hypertension raises hoop stress');
    await page.locator('[data-vw-input="aorta.diameter"]').fill('56');
    assert.equal(await page.locator('[data-vw-aorta-zone]').getAttribute('data-zone'), 'surgery', '56 mm crosses the surgical threshold');

    await page.click('[data-station="pah-rv"]');
    await page.waitForSelector('.pah-svg');
    await page.click('[data-pah-toggle="sota"]');
    await page.screenshot({ path: `${shots}/pah_screenshot.png` });

    await page.click('[data-station="myocardial-ckm"]');
    await page.waitForSelector('.ckm-svg');
    for (const m of ['ckm', 'lymphatic', 'takotsubo']) { await page.click(`[data-ckm-mode="${m}"]`); await page.waitForSelector('.ckm-svg'); }
    await page.screenshot({ path: `${shots}/ckm_screenshot.png` });

    await page.click('[data-station="achd-shunts"]');
    await page.waitForSelector('.achd-svg');
    await page.click('[data-achd-preset="eisen"]');
    assert.match(await page.locator('.achd-svg').textContent(), /Eisenmenger/, 'Eisenmenger reversal shown');
    await page.screenshot({ path: `${shots}/achd_screenshot.png` });

    await page.click('[data-station="valvular-heart-disease"]');
    const valveExam=page.locator('.valve-exam');
    await valveExam.locator('[data-listen]').click();
    await page.waitForSelector('.valve-exam [data-listen]:has-text("Sesi kapat")');
    for(const sign of ['murmur','apex','corrigan','quincke']){
      await topic(sign);
      await valveExam.locator('[data-time=".18"]').click();
      const movement=()=>valveExam.locator('[data-motion]').evaluate(node=>node.outerHTML);
      const systole=await movement();
      await valveExam.locator('[data-time=".43"]').click();
      assert.notEqual(await movement(),systole);
      await valveExam.locator('[data-condition="normal"]').click();
      assert.equal(await valveExam.locator('[data-condition="normal"]').getAttribute('aria-pressed'),'true');
    }
    for(const lesion of ['as','ms','mr','mvp','ts','tr','ps','pr']){
      await topic(lesion);
      assert.equal(await valveExam.locator('.ve-course>div').count(),3);
      const trace=()=>valveExam.locator('.ve-stage path[stroke="#83efd0"]').getAttribute('d');
      const rest=await trace();
      if(await valveExam.locator('[data-maneuver]').count()){
        await valveExam.locator('[data-maneuver]').click();
        assert.notEqual(await trace(),rest);
      }
      await valveExam.locator('[data-condition="normal"]').click();
      assert.notEqual(await trace(),rest);
    }
    await page.click('[data-station="pulse"]');
    const pulsePanel=page.locator('.pulse-demo');
    for(const id of ['regular','tardus','collapsing','alternans','bigeminy','irregular','respiratory','bisferiens','dicrotic']){
      await topic(id);
      assert.equal(await pulsePanel.count(),1);
      await pulsePanel.locator('[data-rate="0.25"]').click();
      await pulsePanel.locator('[data-scrub]').press('Home');
      await pulsePanel.locator('[data-next]').click();
      assert.ok(Number(await pulsePanel.locator('[data-radius]').getAttribute('r'))>26);
      if(id==='bisferiens'||id==='dicrotic'){
        await pulsePanel.locator('[data-next]').click();
        assert.equal(Number(await pulsePanel.locator('[data-scrub]').inputValue()),id==='bisferiens' ? .3 : .55);
      }
    }
    await page.click('[data-pathophys-lang="en"]');
    assert.equal(await pulsePanel.locator('h3').innerText(),'Dicrotic pulse');
    await pulsePanel.locator('[data-toggle]').click();
    await page.waitForFunction(()=>Number(document.querySelector('.pulse-demo [data-scrub]').value)>.55);
    await page.click('[data-pathophys-lang="tr"]');
    await page.click('[data-station="mi-ecg"]');
    const mi=page.locator('.mi-view');
    await mi.locator('[data-phase="2"]').click();
    await mi.locator('.mi-atlas [data-ready=true] canvas').waitFor();
    assert.equal(await mi.locator('.mi-atlas').getAttribute('data-vessel'),'d1');
    assert.equal(await mi.locator('.mi-paper > svg').count(),12);
    for(const lead of ['I','aVL','V2'])assert.match(await mi.locator('.mi-paper [data-ecg="'+lead+'"]').textContent(),/↑/);
    assert.match(await mi.locator('.mi-pair').textContent(),/III.*↓.*−III.*↑/s);
    for(const id of ['inferior','inferolateral','anterior']){
      await topic(id);
      for(let j=0;j<5;j++){
        await mi.locator('[data-phase="'+j+'"]').click();
        assert.equal(await mi.locator('.mi-atlas').getAttribute('data-stage'),String(j));
        assert.equal(await mi.locator('[d*="NaN"]').count(),0);
      }
      await mi.locator('input').fill('90');
      assert.equal(await mi.locator('label output').textContent(),'90°');
    }
    await topic('rca-lcx');
    const pairST=key=>mi.locator(`[data-pair="${key}"] [data-lead]`).evaluateAll(rows=>rows.map(r=>[r.dataset.lead,Number(r.dataset.st)]));
    for(const [key,strongest] of [['RCA','III'],['LCx','II']]){
      const rows=await pairST(key);
      assert.deepEqual(rows.map(r=>r[0]),['aVL','I','−aVR','II','aVF','III']);
      assert.equal([...rows].sort((a,b)=>b[1]-a[1])[0][0],strongest);
    }
    assert.equal(await mi.locator('[data-mirror-trace]').count(),0);
    await mi.locator('[data-mirror-toggle]').click();
    assert.equal(await mi.locator('[data-lead="aVL"] [data-mirror-trace]').count(),3);
    for(const [angle,text] of [['130',/RCA lehine/],['90',/ayırt ettirmez/],['50',/LCx lehine/]]){
      await mi.locator('input').fill(angle);
      assert.match(await mi.locator('[data-pair="free"] p').innerText(),text);
    }
    assert.equal(await mi.locator('[d*="NaN"]').count(),0);
    await topic('coronary-map');
    const selectCor = (key,value)=>mi.locator(`[data-action="${key}"][value="${value}"]`).click();
    for(const [idx,lead] of ['V3','III','V6'].entries()){
      await selectCor('vessel',idx);
      assert.match(await mi.locator(`[data-ecg="${lead}"]`).textContent(),/↑/);
    }
    for(const prox of [0,1])for(const inf of [0,1]){
      await selectCor('proximal',prox);
      await selectCor('inferior',inf);
      const ecg=await mi.locator('.mi-paper').innerHTML();
      await selectCor('level',prox+inf);
      assert.equal(await mi.locator('.mi-paper').innerHTML(),ecg);
      assert.match(await mi.locator('[data-ecg="V2"]').textContent(),/↓/);
    }
    await mi.locator('[data-action=baseline]').click();
    assert.doesNotMatch(await mi.locator('.mi-paper').textContent(),/↑|↓/);
    await topic('chest');
    assert.equal(await mi.locator('[data-chest]').count(),9);
    await mi.locator('[data-step="1"]').click();
    assert.equal(await mi.locator('[data-chest]').count(),6);
    await topic('serial');
    await mi.locator('[data-step="1"]').click();
    assert.equal(await mi.locator('.ec-serial svg').count(),3);
    await topic('quiz');
    for(let q=0;q<6;q++){
      await mi.locator('[data-answer="0"]').click();
      assert.equal(await mi.locator('[data-answer]:disabled').count(),6);
      await mi.locator('[data-next]').click();
    }
    assert.match(await mi.locator('h3').innerText(),/1\/6/);
    await page.click('[data-station="electrophys"]');
    await topic('sinus');
    const sinusView=page.locator('.sinus-view');
    await sinusView.locator('.rl-stage[data-ready=true]').waitFor();
    assert.equal(await sinusView.locator('[data-sinus-lead]').count(),12);
    const framesSinus=new Set();
    for(const phase of ['P','PR','QRS','ST','T','TP']){
      await sinusView.getByRole('button',{name:phase,exact:true}).click();
      await sinusView.locator('.sinus-steps [aria-pressed=true]').filter({hasText:new RegExp('^'+phase+'$')}).waitFor();
      const active=['P','QRS','T'].includes(phase);
      assert.equal(await sinusView.locator('[data-frontal-arrow]').getAttribute('visibility'),active?'visible':'hidden');
      if(active)framesSinus.add((await sinusView.locator('canvas').screenshot()).toString('base64'));
    }
    assert.equal(framesSinus.size,3);
    await sinusView.locator('[data-sinus-lead="V1"]').click();
    assert.equal(await sinusView.locator('[data-pole] text').textContent(),'V1 +');
    await topic('wenckebach');
    await page.locator('.ec-study [data-step="3"]').click();
    assert.match(await page.locator('.ec-study .mi-reason').innerText(),/QRS/);
    await topic("ep");
    await page.click('[data-station="atrial-rhythms"]');
    await topic('pac');
    const pac=page.locator('.wave-lesson');
    await pac.locator('[data-ready=true] canvas').waitFor();
    for (const [i,site] of ['raa','rspv','septum','ripv','lspv','lipv','laa','crista','csos'].entries()) {
      await pac.locator('[data-index="'+i+'"]').click();
      await pac.locator('[data-at="'+site+'"]').waitFor();
      assert.equal(await pac.locator('.wave-grid [data-lead]').count(),12);
      assert.equal(await pac.locator('[data-axis]').count(),12);
      if(site==='septum'){
        await pac.locator('[data-axis="V1"]').click();
        assert.equal(await pac.locator('.lv-detail button').count(),2);
        for(const [i,sign] of ['↓','↑'].entries()){
          await pac.locator('.lv-detail button').nth(i).click();
          assert.ok((await pac.locator('.lv-detail span').innerText()).includes(sign));
          assert.equal(await pac.locator('[data-pole] text').textContent(),'V1 +');
        }
      }
      await pac.locator('input').fill('55');
      assert.equal(await pac.locator('[data-pac-progress]').getAttribute('width'),'50');
      assert.equal(await pac.locator('[data-ms]').innerText(),'55 ms');
      assert.equal(await pac.locator('[data-wave]').getAttribute('transform'),'translate(230 0)');
    }
    // Test Classic Pathophysiology Stations
    await page.click('[data-station="ischemic-cascade"]');
    await page.waitForSelector('.mvo2-scale-svg');
    assert.ok(await page.$('.cascade-stepper'), 'Ischemic cascade stepper should render');
    await page.click('[data-workload="heavy"]');
    await page.screenshot({ path: `${shots}/ischemia_screenshot.png` });
    const tabs = page.locator('.station-topics button');
    await tabs.last().click();
    assert.equal(await page.locator('.stemi-rows canvas').count(), 5);
    await page.locator('[data-mi="acute"]').click();
    assert.equal(await page.locator('.stemi-sequence.is-playing').count(), 0);
    await page.locator('.stemi-sequence header button').click();
    await page.waitForSelector('[data-mi="subacute"][aria-pressed="true"]', {timeout:10000});
    await page.locator('.stemi-sequence header button').click();
    await tabs.first().click();
    assert.ok(await page.locator('.mvo2-scale-svg').isVisible());

    await page.click('[data-station="heart-failure"]');
    await topic('remodeling');
    await page.waitForSelector('.starling-curve-svg');
    assert.ok(await page.$('.geom-svg'), 'Heart failure geometry should render');
    await page.click('[data-phenotype="hcm"]');
    await page.screenshot({ path: `${shots}/hf_screenshot.png` });

    await page.click('[data-station="pericardial"]');
    await page.waitForSelector('.pericardial-pv-svg');
    assert.ok(await page.$('.septal-shift-svg'), 'Pericardial septal shift should render');
    await page.click('[data-disorder="constriction"]');
    await page.screenshot({ path: `${shots}/pericardial_screenshot.png` });

    assert.equal(errors.length, 0, `Page errors after new stations: ${errors.join('; ')}`);

    // Click Station 4: Electrophysiology
    await page.click('[data-station="electrophys"]');
    await page.waitForTimeout(200);
    assert.ok(await page.$('.ep-svg, .pathophys-ep-svg'), 'Electrophysiology SVG should render');

    // Click Station 5: Forrester
    await page.click('[data-station="forrester"]');
    await page.waitForTimeout(200);
    assert.ok(await page.$('.forrester-svg'), 'Forrester SVG should render');
    const quadBadge = await page.$eval('.quadrant-badge', el => el.textContent.trim());
    assert.ok(quadBadge.includes('Kuadran') || quadBadge.includes('Quadrant'), 'Quadrant badge should be present');
    await page.screenshot({ path: '/Users/yh/.gemini/antigravity/brain/65400f76-60ad-41ef-8e98-3578bd82623f/forrester_screenshot.png' });

    // Click Station 6: Valvular
    await page.click('[data-station="valvular"]');
    await page.waitForTimeout(200);
    assert.ok(await page.$('.valvular-svg'), 'Valvular SVG should render');
    await page.screenshot({ path: '/Users/yh/.gemini/antigravity/brain/65400f76-60ad-41ef-8e98-3578bd82623f/valvular_screenshot.png' });

    await topic('regurgitation');
    assert.ok(await page.locator('.rg-lab').isVisible());
    await topic('emergencies');
    assert.ok(await page.locator('.avh-lab').isVisible());
    assert.equal(await page.locator('.rg-lab').count(),0);

    // Test Language switch to EN
    await page.click('[data-pathophys-lang="en"]');
    await page.waitForTimeout(250);
    const enStationTitle = await page.$eval('[data-pathophys-station-title]', el => el.textContent.trim());
    assert.ok(enStationTitle.includes('Valvular') || enStationTitle.includes('Pressure'), `EN title expected, got: ${enStationTitle}`);

    // Test Language switch back to TR
    await page.click('[data-pathophys-lang="tr"]');
    await page.waitForTimeout(250);
    const trStationTitle = await page.$eval('[data-pathophys-station-title]', el => el.textContent.trim());
    assert.ok(trStationTitle.includes('Kapak') || trStationTitle.includes('Gradyan'), `TR title expected, got: ${trStationTitle}`);

    // Switch back to the PV loop and take screenshot.
    await page.click('[data-station="pv-loop"]');
    await page.waitForTimeout(250);
    const screenshotPath = '/Users/yh/.gemini/antigravity/brain/65400f76-60ad-41ef-8e98-3578bd82623f/pathophysiology_screenshot.png';
    await page.screenshot({ path: screenshotPath, fullPage: false });
    console.log(`Saved screenshot to ${screenshotPath}`);

    console.log('PASS: Pathophysiology browser verification completed successfully.');
  } finally {
    await browser.close();
    await app.close();
  }
})();
