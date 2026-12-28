import heart from './assets/conduction-heart.webp';

const ramp=(u,start,end)=>Math.max(0,Math.min(1,(u-start)/(end-start)));
const label=(x,y,value)=>`<text x="${x}" y="${y}" text-anchor="middle">${value}</text>`;
const dot=(x,y,r,color)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const gold='#ffcc78',mint='#87f2ce',red='#ff8179',blue='#70c8f1';
const line=(d,color,w)=>`<path d="${d}" stroke="${color}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
const cross=(x,y)=>line(`M${x-12} ${y-12}l24 24m-24 0l24 -24`,red,6);

function cough(t,on){
  return {
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC4112303/',
    steps:on?[t('ACE inhibe olur','ACE is inhibited'),t('Bradikinin ve P maddesi daha az yıkılır','Less bradykinin and substance P are degraded'),t('Vagal duyu lifleri duyarlılaşabilir','Vagal sensory fibers may become sensitized'),t('Kuru öksürük tetiklenebilir','Dry cough can be triggered')]:
      [t('ACE aktif','ACE active'),t('Peptitler yıkılır','Peptides are degraded'),t('Daha az duyusal uyarı','Less sensory stimulation'),t('Öksürük eşiği korunur','Cough threshold maintained')],
    note:t('ACE (kininaz II), anjiyotensin I dönüşümü yanında bradikinin ve P maddesinin yıkımına katılır. Hava yolu duyu liflerinin duyarlılaşması olası mekanizmalardan biridir. Her hastada öksürük gelişmez.','ACE (kininase II) participates in both angiotensin I conversion and peptide degradation. Sensitization of airway nerves is one proposed mechanism. Not everyone develops cough.'),
    art:u=>{
      const signal=ramp(u,.5,.85);
      return label(155,30,t('Hava yolu mukozası','Airway mucosa'))+label(473,30,t('Vagal duyu lifi','Vagal sensory fiber'))+
        repeat(17,i=>`<rect x="${12+i*34}" y="198" width="32" height="65" rx="10" fill="#c67d70"/>`+dot(28+i*34,243,7,'#854659')+line(`M${20+i*34} 197l-5 -15m16 15l-5 -15`,'#f2c4ab',3))+
        line('M571 230Q475 210 412 167L368 135M412 167L411 104M390 151L348 165',gold,6)+
        dot(177,145,32,'#357871')+label(177,150,'ACE')+(on?cross(177,145):'')+
        repeat(14,i=>{const f=(i*.13+u*.9)%1;return dot(32+f*(on?360:149),73+25*Math.sin(i*7+u*9)+f*52,on?6:6*(1-f),i%2?mint:blue)})+
        (on&&signal?dot(411+160*signal,166+63*signal,8,gold):'')+
        (on&&u>.75?repeat(3,i=>line(`M${457+i*28} 80q${15+10*Math.sin(55*u)} 24 0 48`,gold,4)):'')+
        label(300,293,t('Yeşil · Bradikinin      Mavi · P maddesi','Green · Bradykinin      Blue · Substance P'));
    }
  };
}

function nitrate(t,on){
  return {
    source:'https://www.ncbi.nlm.nih.gov/books/NBK482382/',
    steps:on?[t('Nitrogliserin · NO','Nitroglycerin · NO'),'sGC ↑ → cGMP ↑',t('Venöz kapasite artar','Venous capacitance rises'),t('Venöz dönüş ve ön yük azalır','Venous return and preload fall')]:
      [t('Başlangıç','Baseline'),t('Düz kas tonusu','Smooth muscle tone'),t('Venöz kapasite','Venous capacitance'),t('Kalbe dönüş','Venous return')],
    note:t('Perlinganit (nitrogliserin) NO aracılığıyla çözünür guanilat siklazı uyarır. cGMP artışı damar düz kasını gevşetir. Özellikle venlerde kan depolanması artar. Sol ventrikül doluş basıncı ve duvar gerilimi azalabilir.','Perlinganit (nitroglycerin) stimulates soluble guanylate cyclase via NO. Rising cGMP relaxes vascular smooth muscle. Venous pooling increases, which can lower LV filling pressure and wall stress.'),
    art:u=>{
      const k=on?ramp(u,.3,.77):0,r=27+32*k;
      return label(199,32,t('Venöz kan deposu','Venous reservoir'))+label(490,32,t('Kalp','Heart'))+
        line('M26 155H452','#508daf',48)+line('M80 155H300','#71c8e0',2*r+12)+line('M80 155H300','#245884',2*r)+
        repeat(26,i=>dot(69+(i*83+u*195)%240,155+Math.sin(i*7+u*4)*r*.74,6,'#f29489'))+
        repeat(5,i=>dot(348+((u*340+i*23)%108),155,i<5-3*k?6:0,red))+
        `<image href="${heart}" x="390" y="45" width="184" height="224"/>`+
        label(184,268,on?'NO → sGC → cGMP ↑':t('Bazal tonus','Resting tone'))+label(474,283,k>.8?t('Ön yük ↓','Preload ↓'):t('Ön yük','Preload'));
    }
  };
}

function heparin(t,on,short){
  return {
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC5531654/',
    steps:on?[t('Pentasakkarit AT’ye bağlanır','Pentasaccharide binds AT'),t('Antitrombin etkinleşir','Antithrombin activates'),t('Xa inhibisyonu hızlanır','Xa inhibition accelerates'),short?t('Kısa zincir IIa’ya erişemez','Short chain cannot bridge IIa'):t('Uzun zincir IIa’yı da bağlar','Long chain also binds IIa')]:
      [t('Heparin yok','No heparin'),t('Bazal antitrombin','Basal antithrombin'),t('Xa aktif','Xa active'),t('Trombin fibrin oluşumunu sağlar','Thrombin promotes fibrin formation')],
    note:t('AT = antitrombin. Xa inhibisyonu için AT’ye bağlanan beşli dizi yeterlidir. Trombin (IIa) için aynı zincirin iki proteine köprü kurması gerekir (en az 18 şeker). DMAH farklı uzunluklarda zincirler içerir. Anti-Xa etkisi baskındır, anti-IIa etkisi sıfır değildir.','AT = antithrombin. The AT-binding pentasaccharide suffices for Xa inhibition. Thrombin (IIa) requires a bridge of at least 18 sugars. LMWH is a mixture of chain lengths with stronger anti-Xa than anti-IIa activity.'),
    art:u=>[0,1].map(row=>{
      const y=88+row*143,bridge=row&&!short,canBind=on&&(!row||bridge);
      const k=canBind?ramp(u,row ? .64:.36,row ? .87:.63):0;
      const x=446-206*k;
      return label(63,y+5,row?'Anti-IIa':'Anti-Xa')+
        (on?repeat(short?11:21,i=>dot(112+i*16,y+82-45*ramp(u,0,.28),7,i>=2&&i<7?gold:blue)):'')+
        dot(176,y,34,on&&u>.24?'#267c68':'#53646e')+label(176,y+5,'AT')+
        dot(x,y,30,'#943b52')+label(x,y+5,row?'IIa':'Xa')+(k===1?cross(x,y):'')+
        (bridge&&on?line(`M${x} ${y+30}v7`,gold,4):'')+
        label(504,y-32,k===1?t('İnhibe','Inhibited'):t('Aktif','Active'));
    }).join('')
  };
}

function platelets(t,on,id){
  const asa=id==='asa',fab=id==='abciximab';
  return {
    source:asa?'https://www.ncbi.nlm.nih.gov/books/NBK261078/':'https://pmc.ncbi.nlm.nih.gov/articles/PMC6906352/',
    steps:!on?['COX-1 → TXA₂',t('Trombosit aktivasyonu','Platelet activation'),'GP IIb/IIIa',t('Fibrinojen köprüsü','Fibrinogen bridge')]:
      asa?[t('COX-1 asetillenir','COX-1 acetylation'),'TXA₂ ↓',t('Aktivasyon azalır','Activation reduced'),t('Agregasyon azalır','Aggregation reduced')]:
      [t('Trombosit aktivasyonu','Platelet activation'),fab?'Abciximab · Fab':t('Tirofiban · Küçük molekül','Tirofiban · Small molecule'),t('GP IIb/IIIa bloke','GP IIb/IIIa blocked'),t('Fibrinojen bağlanamaz','Fibrinogen binding inhibited')],
    note:asa?t('Aspirin trombosit COX-1 enzimini geri dönüşümsüz asetiller. Tromboksan A₂ üretimi azalır. Diğer aktivasyon yolları çalışabilir. GP IIb/IIIa doğrudan bloke edilmez.','Aspirin irreversibly acetylates platelet COX-1. Thromboxane A₂ production falls. Other activation pathways remain available. It does not directly block GP IIb/IIIa.'):
      t('Fibrinojen iki aktif trombositin αIIbβ3 reseptörlerini bağlar. ','Fibrinogen links αIIbβ3 receptors on activated platelets. ')+(fab?t('Abciximab bir antikorun Fab parçasıdır. Reseptöre bağlanarak köprü oluşumunu engeller.','Abciximab is an antibody Fab fragment that binds the receptor to prevent bridging.'):t('Tirofiban bağlanma bölgesini geri dönüşümlü olarak işgal eden küçük bir moleküldür.','Tirofiban is a small molecule that reversibly occupies the binding site.')),
    art:u=>{
      const inhibited=asa&&on;
      const tx=inhibited?1-.9*ramp(u,.25,.48):1;
      const activation=inhibited ? .15*ramp(u,.5,.72):ramp(u,.05,.4);
      const down=ramp(u,.45,.8);
      const y=52+down*(on?43:103);
      return label(300,23,t('Fibrinojen','Fibrinogen'))+
        [1,-1].map(s=>{
          const x=300-160*s,tip=x+87*s;
          return `<ellipse cx="${x}" cy="155" rx="83" ry="62" fill="#83506a" stroke="#ecabb5" stroke-width="3"/>`+
            label(x,141,'COX-1')+label(x,176,tx<1?'TXA₂ ↓':'TXA₂')+
            (inhibited?dot(x-56+13*ramp(u,0,.18),135,8,red):'')+
            (inhibited&&u>=.18?cross(x+44,135):'')+
            repeat(7,i=>dot(x-36+i*12,194,4*tx,gold))+
            line(`M${tip-s*12} 155h${s*18}l${s*14*activation} -14M${tip+s*6} 155l${s*14*activation} 14`,mint,7)+
            (on&&!asa?dot(tip+s*18,70+85*ramp(u,.2,.45),fab?16:8,red):'')+
            label(x,246,t('Trombosit','Platelet'));
        }).join('')+
        line(`M247 ${y}H353`,gold,6)+dot(247,y,9,gold)+dot(353,y,9,gold)+label(300,204,'αIIbβ3')+
        label(300,283,on?(asa?'ASA → COX-1':fab?'Fab · Abciximab':'Tirofiban'):t('İlaçsız','Baseline'));
    }
  };
}

export function drugMechanism(el,id,t,on,reversal){
  const models={
    warfarin, dabigatran:directInhibitor, rivaroxaban:directInhibitor, apixaban:directInhibitor,
    clopidogrel:p2y12, prasugrel:p2y12, ticagrelor:p2y12,
    ace:()=>cough(t,on), gtn:()=>nitrate(t,on),
    ufh:()=>heparin(t,on,false), lmwh:()=>heparin(t,on,true),
    asa:()=>platelets(t,on,id), tirofiban:()=>platelets(t,on,id), abciximab:()=>platelets(t,on,id)
  };
  const model=reversal?reversalModel(id,t,reversal):models[id](id,t,on);
  el.innerHTML=`<div class="dm-dark"><svg viewBox="0 0 600 320" aria-hidden="true"></svg></div>
    <div class="dm-cards">${model.steps.map((v,i)=>`<div><b>${i+1}</b> · ${v}</div>`).join('')}</div>
    <p class="dm-info">${model.note}${model.warning||''}</p><a href="${model.source}">${t('Mekanizma kaynağı','Mechanism reference')}</a>`;
  const scene=el.querySelector('svg'),cards=el.querySelectorAll('.dm-cards>div');
  return u=>{
    scene.innerHTML=model.art(u);
    cards.forEach((card,i)=>card.style.background=i===Math.floor(u*4)?'#cbefdc':'white');
  };
}

function p2y12(id,t,on){
  const direct=id==='ticagrelor',clop=id==='clopidogrel';
  const route=direct?t('Tikagrelor · doğrudan aktif','Ticagrelor · directly active'):
    clop?'CYP → CYP (CYP2C19)':t('Esteraz → CYP','Esterase → CYP');
  const binding=direct?t('Geri dönüşümlü','Reversible'):t('Geri dönüşümsüz','Irreversible');
  return {
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC11267341/',
    steps:on?[route,binding+' · P2Y₁₂',t('ADP sinyali zayıflar','ADP signaling weakens'),t('Agregasyon azalır','Aggregation falls')]:
      [t('ADP salınır','ADP released'),t('ADP, P2Y₁₂’ye bağlanır','ADP binds P2Y₁₂'),t('αIIbβ3 aktivasyonu artar','αIIbβ3 activation rises'),t('Fibrinojen köprü kurar','Fibrinogen bridges platelets')],
    note:(on?(direct?t('Tikagrelor aktivasyon gerektirmez. ADP’den farklı bir bölgeye bağlanır ve reseptörden ayrılabilir.','Ticagrelor needs no activation. It binds at a site distinct from ADP and can dissociate.'):
      clop?t('Klopidogrel iki oksidasyon basamağıyla etkinleşir. CYP2C19 işlevi azaldığında daha az aktif metabolit oluşabilir.','Clopidogrel needs two oxidation steps. Reduced CYP2C19 function can decrease active metabolite formation.'):
      t('Prasugrel önce esterazlarla hidrolize olur. Ardından tek CYP oksidasyonu aktif metaboliti oluşturur.','Esterases hydrolyze prasugrel before a single CYP oxidation produces its active metabolite.'))+' ':'')+
      t('P2Y₁₂, ADP’nin başlattığı trombosit yanıtını güçlendirir. Bu yolu engellemek GP IIb/IIIa aktivasyonunu azaltır. Diğer aktivasyon yolları çalışabilir. Süreler temsilidir.','P2Y₁₂ amplifies the platelet response to ADP. Blocking this pathway reduces GP IIb/IIIa activation. Other pathways remain available. Timing is illustrative.'),
    art:u=>{
      const stage=direct?2:Math.min(2,Math.floor(u*8.34));
      const species=[t('Ön ilaç','Prodrug'),t('Ara ürün','Intermediate'),t('Aktif metabolit','Active metabolite')];
      const bind=ramp(u,.24,.45),release=direct?ramp(u,.88,1):0;
      const active=on?0:ramp(u,.5,.7),bridge=ramp(u,.68,.91);
      const adp=on&&!direct?bind*(1-ramp(u,.5,.72)):bind;
      const y=on?133-17*bridge:133+45*bridge;
      return label(300,24,on?route:t('İlaçsız','Baseline'))+
        [146,490].map(x=>`<ellipse cx="${x}" cy="192" rx="101" ry="75" fill="#763e59" stroke="#eda3ae" stroke-width="4"/>`+label(x,231,t('Trombosit','Platelet'))).join('')+
        line('M95 101v30h38v-30',mint,9)+label(114,156,'P2Y₁₂')+
        dot(114,59+55*adp,9,blue)+label(73,63+55*adp,'ADP')+
        (on?dot(305-160*ramp(u,0,.24)+(direct?0:-31)*bind+48*release,56+(direct?68:58)*bind-62*release,10,[gold,mint,red][stage])+
        label(445,61,direct?t('Tikagrelor','Ticagrelor'):species[stage]):'')+
        line('M114 166Q146 198 221 178',on?'#bc889b':mint,4)+
        (on&&bind>.9?cross(165,184):dot(114+107*active,166+12*active,5,mint))+
        [1,-1].map(s=>line(`M${318-78*s} 178h${s*14}l${s*16*active} -12M${318-64*s} 178l${s*16*active} 12`,mint,6)).join('')+
        line(`M270 ${y}H366`,gold,6)+dot(270,y,8,gold)+dot(366,y,8,gold)+label(318,on?96:y+27,t('Fibrinojen','Fibrinogen'))+
        label(318,229,'αIIbβ3')+label(300,299,on?binding+' · P2Y₁₂':'ADP → P2Y₁₂ → αIIbβ3');
    }
  };
}

function inhibitor(target,x,y,u){
  const progress=ramp(u,0,.24);
  return `<g data-block="${target}">`+dot(x,y-43*(1-progress),10,red)+
    (progress===1?cross(x,y):'')+'</g>';
}

function warfarin(id,t,on){
  return {
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC7252850/',
    steps:on?['VKORC1 ⊘',t('İndirgenmiş K vitamini azalır','Reduced vitamin K falls'),t('γ-karboksilasyon azalır','γ-carboxylation decreases'),t('İşlevsel faktörler zamanla azalır','Functional factors decline over time')]:
      [t('VKORC1 çalışır','VKORC1 active'),t('K vitamini geri kazanılır','Vitamin K recycled'),t('γ-karboksilasyon gerçekleşir','γ-carboxylation proceeds'),t('İşlevsel faktörler dolaşıma katılır','Functional factors enter circulation')],
    note:t('Varfarin karaciğerde K vitamini döngüsünü baskılar. Yeni sentezlenen II, VII, IX ve X faktörlerinin yanı sıra protein C ve S’nin de işlevi azalır. Dolaşımdaki işlevsel faktörler ömürlerini tamamladıkça etki belirginleşir. Süreler temsilidir.','Warfarin suppresses hepatic vitamin K recycling. Newly synthesized factors II, VII, IX and X and proteins C and S lose functional activity. The effect develops as existing factors clear from circulation. Timing is illustrative.'),
    art:u=>{
      const available=on?1-ramp(u,.25,.5):1;
      const output=on?1-ramp(u,.5,.75):1;
      return label(300,24,on?t('Varfarin · Karaciğer','Warfarin · Liver'):t('Karaciğer · İlaçsız','Liver · Baseline'))+
        '<rect x="12" y="40" width="576" height="145" rx="58" fill="#653e46" stroke="#da9382" stroke-width="2"/>'+
        label(116,69,t('K vitamini epoksidi','Vitamin K epoxide'))+
        line('M65 111H330',gold,3)+label(197,151,'VKORC1')+
        repeat(5,i=>{const f=(u*3+i/5)%1;return dot(65+265*f,111,7*(f>.5?available:1),f>.5?mint:gold)})+
        (on?inhibitor('VKORC1',220,111,u):'')+
        label(303,83,'KH₂')+label(455,79,t('γ-karboksilasyon','γ-carboxylation'))+
        repeat(4,i=>dot(401+i*37,122,14,'#25445d')+dot(401+i*37,108,6*output,mint))+
        label(456,162,'II · VII · IX · X')+
        '<rect x="12" y="201" width="576" height="75" rx="36" fill="#7a2e44"/>'+
        repeat(8,i=>{const x=44+64*((i+u*2)%8);return `<g opacity="${on&&i%3?1-ramp(u,.74,.98):1}">`+dot(x,239,21,'#25445d')+dot(x,218,6,mint)+label(x,245,['II','VII','IX','X'][i%4])+'</g>'})+
        label(300,303,t('Dolaşımdaki işlevsel faktörler','Functional factors in circulation'));
    }
  };
}

function directInhibitor(id,t,on){
  const thrombin=id==='dabigatran';
  const target=thrombin?'IIa':'Xa';
  const name=thrombin?'Dabigatran':id==='apixaban'?t('Apiksaban','Apixaban'):t('Rivaroksaban','Rivaroxaban');
  return {
    source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC5404934/',
    steps:on?[name+' → '+target,thrombin?t('Trombin inhibe olur','Thrombin inhibited'):t('Xa inhibe olur','Xa inhibited'),
      thrombin?t('Fibrinojen daha az parçalanır','Less fibrinogen cleavage'):t('Daha az trombin oluşur','Less thrombin generated'),t('Fibrin ağı azalır','Reduced fibrin mesh')]:
      [t('Xa ve Va birleşir','Xa combines with Va'),t('Protrombin trombine dönüşür','Prothrombin becomes thrombin'),t('Trombin fibrinojeni parçalar','Thrombin cleaves fibrinogen'),t('Fibrin ağı oluşur','Fibrin mesh forms')],
    note:(thrombin?t('Dabigatran eteksilat bir ön ilaçtır. Aktif dabigatran, oluşmuş trombinin (IIa) aktif bölgesine bağlanır.','Dabigatran etexilate is a prodrug. Active dabigatran binds the active site of existing thrombin (IIa).'):
      t('Rivaroksaban ve apiksaban aynı hedefe bağlanır. Xa inhibisyonu protrombinden yeni trombin oluşumunu azaltır. Mevcut trombin doğrudan inhibe edilmez.','Rivaroxaban and apixaban share a target. Xa inhibition reduces new thrombin generation from prothrombin. Existing thrombin is not directly inhibited.'))+
      t(' Bağlanma geri dönüşümlüdür ve antitrombin gerektirmez. Görsel, yeni fibrin oluşumunu gösterir.',' Binding is reversible and independent of antithrombin. The animation shows new fibrin formation.'),
    art:u=>{
      const flow=ramp(u,.24,.6),mesh=ramp(u,.6,.94);
      return label(300,25,on?name+' → '+target:t('İlaçsız','Baseline'))+
        label(112,67,t('Protrombin · II','Prothrombin · II'))+
        label(298,67,t('Trombin · IIa','Thrombin · IIa'))+label(490,67,t('Fibrinojen','Fibrinogen'))+
        line('M47 151H370',blue,3)+dot(158,151,33,'#387263')+label(158,157,'Xa')+label(158,208,'+ Va')+
        repeat(4,i=>{
          const f=ramp(flow*1.7-i*.2,0,1);
          const x=40+f*(on&&!thrombin&&i?78:245);
          return dot(x,130+i*14,8*Math.min(1,Math.abs(x-158)/37),x<185?blue:gold);
        })+
        dot(316,151,28,'#a56836')+label(316,157,'IIa')+
        (on?inhibitor(target,thrombin?345:158,thrombin?151:119,u):'')+
        repeat(6,i=>{const y=103+i*21,k=(on&&i>0)?0:mesh;
          return line(`M${425-18*k} ${y}l${112+36*k} ${(i%2?-1:1)*35*k}`,k?mint:gold,5)+
            line(`M${420+25*i} 93l${25*k} ${125*k}`,mint,3*k);
        })+
        label(490,249,mesh>0?(on?'Fibrin ↓':t('Fibrin ağı','Fibrin mesh')):'')+
        label(300,298,t('Mavi · Protrombin     Altın · Trombin ve fibrinojen','Blue · Prothrombin     Gold · Thrombin and fibrinogen'));
    }
  };
}

function reversalModel(id,t,mode){
  const war=id==='warfarin',dab=id==='dabigatran',pcc=mode==='pcc';
  const drug={warfarin:t('Varfarin','Warfarin'),dabigatran:'Dabigatran',apixaban:t('Apiksaban','Apixaban'),rivaroxaban:t('Rivaroksaban','Rivaroxaban')}[id];
  const target=dab?'IIa':'Xa';
  const agent=pcc?'4F-PCC':war?t('K₁ vitamini','Vitamin K₁'):dab?t('İdarusizumab','Idarucizumab'):'Andexanet alfa';
  const source=war||pcc?'https://www.acc.org/Latest-in-Cardiology/ten-points-to-remember/2020/07/10/11/26/2020-ACC-Expert-Consensus-Decision-Pathway-on-Bleeding':
    'https://www.ema.europa.eu/en/medicines/human/EPAR/'+(dab?'praxbind':'ondexxya');
  const warning=!war&&!dab&&!pcc?` <a href="https://www.fda.gov/vaccines-blood-biologics/safety-availability-biologics/update-safety-andexxa">${t('FDA uyarısı','FDA warning')}</a> ${t('Tromboemboli riski nedeniyle ABD’de satış Aralık 2025’te sona erdi. Ruhsat durumu ülkeye göre değişir.','US sales ended in December 2025 following thromboembolic safety concerns. Authorization varies by country.')}`:'';
  const steps=pcc?[t('İlaç dolaşımda kalır','Drug remains in circulation'),'4F-PCC → II, VII, IX, X',t('Faktör düzeyleri artar','Factor levels rise'),t('Trombin oluşumu desteklenir','Thrombin generation supported')]:
    war?[t('VKORC1 baskılanmış','VKORC1 inhibited'),t('K₁ indirgenir','Vitamin K₁ reduced'),t('γ-karboksilasyon artar','γ-carboxylation increases'),t('Yeni işlevsel faktörler','New functional factors')]:
    [target+t(' inhibe',' inhibited'),agent+t(' ilacı bağlar',' binds drug'),t('Serbest ilaç azalır','Free drug falls'),dab?t('Fibrin oluşumu artabilir','Fibrin formation can increase'):t('Trombin oluşumu artabilir','Thrombin generation can increase')];
  const note=pcc?t('Dört faktörlü protrombin kompleks konsantresi (4F-PCC) hazır faktör sağlar. İlacı bağlamaz. ','Four-factor prothrombin complex concentrate (4F-PCC) supplies preformed factors without binding the drug. ')+
    (war?t('Hızlı ancak geçici replasman sağlar. K₁ vitamini ise yeni faktör üretimini destekler.','Replacement is rapid but temporary. Vitamin K₁ supports new factor synthesis.'):
      t('Xa inhibitörlerinde özgül olmayan bir destek yöntemidir. Xa inhibisyonu sürerken trombin üretimini destekleyebilir.','This is nonspecific support for Xa inhibitors. It may improve thrombin generation despite ongoing Xa inhibition.')):
    war?t('K₁ vitamini alternatif indirgenme yollarıyla kullanılabilir hale gelir. Karaciğerde yeni faktörlerin işlev kazanması saatler alır. K₁, varfarini doğrudan bağlamaz.','Alternative reduction pathways make vitamin K₁ available. Formation of functional factors in the liver takes hours. Vitamin K₁ does not bind warfarin.'):
    dab?t('İdarusizumab, dabigatranı yüksek afiniteyle bağlayan bir antikor parçasıdır (Fab). Serbest dabigatran azalınca trombin yeniden fibrinojeni parçalayabilir.','Idarucizumab is an antibody fragment (Fab) that binds dabigatran with high affinity. As free drug falls, thrombin can again cleave fibrinogen.'):
    t('Andexanet alfa, katalitik olarak etkisiz bir Xa benzeridir. İnhibitörü bağlayarak doğal Xa üzerindeki baskıyı azaltır. Kendisi trombin üretmez.','Andexanet alfa is a catalytically inactive Xa decoy. It binds the inhibitor, reducing inhibition of native Xa. It cannot generate thrombin itself.');
  return {source,warning,steps,note:note+t(' Süreler temsilidir. Geri çevirme tromboz riski taşır.',' Timing is illustrative. Reversal carries thrombotic risk.'),
    art:u=>{
      const bind=ramp(u,.22,.5),restore=ramp(u,.5,.76),result=ramp(u,.73,.98);
      const title=label(300,27,drug+'  ·  '+agent);
      if(war||pcc){
        const ready=pcc?bind:result;
        return title+label(143,78,war?'VKORC1':'Xa')+cross(143,106)+
          label(423,78,pcc?'4F-PCC':'K₁ → KH₂')+
          (pcc?line('M370 95h106v41H370Z',blue,4):
            line('M298 98Q358 179 554 117',mint,4)+label(152,173,'γ-'+t('karboksilasyon','carboxylation')))+
          repeat(4,i=>{
            const x=346+i*48;
            return dot(x,113+bind*25,7,pcc?blue:bind>.5?mint:gold);
          })+
          '<rect x="18" y="203" width="564" height="70" rx="35" fill="#77344a"/>'+
          label(133,244,t('Dolaşım','Circulation'))+
          repeat(4,i=>{
            const x=313+i*67,y=148+90*ready;
            return `<g opacity="${pcc?1:restore}">`+dot(x,y,22,'#205663')+label(x,y+6,['II','VII','IX','X'][i])+dot(x,y-21,5,mint)+'</g>';
          })+label(300,302,pcc?t('Hazır faktörler · hızlı destek','Preformed factors · rapid support'):t('Karaciğerde sentez · saatler','Hepatic synthesis · hours'));
      }
      const x=170+260*bind;
      return title+label(155,83,dab?t('Trombin','Thrombin'):t('Doğal Xa','Native Xa'))+
        dot(155,153,47,restore>.5?'#247161':'#52596b')+label(155,160,target)+
        label(440,83,dab?'Fab':t('İnaktif Xa benzeri','Inactive Xa decoy'))+
        (dab?line('M405 118L430 152L455 118M430 152V195',blue,15):dot(447,154,44,'#416f94'))+
        dot(x,119,14,red)+label(300,53,t('Kırmızı · ilaç','Red · drug'))+
        line('M65 251H530',mint,2)+
        repeat(6,i=>dot(65+result*(170+i*54),251,7,gold))+
        label(300,300,dab?t('Fibrinojen → Fibrin','Fibrinogen → Fibrin'):t('Protrombin → Trombin','Prothrombin → Thrombin'));
    }
  };
}
