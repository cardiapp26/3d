// Text of the live ablation console (ep-live-ablation-ui.js) for the reversible responses of ep-live-rf.js:
// accessory pathway RF with the test-lesion rule and recurrence after a short application (Handbook 8.1B,
// pp. 177-178), RF during orthodromic AVRT that ends on a V (8.5D, pp. 201-204, Tracings 8.5d-i to iii) and
// cryomapping versus cryoablation (8.8A, p. 223). The 0.7 and 1.6 s, the 30 s, the 30 minutes and the
// temperatures are the handbook's; the cryo times are teaching values of the model (CRYO).
import { AP_RF, CRYO } from './ep-live-rf.js';

const s = (ms) => ms / 1000;
const sec = (lang, ms) => (lang === 'tr' ? String(Math.round(ms / 100) / 10).replace('.', ',') : String(Math.round(ms / 100) / 10));
const DURABLE_S = s(AP_RF.durableMs), FREEZE_S = s(CRYO.freezeMs), REWARM_S = s(CRYO.rewarmMs);

export const RF_TEXT = Object.freeze({
  tr: {
    energy: 'Enerji', energies: { rf: 'RF', 'cryo-map': `Kriyo haritalama (${CRYO.mapC} °C)`, cryo: `Kriyoablasyon (${CRYO.ablateC} °C altı)` },
    cryoOn: 'Kriyo başlat', cryoOff: 'Kriyo durdur', wait: '30 dk bekle',
    cryoNotHere: 'Kriyo bu laboratuvarda yalnız septal hedeflerde ve aksesuar yollarda modellenir (yavaş yol, kompakt düğüm, sol lateral, posteroseptal).',
    running: {
      ap: (name) => `RF uygulanıyor: ${name}. Doğru yerde yol bloğu birkaç saniye içinde görülür (el kitabı örnekleri 0,7 ve 1,6 s); görülürse RF en az ${DURABLE_S} s sürdürülür (el kitabı 8.1B). Taşikardide ani ritim değişikliği kateteri yerinden oynatabilir: RF sırasında RV'yi taşikardiden biraz hızlı uyarmak (entrainment) bunu azaltır (8.5D).`,
      'cryo-map': (name) => `Kriyo haritalama: ${name}, yaklaşık ${CRYO.mapC} °C. 0 ile ${CRYO.mapC} °C arası soğutmanın etkisi büyük ölçüde geri dönüşlüdür: hedef bulunur, istenmeyen etki (AV blok) durdurunca düzelir (el kitabı 8.8A).`,
      cryo: (name) => `Kriyoablasyon: ${name}, ${CRYO.ablateC} °C altı. Kalıcı lezyon ${FREEZE_S} s sürekli dondurmayla (öğretim değeri); daha önce durdurursanız doku ısınır ve etki geri döner.`
    },
    effectOf: { 'left-lateral': 'aksesuar yol bloğu', posteroseptal: 'aksesuar yol bloğu', 'slow-pathway': 'yavaş yol bloğu', 'compact-node': 'AV blok' },
    blocked: (x) => (x.kind === 'ap'
      ? `Yol bloğu RF başladıktan ${sec('tr', x.ms)} s sonra: doğru yer. Uygulamayı en az ${DURABLE_S} s sürdürün; erken durdurursanız doku nekroz değil yaralanma geçirir ve iletim dönebilir (el kitabı 8.1B).`
      : `Kriyo etkisi ${sec('tr', x.ms)} s'de: ${x.effect}. ${x.kind === 'cryo-map' ? 'İstenen etkiyse aynı yerde kriyoablasyona geçin; istenmeyen etkiyse (AV blok) durdurun: doku ısınınca düzelir.' : `Kalıcı lezyon için dondurmayı ${FREEZE_S} s sürdürün.`}`),
    stopped: (x) => (x.blockAt == null ? (x.cryo ? 'Kriyo etki oluşmadan durduruldu.' : 'RF lezyon oluşmadan durduruldu.')
      : x.cryo ? `Kriyo durduruldu: doku ısınıyor, etki yaklaşık ${REWARM_S} s içinde geri döner (geri dönüşlü). RF'de ise istenmeyen bir etkide hemen durdurmak yalnız kalıcı hasardan kaçınma umudu verir (el kitabı 8.1B).`
        : `RF ${sec('tr', x.ms)} s sonra durduruldu (bloktan ${sec('tr', x.since)} s sonra). Yol şimdilik iletmiyor, ama kısa uygulama dokuyu yaralamış olabilir: 30 dk bekleyip yeniden test edin (el kitabı 8.1B).`),
    durable: { ap: ` ${DURABLE_S} s sürekli RF: kalıcı lezyon. 30 dk bekleyip son testi yapın; bundan sonra nüks oldukça nadirdir (el kitabı 8.1B).`, cryo: ` ${FREEZE_S} s ${CRYO.ablateC} °C altında: kalıcı kriyo lezyonu.` },
    waited: (names) => (names.length
      ? `30 dk sonra iletim geri döndü: ${names.join(', ')}. Kısa uygulama dokuyu öldürmemiş, yaralamıştı (el kitabı 8.1B): aynı yere yeniden RF verin ve en az ${DURABLE_S} s sürdürün.`
      : '30 dk gözlem: iletim dönmedi. Bu süreden sonra nüks oldukça nadirdir; son elektrofizyolojik testi yapın (el kitabı 8.1B).'),
    ending: (r) => ({
      paced: 'RF sırasında RV pacing: taşikardinin nasıl bittiği pacing altında görülmez. Pacingi durdurup ritme bakın.',
      continues: `Taşikardi (TCL ${r.tcl} ms) etkiye rağmen sürüyor: bloke olan eleman devrenin zorunlu parçası değil.`,
      ended: r.last === 'V'
        ? `Taşikardi (TCL ${r.tcl} ms) sonlandı, son olay V: dalga atriyuma dönemedi, blok retrograd kolda, yani aksesuar yolda (el kitabı 8.5D, Trase 8.5d-iii).`
        : `Taşikardi (TCL ${r.tcl} ms) sonlandı, son olay A: blok antegrad kolda, AV düğümde; aksesuar yolda değil.`
    }[r.kind])
  },
  en: {
    energy: 'Energy', energies: { rf: 'RF', 'cryo-map': `Cryomapping (${CRYO.mapC} °C)`, cryo: `Cryoablation (below ${CRYO.ablateC} °C)` },
    cryoOn: 'Start cryo', cryoOff: 'Stop cryo', wait: 'Wait 30 min',
    cryoNotHere: 'In this laboratory cryo is modelled at the septal targets and the accessory pathways only (slow pathway, compact node, left lateral, posteroseptal).',
    running: {
      ap: (name) => `RF on: ${name}. At the right site pathway block appears within a few seconds (the handbook's examples: 0.7 and 1.6 s); if it does, RF is continued for at least ${DURABLE_S} s (Handbook 8.1B). In tachycardia the sudden change in rhythm can displace the catheter: ventricular pacing slightly faster than the tachycardia during RF (entrainment) minimizes it (8.5D).`,
      'cryo-map': (name) => `Cryomapping: ${name}, about ${CRYO.mapC} °C. Moderate cooling (0 to ${CRYO.mapC} °C) has largely reversible effects: the target is identified, and an unwanted effect (AV block) resolves on stopping (Handbook 8.8A).`,
      cryo: (name) => `Cryoablation: ${name}, below ${CRYO.ablateC} °C. A permanent lesion needs ${FREEZE_S} s of continuous freezing (a teaching value); stop earlier and the tissue rewarms and the effect returns.`
    },
    effectOf: { 'left-lateral': 'accessory pathway block', posteroseptal: 'accessory pathway block', 'slow-pathway': 'slow pathway block', 'compact-node': 'AV block' },
    blocked: (x) => (x.kind === 'ap'
      ? `Pathway block ${sec('en', x.ms)} s after the onset of RF: the right site. Continue for at least ${DURABLE_S} s; stop early and the tissue may be injured rather than necrotic, so conduction can return (Handbook 8.1B).`
      : `Cryo effect at ${sec('en', x.ms)} s: ${x.effect}. ${x.kind === 'cryo-map' ? 'If it is the wanted effect, go on to cryoablation at the same site; if unwanted (AV block), stop: it resolves as the tissue rewarms.' : `Keep freezing for ${FREEZE_S} s for a permanent lesion.`}`),
    stopped: (x) => (x.blockAt == null ? (x.cryo ? 'Cryo stopped before any effect.' : 'RF stopped before a lesion formed.')
      : x.cryo ? `Cryo stopped: the tissue rewarms and the effect returns within about ${REWARM_S} s (reversible). With RF, stopping at once on an unwanted effect only gives the hope of avoiding permanent damage (Handbook 8.1B).`
        : `RF stopped after ${sec('en', x.ms)} s (${sec('en', x.since)} s after the block). The pathway does not conduct for now, but a short application may only have injured it: wait 30 min and test again (Handbook 8.1B).`),
    durable: { ap: ` ${DURABLE_S} s of continuous RF: a permanent lesion. Wait 30 min before the final test; recurrence after that is highly unusual (Handbook 8.1B).`, cryo: ` ${FREEZE_S} s below ${CRYO.ablateC} °C: a permanent cryolesion.` },
    waited: (names) => (names.length
      ? `After 30 min conduction returned: ${names.join(', ')}. The short application injured the tissue rather than killing it (Handbook 8.1B): ablate the same site again and continue for at least ${DURABLE_S} s.`
      : '30 min observation: no return of conduction. Recurrence after this time is highly unusual; do the final electrophysiological test (Handbook 8.1B).'),
    ending: (r) => ({
      paced: 'RV pacing during RF: how the tachycardia ended is hidden by pacing. Stop pacing and look at the rhythm.',
      continues: `The tachycardia (TCL ${r.tcl} ms) goes on despite the effect: the blocked element is not a necessary part of the circuit.`,
      ended: r.last === 'V'
        ? `The tachycardia (TCL ${r.tcl} ms) ended, last event a V: the wave could not return to the atrium, block in the retrograde limb, the accessory pathway (Handbook 8.5D, Tracing 8.5d-iii).`
        : `The tachycardia (TCL ${r.tcl} ms) ended, last event an A: block in the antegrade limb, the AV node, not the pathway.`
    }[r.kind])
  }
});
