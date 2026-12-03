# EPS öğretim uygulaması: kitap boşlukları için öncelikli uygulama planı

## 1. Kısa özet

**Kapsam.** Kitabın dokuz bölümüyle karşılaştırma yapıldı. Doğrulanmış 126 boşluk 57 iş paketinde (WP) birleştirildi. 8 iddia reddedildi ya da kapsam dışında kaldı. Ayrıca 15 iddia düzeltildi: bazıları "hatalı"dan "kısmi"ye düşürüldü, bazılarında boşluk analistin dediğinden küçük çıktı (Bölüm 4).

**Uygulamada güçlü olan alanlar:**
- kayıt zinciri ve filtrelerin temeli;
- dört tel kateter yerleşimi;
- AH/HV aralıkları ve blok seviyesi;
- AVNRT'nin sıçrama, eko ve başlama mekanizması;
- para-Hisian manevrası;
- His-refrakter PVC ve flutter entrainment'ı;
- skar VT haritalama, BBR ve fasiküler VT kayıtları;
- CTI blok kontrolü.

**En büyük boşluklar:**
1. **Canlı modelin fizyolojisi eksik.** Retrograd nodal VA dekremanı yok ve bu durum hatalı. Refrakterlik sürüş uzunluğuna bağlı değişmiyor. Latans, dal ERP'leri, gap ve retrograd His de yok.
2. **Protokol motoru dar.** VA Wenckebach, çok hızlı SNRT/TRT serisi ve SACT yok. Minimum tanısal protokol de yok.
3. **SVT/WCT ayırıcı tanısında açıklar var:**
   - başlangıç, sonlanma ve HH→AA değişkenliği şeritleri yok;
   - PEI ve dal bloğu şeritleri yok;
   - JET/kavşak taşikardisi yok;
   - yapılandırılmış bir geniş QRS algoritması yok;
   - 1:1 VA iletimli VT örneği yok.
4. **VT tarafında eksikler:** aşamalı PVS protokolü, özgüllük, tekrarlayıcı ventrikül yanıtı (RVR), akselerasyon ve idiyopatik VT indüksiyonu.
5. **Atriyal tarafta eksikler:** fokal AT mekanizmasının pacing ile sınıflandırılması ve klasik entrainment kriterleri (sabit ve progresif füzyon).

**Hatalı bulunan 9 madde (7 iş paketi):**
- retrograd nodal VA sabit kalıyor (CH2-02 ve ch4);
- His-PVC penceresi yanlış kesiliyor;
- BBR'deki HV metni kendi kaydıyla çelişiyor;
- WCT HV kuralında BBR istisnası yok;
- kompakt nod ablasyonundan sonra kaçış ritmi geniş QRS'li ve His'siz;
- burst ile başlayan fokal AT "otomatik" diye etiketli;
- izoelektrik taban çizgisi flutter'ı dışlıyor;
- AH normal aralığı iki yerde farklı.

**Yapısal riskler:**
- `src/eps/ep-live-panel.js` 775, `ep-case-text.js` 743, `ep-cases.js` 713 satır. 800 satır sınırına yakınlar.
- `ep-live-model.js` 473 satır ve fazların çoğu bu dosyaya dokunuyor.

Bu yüzden önce Faz 0 (temizlik) yapılmalı. Yeni şeritler ayrı dosyalara yazılmalı (`ep-cases-dx.js`, `ep-case-text-dx.js`).

## 2. Öncelik tablosu

Tablodaki kısaltmalar:
- **Tür:** H = hatalı, K = kısmi, E = eksik.
- **Efor:** S, M, L.
- **Değer:** Y = yüksek, O = orta, D = düşük.

### 2a. Hatalılar (önce düzeltme)

| WP | Başlık (boşluk ID) | Kitap | Tür | Modül / yöntem | Kabul ölçütü | Efor | Değer |
|---|---|---|---|---|---|---|---|
| WP1 | Retrograd nodal VA dekremanı (CH2-02, ch4-retro-decrement) | Bl.2 s.31-36; Bl.4 s.77 | H | Canlı lab simülasyonu. `ep-live-model.js:202-209` avnRetro'ya `decremental()` (:62) çağrısı eklenir. `ep-live-substrates.js:65` BASE.fp'ye retroDec/retroTau eklenir. `ep-live-text.js:146` vaNodal ve :161 progRow'da VA sütunu gösterilir | Normal substratta RV S1 600 ile S2 400'den ERP'ye inerken VA en az 40 ms uzar ve sekans konsantrik kalır. ort-left düz kalır. pjrt ve AP vakaları değişmez | M | Y |
| WP2 | His-refrakter PVC penceresi (ch6-his-pvc-window) | Bl.6 s.135-140 | H | Manevra simülasyonu. `ep-maneuver-sim.js:44,73-80` için yeni eşik: -50 ms ile 0 arası geçerli. hisNotRefractory metni `ep-case-text.js:667` (TR) ve `:691` (EN) yeniden yazılır. "H yeri değişmemeli" ön koşulu eklenir | avnrt-typical'da -30: aUnchanged. ap-left-lateral'da -30: aAdvanced. -60: insufficientEvidence. HIS_PVC_RANGE testi güncellenir | S | Y |
| WP3 | BBR HV metni ve WCT HV kuralının BBR istisnası (ch7-bbr-hv-incorrect, ch7-wct-hv-rule-bbr-exception) | Bl.7 s.161, 169-172 | H | Metin ve kaliper. `ep-case-text.js:615,620`: "kısa, eşit veya uzun (sıklıkla uzun), vurudan vuruya sabit". `wct-entrain-recordings.js:162-163`'e BBR/interfasiküler istisna cümlesi ve bbr-vt bağlantısı eklenir. `ep-cases-advanced.js` bbr-vt'ye "HV (sinüs)" kaliperi eklenir (:245, :262) | Metin ile teachingNumbers uyumlu (85'e karşı 95). WCT kuralı "miyokardiyal VT için" diye etiketli | S | Y |
| WP4 | Kompakt nod ablasyonundan sonra dar kavşak kaçışı (ch8-01) | Bl.8 s.176-181 | H | Canlı lab. `ep-live-model.js:344,368` compact-node için 'junctional' kaçış: H önde, QRS.his şekli, CL yaklaşık 1500 ms, retro yok (:214, :231). Hedef adı "Kompakt AV nod" olur. Lezyon metni `ep-live-text.js:57,61,171,175` güncellenir | RF sonrası A'nın arkasında H yok. H-V dar kaçış A'dan dissosiye. Kaçışın HV'si sinüs HV'sine yakın | S | O |
| WP5 | Burst ile başlayan "otomatik" fokal AT (CH3-05) | Bl.3 s.57 | H | Hızlı düzeltme: `ep-live-text.js:278-279` ve `ep-live-model.js:12-13`'teki etiket "tetiklenmiş aktivite" olur. DC sonrası yeniden ateşleme "öğretim basitleştirmesi" diye yazılır. Kalıcı çözüm WP35'te | Hiçbir canlı vaka hem burst ile başlayıp hem "otomatik" diye etiketlenmiyor | S | Y |
| WP6 | İzoelektrik taban çizgisi flutter'ı dışlamaz (CH3-14) | Bl.3 s.54, 65-66 | H | `svt-dx-model.js:45` artık dışlamaz, yalnız ağırlığı düşürür. `svt-dx-text.js:78,194`: "tipik testere dişi flutter olası değil; makroreentran AT dışlanmaz". Markowitz adımına bağlantı (`at-markowitz-guide.js:77`) | svt-dx flutter'ı yalnız taban çizgisi yüzünden elemez. TR ve EN uyumlu | S | O |
| WP7 | AH normal aralığının birleştirilmesi (ch9-11) | Bl.9 s.236 | H (nit) | `conduction-text.js:96,283` 55-125 olur. Tercihen değer `egm-basics-model.js:121` NORMAL_RANGE'den import edilir | src/eps'te "50-120" geçmez | S | D |

### 2b. Düşürülmüş "hatalı"lar (sayı veya ifade düzeltmesi)

| WP | Başlık | Kitap | Tür | Modül / yöntem | Kabul ölçütü | Efor | Değer |
|---|---|---|---|---|---|---|---|
| WP8 | Para-Hisian: en az 50 ms eşiği ve RV apeks EGM (ch5-g09) | Bl.5 s.105-106 | K | `ep-cases.js:111-112,125` S-A 100'den 160'a çıkar. `ep-maneuver-sim.js:163` shifted 60 olur. Kart "expected" alanına (`ep-case-text.js:117-138,419-420`) eşik yazılır. Ayrı bir RV apeks kanalı eklenir (`ep-beats.js:116-130` paraHisBeat): His capture ile erken, capture kaybında geç | Nodal klipte kaliper ΔS-A en az 50 ms. Metin ve sayılar uyumlu | S | Y |
| WP9 | V>A: "olağan" ifadesi ve kural cümlesi (ch6-dissociation-rule, metin kısmı) | Bl.6 s.127,129 | K | `svt-dx-text.js:37,153`: "üst ortak yol bloğuyla AVNRT çok nadirdir; kural olarak atriyum dissosiye ise ne AVNRT ne AVRT". JET mekanizması WP31'de | Metinde "olağan" kelimesi yok. Kural cümlesi var | S | Y |
| WP10 | Bazal ölçüm kuralları, önceki CL ve AVNERP (CH2-12, CH2-05) | Bl.2 s.16-19, 40-45 | K | `eps-standard-recordings.js:222-225`: A için intrinsik defleksiyon, H için başlangıç, HV için en erken V kullanılır. "Önceki CL" çipi ve PP farkı %5'i aşarsa uyarı eklenir. `ep-live-maneuvers.js:302` avnErp, His A1A2'den okunur. S1S2 ayrı sütunda kalır | Özet "S2 x / A1A2 y" gösterir. Şeritte CL, PA, AH, HV, QRS ve önceki CL var | S | O |

### 2c. Yüksek değer, düşük efor

| WP | Başlık | Kitap | Tür | Modül / yöntem | Kabul ölçütü | Efor | Değer |
|---|---|---|---|---|---|---|---|
| WP11 | PVC sonrası kompansatuvar AH ve stabil TCL (ch6-pvc-compensation) | Bl.6 s.135-136 | K | `ep-maneuver-sim.js:84-89`: sonraki AH, pull'un %60-80'i kadar uzar. Bystander pitfall'ı (`ep-case-text.js:56,64`) revize edilir. His-PVC ön koşulu "TCL stabil" olur. `ep-live-maneuvers.js:46-58` değişkenlik 10 ms'yi aşarsa "yorumlanamaz" der | A, sonraki V'den fazla ilerler. Değişken TCL'de uyarı çıkar | S | O |
| WP12 | SVT algoritma dalları (ch9-06, ch9-05, ch6-avnrt-2to1 metin kısmı, CH3-07) | Bl.9 s.232-235; Bl.6 s.127; Bl.3 s.54 | K | `svt-dx-model.js:52-54` aktivasyon grubuna konsantrik ve eksantrik seçenekleri eklenir. Sinüs taşikardisi aday olur. "His yok veya HV kısa" seçilince dar QRS'de fasiküler VT görünür. aMoreV metnine "H'den sonra V yok" eklenir. AT ile flutter adlandırma kartı (CL kuralına karşı mekanizma) | Eksantrik seçilince yalnız AT ve AVRT kalır (Fig 9c). test-svt-dx ile doğrulanır | S | O-Y |
| WP13 | RVOT VT mekanizması ve ARVC ayırıcı kartı (ch7-rvot-vt-clinical) | Bl.7 s.165-166 | K | `ves-loc-text.js` içinde iki sütunlu tablo (adenozin, PES ile indüklenebilirlik, entrainment, MR, prognoz). Aktivasyon haritası mı pace mapping mi seçimi | Kartta ARVC kırmızı bayrakları listeli | S | Y |
| WP14 | Tekrarlayıcı ventrikül yanıtı (ch7-rvr) | Bl.7 s.157, 161 | E | `ep-live-model.js:264-270`: VERP'e 30 ms'ye kadar yakın S2/S3 sonrası 1-2 paced morfolojili vuru. Dedektör 3 vurudan kısa koşuları yok sayar. Koç etiketi | RV EGM QRS başlangıcında. "İndüklendi" mesajı çıkmaz | S | O |
| WP15 | egm-basics: dört tel okuma, kateter tasarımı, HBE süresi, HRA en az 30 ms, dekremanın iyonik temeli (ch1-four-wire-reading, ch1-catheter-design-spacing, CH2-14, CH2-18, CH2-17) | Bl.1 s.6-9; Bl.2 s.17, 27, 31 | K | Kartlara (`egm-basics-text.js:106-114,124`) şunlar eklenir: kutup sayısı, aralık (2-8-2 CS, 2-2-2 His, 5-5-5 HRA), French çap, "distal pace / proksimal kayıt"; His p'de büyük A, His d'de H; His kanalındaki V en erken V değildir; HBE 30 ms'nin altında, çentikli ara durum; Ca ve Na farkı. `ep-live-substrates.js:15` avn-fast HRA ofseti 35 ms olur | Kartlarda sayılar kitapla aynı. HRA eksi His A en az 30 ms | S | O |
| WP16 | İletim eğrisi: H1H2, ERP/FRP/RRP, çoklu süreksizlik, SP ERP (CH2-04, ch4-curve-details) | Bl.2 s.39-41; Bl.4 s.73 | K | `egm-basics-model.js:192-209`'a H1H2 izi ve özdeşlik çizgisi eklenir. RRP, FRP ve ERP imleçleri gelir. Varyant seçici: klasik, 35 ms süreksizlik, üçlü yol. AVN_ERP 260 olur ve A1A2_RANGE bunun altına uzatılır (:182-184). Panel için `egm-basics-panel.js:398-420` | Çiplerde RRP > FRP > ERP. "Dekremansız yapı" seçilince ERP = FRP ve RRP gizlenir | M | Y |
| WP17 | Normal değer kartı ve canlı özetlerin derecelendirilmesi (ch9-10, ch9-13, ch9-09 metin kısmı) | Bl.9 s.236 | K | REFRACTORY_RANGE sabiti (`ep-live-maneuvers.js`). Özetlerde (`ep-live-text.js:98,212`) normal/kısa/uzun etiketi ile sürüş CL'si ve otonom durum. SNRT için 1.5 s, TRT için 5 s, SACT için 50-115 ms metni. "Kesim değil, beklenti" uyarısı | Normal substratta dört ERP de aralıkta. Aralıklar birim testiyle sabitlenir | S | O |
| WP18 | Risk ve onam kartı (ch1-complication-rates, ch8-06) | Bl.1 s.4; Bl.8 s.185 | K | `ep-zone-text.js` kartlarına oranlar (SP için yaklaşık %0.5-1 AV blok, septal AP için %2-3, AF %10'a kadar, ölüm/MI/inme %0.5) "tarihsel tahmin" olarak eklenir. `koch-sp-panel` yüksekliğe bağlı risk okuması. `wpw-loc-text.js:296-299` midseptal AP karar istemi (RF, kriyo veya dur) | Sayılar kaynaklı ve tarihli. Okuma yükseklikle değişir | S | O |
| WP19 | AVNRT varyant paneli (ch4-fastslow-ahha, ch4-posterior-exit, ch4-slow-slow) | Bl.4 s.82-84 | K/E | `ep-cases.js:216-219` avnrt-atyp-svt'ye AH ve HA kaliperi. Yeni şeritler: posterior çıkışlı yavaş-hızlı (VA yaklaşık 30, CS 9-10 His'ten 10 ms önde), yavaş-yavaş (AH yaklaşık 220, HA yaklaşık 130). Yavaş-yavaş canlı substratı. Yaklaşık %90 tipik ve "common AVNRT" adlandırma notu | Öğrenci dört varyantı AH ve HA ile sınıflar, yalnız VA ile değil | M | O |

### 2d. Orta efor, yüksek değer

| WP | Başlık | Kitap | Tür | Modül / yöntem | Kabul ölçütü | Efor | Değer |
|---|---|---|---|---|---|---|---|
| WP20 | Filtre: yüzey ve intrakardiyak bantları, notch His'i siler, 20/40 Hz LPF pacing artefaktı (ch1-filter-surface-vs-intracardiac, ch1-filter-artifacts-notch-lowlpf) | Bl.1 s.11-13 | K | Kayıt laboratuvarı. `recording-panel.js:10` LPF listesine 20 ve 40 Hz eklenir. "Uğultulu küçük His" ve "pace edilen atriyum" senaryoları (`recording-model.js:56,75`). `recording-draw.js:59` bayrağı. Üç ön ayarlı yüzey/intrakardiyak şeridi (I, II, V1, HRA, His d/p, RV) | Notch açıkken His metriği ham değerin %30'unun altına iner ve ringing görünür. 20 Hz'de artefakt 15 ms'den geniş, A'ya benzer. Tümü 30 Hz'de P/T yaklaşık 0 | M | Y |
| WP21 | Canlı adenozin (ch5-g03, ch6-termination-strips canlı kısmı) | Bl.5 s.87, 93; Bl.6 s.115-118 | E | `ep-live-substrates.js:104-114` DRUGS'a 6-10 s geçici AVN bloğu eklenir, AP etkilenmez. Etkileri: wpw-left'te maksimal preeksitasyon; RV pace'te saf eksantrik sekans; AVNRT ve AVRT A ile biter; AT 2:1 ile devam eder | Bolus penceresinde delta ve H-delta değişir, sonra geri döner. Retro köken avn-fast'tan AP'ye geçer | M | Y |
| WP22 | Retrograd His, VH/HA, infra-His VA sıçraması, dual retrograd yol, atipik eko (ch4-infrahis-va-jump, ch4-dual-retro, CH2-10 VH/HA kısmı) | Bl.4 s.77-78; Bl.2 s.36, 49-51 | E/K | RV vurularında his-d üzerinde küçük retro H (`ep-live-model.js:233,365`). rbbRetroErp: altında VH 80-100 ms uzar. 'avnrt-retro-dual' substratı (fp retroErp yaklaşık 330, sp yaklaşık 250). V' eko. progRow'da VH ve HA ayrı. Şerit: S2 320'de H2 V2'nin arkasında | VA sıçraması VH sıçramasıyla birlikteyse koç "His-Purkinje gecikmesi" der. Dual yolda sıçrama en az 50 ms ve en erken CS 9-10 | M | Y |
| WP23 | AP retrograd davranışı (ch5-g04, ch5-g05, ch5-g06) | Bl.5 s.91-98, 103-104 | K/E | (a) Yeni substrat: AP retroya septal geçiş süresi eklenir, AP retro ERP 280-300 olur, ekstrastimulus başına köken yazılır (`ep-live-coach.js:38-42`). (b) `svt-avrt-localizations.js` biçiminde S1/S2 lokalizasyon şeritleri; HRA en erkense kateter kayması uyarısı. (c) `ep-maneuver-sim.js`'e 'diff-v-pace' (apeks, bazal, LV) | Oto-dekremanda konsantrik → eksantrik → geç konsantrik → VA blok. CS os en erken iki substrat yalnız S-A farkıyla ayrılır | M | Y |
| WP24 | Manifest AP'den sürekli ORT ve His ekstrasistolü referansı (ch5-g08, ch5-g01) | Bl.5 s.89-90, 99-100 | K/E | 'ort-manifest-ps' substratı: AP ERP nodal ERP'den büyük (`ep-live-substrates.js:92` wpw-left'te tersi). His ekstrasistolü şeridi junctionalBeat ile (`ep-beats.js:81-82`) | Atriyal S2 dekremanında delta kaybolur ve aynı anda ORT başlar. Dar vurunun önünde A yok, deltası yok | M | Y |
| WP25 | Pacing lab antegrad AP (ch5-g02, ch5-g07, ch5-g11, ch5-g10) | Bl.5 s.87, 101-102, 107-108 | K | `ep-pacing-lab.js:19,73`. Latent sol lateral (HRA'dan delta yok, CS 1-2'den delta var). Sağ serbest duvar ve posteroseptal manifest. Halo anüler pace siteleri. Dekremental AP (AP_V_DELAY toparlanmaya bağlı). AF ile AV ayrımı RV apeks zamanlamasıyla. Adlandırma şeması ve Mahaim eponim notu (`atypical-ap-phenomena.js`) | En kısa S-delta, yola en yakın bipolde. S2'de ΔAH yaklaşık 30, ΔS-delta yaklaşık 13 | M | O |
| WP26 | SVT başlangıcı ve sonlanması (ch6-onset, ch6-termination-strips) | Bl.6 s.111-118 | K | svt-dx'e 'onset' grubu. AT başlangıç şeridi (ilk P' farklı, AH artışı 5-10 ms). Dört sonlanma klibi: AVNRT A ile, AVRT A ile, AT V ile, AVRT V ile (nadir). Koç, başlatan vurunun AH'sini raporlar | Koç son olayı adlandırır. Klipler svt-dx 'ending' ifadeleriyle aynı | M | Y |
| WP27 | CL değişkenliği HH→AA ve CS os AT (ch6-cl-variation, ch6-low-ra-at) | Bl.6 s.119-122, 141 | E/K | Eşli kaliper alıştırması: AVRT'de HA sabit 170 iken AT'de HA 38 ms değişir. HH ile sonraki AA arasındaki korelasyon hesaplanır. SIM_CASES'e 'focal-at-csos', `ep-task.js` mekanizmalarına CS os AT. İstisnalar: HPS hastalığı, dekremental yol | CS os karşılaştırması beş yönlü olur. Metin iki istisnayı da adlandırır | M | Y |
| WP28 | AVRT'de dal bloğu ve AVNRT 2:1 infra-His şeritleri (ch6-bbb-strips, ch6-avnrt-2to1) | Bl.6 s.127-134 | K | LBBB AVRT (VA 120, RR 325 iken PVC sonrası 100/305) ve RBBB (değişmez) şeritleri. "QRS başlangıcından VA" ile "lokal CS V'den VA" kaliperleri. svt-dx'e "<35 ms hafif uzama → septal" seçeneği. Eşik olarak 35 ms (Kerr) ve kitabın en az 50 ms'si birlikte verilir. AVNRT 2:1: H-H = TCL, V-V = 2 x TCL | Lokal VA tuzağı ölçülebilir. 2:1 flutter ile karşılaştırma metni var | M | Y |
| WP29 | PEI ve PVC taraması (ch6-pei) | Bl.6 s.139-140 | E | `ep-maneuver-sim.js:84-89` sabit pull yerine eşikler: septal 35, sağ serbest duvar 60, sol lateral 85 ms, AVNRT'de 120 ms'nin üstü. LV site seçeneği. Miles 1986 `ep-references.js`'e | Sol lateralde PEI 80-90. AVNRT'de 120 ms'den önce ilerleme yok | M | Y |
| WP30 | AVNRT'de V pacing ile dissosiyasyon (ch6-v-pacing-dissociation-avnrt) | Bl.6 s.129-130 | K | Alt ortak yol bloğu varyantı. `ep-live-text.js:80,194` "yorumlanamaz" yerine "ventrikül dissosiye, AVRT dışlandı, AVNRT veya AT kalır". EP_COMPARE 'at-svt' satırı | Pacing sırasında A-A kaliperi PCL'ye değil TCL'ye eşit | M | O |
| WP31 | Kavşak taşikardisi / JET (ch6-dissociation-rule JET kısmı, ch9-04) | Bl.6 s.127-129; Bl.9 s.234-235 | E | `svt-dx-model.js:8` MECHANISMS'e 'jet'. V>A JET'i öne çıkarır. Canlı substrat: His bölgesi odağı, aralıklı VA bloğu, izoproterenole duyarlı. Geç PAC testi. `ep-task.js:19`'a eklenir. RF kavşak klibine bağlantı | V>A seçilince çelişki raporlanmaz. H-H sabit ve A'dan bağımsız | M | Y |
| WP32 | VT indüksiyon protokolü, özgüllük, karakterizasyon (ch7-pvs-protocol, ch7-specificity, ch7-vt-characterization) | Bl.7 s.154-159, 164 | K/E | `ep-live-maneuvers.js:206` planProtocol'e 6 aşama (S2@600 … S2S3S4@400). `ep-live-model.js:25` LIVE_SITES'a 'rvot'. Çok kısa üçüncü ekstrastimulusta polimorfik 4-8 vuruluk koşu. Koç özgüllük sınıfını verir. İndüklenen VT'de 12 kanal görüntüsü ve klinik VT ile pmap compare(). V1 terminal adlandırma kartı | vt-scar indükleyen aşamada durur. 'normal': "3 ekstrastimulus ve 2 sürüşte indüklenemez". Polimorfik koşu VT diye "çözülemez" | M-L | Y |
| WP33 | VT pace sonlandırma (ch7-pace-termination) | Bl.7 s.161-162 | K | `ep-live-model.js:264-269`: aralıkta ekstrastimulus ile sonlandırma; burst merdiveni (TCL-20, sonra 10'ar ms); ramp; TCL'nin %70-75'inin altında hızlanma veya VF. ICD ATP metni | Agresif burst hızlanma üretebilir. 360/280 örneği yeniden üretilebilir | M | Y |
| WP34 | BBR indüksiyon ve perturbasyon, fasiküler VT ayrıntıları (ch7-bbr-induction-perturbation, ch7-fascicular-details) | Bl.7 s.167-172 | K | `ep-cases-advanced.js:233-312`'ye 'bbr-induction' (VH yaklaşık 220) ve 'bbr-perturb' (HV 130-140 sabit, V*H değişken). Altı satırlı kriter tablosu. Ters BBR. Uzun PR'li sinüs LBBB. 'fvt-verapamil' ve 'fvt-va21' şeritleri. Çıkış ile giriş hedefi karşılaştırması | Kaliper sabit HV ve değişken VH'yi yeniden üretir | M | Y |
| WP35 | Fokal AT mekanizması (CH3-04, WP5'i tamamlar) | Bl.3 s.57-58 | E | Üç substrat: mikro-reentri (S2/S3 ile başlar ve biter, entrain edilir); tetiklenmiş (burst ile başlar, entrain edilmez, ikinci burst hızlandırır, Wenckebach); otomatik (yalnız izoproterenolle, overdrive baskılar). Tracing 3.2 şeridi. Koç karar kartı | Her substrat aynı protokole kitaptaki yanıtı verir | M | Y |
| WP36 | Entrainment temelleri ve klasik kriterler (CH3-10, CH3-11) | Bl.3 s.61-64 | K/E | `ep-flutter-circuit.js:231-290,267`: tek ekstrastimulusla reset eğrisi. (TCL-PCL) ve site mesafesine göre füzyon kesri. Son yakalanan vurunun flutter sekansı. Tracing 3.4 şeridi (LLRA 210-170). Kriter 3 şeması | PCL 10 ms kısaldıkça füzyon artar. Devre dışı sitede "none" yerine manifest füzyon | L | Y |
| WP37 | Atipik flutter ve krista (CH3-12, CH3-13, CH3-08) | Bl.3 s.59-60, 65-66 | K/E | Canlı 'flutter-atypical' substratı: perimitral, CL yaklaşık 200, HRA His'ten önce, CTI'da PPI uzun. "His A HRA'dan sonra ise CCW değil" kuralı. Flutterda krista boyunca kesikli fonksiyonel blok çizgisi ve çift potansiyel (`ep-flutter-view.js:3`). Atipik CL notu `eam3d-text.js`'e | CTI'da PPI-TCL 30'un üstünde. Çift potansiyel yalnız flutterda | M | Y |
| WP38 | Okuma sırası adımlayıcısı (ch9-01) | Bl.9 s.229-230 | K | svt-dx-recordings.js ve ep-task panelinde 7 kilitli adım: yüzey, A:V, atriyal sekans, ventriküler sekans, His ile HV/VA, hipotez, "her vuru açıklanıyor mu?". Geçişler vurgulanır | Tanıya atlanamaz. Yanlış adım gerekçeli geri bildirim alır | M | Y |
| WP39 | Yavaş yol ablasyonu: son noktalar, uyarılar, SP potansiyeli, iki-için-bir (ch8-04, ch8-05, ch4-sp-potentials, ch4-two-for-one) | Bl.8 s.185-188; Bl.4 s.74, 79-80 | K | `ep-live-model.js:343` sp=null yerine fp.erp 30-40 ms kısalır ve "modifiye" durum (artık sıçrama var, eko yok). Ablasyon sonrası koç notu. 'junctional-av-block' (A var, H/V yok, hemen dur) ve 'rf-pac-mimic' şeritleri. koch-sp'de SP morfolojisi yüksekliğe bağlı. His ötesinde RB potansiyeli. İki-için-bir şeridi | Ablasyondan sonra blok daha kısa S2'de. Artık sıçramada "ilaçla indüklenmiyorsa kabul" | M | Y |
| WP40 | Fokal haritalama: gezici kateter (ch8-11) | Bl.8 s.192-194 | K | amap'ta 3-4 site: Map d, Map p, Uni ve referans. Kavite potansiyeli. Kateter çarpması ektopisi tuzağı. RF'de önce akselerasyon, sonra sonlanma şeridi (`ves-loc-model.js:208-223` deseni ventrikül için zaten var) | Doğru site: en erken, distal proksimalden önce, keskin QS | M | Y |
| WP41 | AP haritalama dizisi, çoklu yol, ORT sırasında RF (ch8-13, ch8-14, ch8-15) | Bl.8 s.195-204 | K/E | `ap-ablation-recordings.js`: 3-4 anüler site (V deltadan 30 sonra / 10 sonra / 10 önce + QS). İki sol yol vakası. ORT sırasında RF: son olay V; RV pace ile entrain seçeneği. Posteroseptal kötü ve iyi site çifti | Öğrenci siteleri sıralar. Sonlanmada son olay V | M | O-Y |

### 2e. Büyük paketler (L)

| WP | Başlık | Kitap | Tür | Modül / yöntem | Kabul ölçütü | Efor | Değer |
|---|---|---|---|---|---|---|---|
| WP42 | Canlı refrakterlik fizyolojisi (CH2-03, CH2-06, CH2-07) | Bl.2 s.35-45, 51 | K/E | ERP_eff = ERP_base x (1 + 0.15 x (drive-600)/600). Latans L0·exp(-(c-ERP)/15), ERP'nin 40 ms yakınında. RBB ve LBB ERP'leri, aberan QRS (`ep-live-model.js:212-215`). Gap şerit çifti (S2 280 LBBB, H1H2 325 / S2 260 dar, H1H2 351). "İlk blokta ERP" kuralı. `ep-pacing-lab.js:27` "drive independent" yorumu düzeltilir | AERP 400'de 600'den kısa. VERP+10'da S2-V2 en az 40 ms uzun. Sürüş 500'de LBBB, sonra dar, sonra nodal blok; koç "gap" der | L | Y |
| WP43 | Protokol motoru (CH2-10, CH2-15, CH2-09, ch9-09, CH2-01) | Bl.2 s.20-24, 36, 47-51 | E/K | 'vabcl' (VA WCL). avbcl'de AH veya HV blok sınıfı, 'HPS hastalığı' substratı, taban 300 ms (`ep-live-maneuvers.js:198`). SNRT serisi 800-350, TRT, "ilk dönüş sinüs değilse ölçülemez" (:275-279). SACT: n = 0 S2, dört yanıt etiketi, giriş gecikmesi | Varsayılan VA WCL 300-350. HPS substratında "HV blok". SND'de CSNRT işaretlenir. Normalde SACT yaklaşık 75 | L | O-Y |
| WP44 | Minimum tanısal protokol, rehberli mod (CH2-11) | Bl.2 s.51-52 | E | Altı adımlı kontrol listesi ve sonuç sayfası. V-önce ile A-önce seçimi gerekçe geri bildirimi alır. WP42 ve WP43'e bağlı | Her substratta sayfa tamamlanır. va-block'ta "VA yok: AVRT/AVNRT olası değil" | L | Y |
| WP45 | Geniş QRS algoritması ve preeksite taşikardi sınıflaması (ch9-03, ch9-02, ch7-wct-is-it-vt, ch6-bystander-preexcitation, ch6-pathway-to-pathway, ch9-08, ch6-antidromic-proof, ch9-07) | Bl.9 s.230-235; Bl.7 s.159; Bl.6 s.145-152 | E/K | Yeni wct-dx sekmesi (svt-dx deseninde). Canlı 'vt-scar-va' (1:1 konsantrik VA) ve HRA overdrive ile dissosiyasyon. Aberan RSPV AT vakası (CS bipolleri 10 ms içinde). Bystander AVNRT. Yoldan yola şeridi. Antidromik sırasında PAC manevrası. RB → His d → His p sırası. His kateteri pozisyon tuzağı. "Destekler ama kanıtlamaz" listesi | Fig 9c dipnotlarının her biri dışla/destekle etkisi olarak test edilir. "1:1 VA VT'yi dışlamaz" ipucu var | L | Y |
| WP46 | İdiyopatik VT substratları ve ilaçları (ch7-idiopathic-induction) | Bl.7 s.158-167 | E | 'vt-rvot' (PES ile indüklenmez; izoproterenol ile burst/uzun-kısa indükler; adenozin sonlandırır) ve 'vt-fascicular' (verapamil). DRUGS'a verapamil ve beta-bloker. Stimülatöre uzun-kısa seçeneği | Koç PES'in neden başarısız olduğunu ve hangi yardımcının işe yaradığını açıklar | L | Y |

### 2f. Orta değer, orta efor

| WP | Başlık | Kitap | Tür | Modül / yöntem | Kabul ölçütü | Efor | Değer |
|---|---|---|---|---|---|---|---|
| WP47 | Stimülatör (ch1-stimulator-threshold-output, ch1-stimulator-sensed-modes, CH2-16) | Bl.1 s.10; Bl.2 s.49, 52 | E/K | mA ve darbe genişliği, "Eşik ölç", eşik altında capture yok, 2x eşik koçu. `ep-live-stim.js:12-13`'te n = 0 (sensed S2). İnhibe ve sabit mod. Step-up yönü. Uzun-kısa ön ayarı. `eam3d-text.js:207,423`'teki sabit etiket değişir | Eşik siteye göre değişir. Sabit modda yarışan vurular olur. Step-up dekremanla aynı VERP'i verir | M | O |
| WP48 | Sinüs bölgesi taşikardileri (CH3-01, CH3-02, CH3-03) | Bl.3 s.55-56 | K/E | 'sinus-node-reentry' substratı (S2 280-340 aralığında indüklenir, CL 450, burst sonlandırır). Tracing 3.1 şeridi. İzoproterenolde sinüs CL'si kademeli artar. Overdrive baskılar ama sonlandırmaz. IST kartı (`svt-dx-text.js`) | İzoproterenollü sinüs taşikardisinde "sonlandı" durumu hiç çıkmaz | M | O |
| WP49 | Dört kateterle atriyal lokalizasyon (CH3-06) | Bl.3 s.57 | K | `ep-origin.js:43-51`'e high LA (CS bipolleri yaklaşık 5 ms içinde), orta/alt RA, LRA kanalı. RSPV'de HRA CS'den önce. Altı kurallı kart | Çubuk grafik her deseni yeniden üretir | M | O |
| WP50 | İnsizyonel flutter (CH3-15, ch8-18) | Bl.3 s.66; Bl.8 s.213, 226 | E | eam3d'ye 'RA lateral atriyotomi' senaryosu: skar çizgisinde çift potansiyel; skar-IVC hattı. Dual-loop CTI notu | Yalnız CTI hattı sonlandırmaz. Skar-IVC hattı sonlandırır | L | O |
| WP51 | AF (CH3-16, CH3-17, ch1-incidental-af-induction) | Bl.3 s.67-68; Bl.1 s.4 | E/K | afmap'e CV, ERP ve boyut kolları, dalga boyu, dalgacık sayısı. Kanal başına AF üreteci (CS distal düzenli yaklaşık 150, HRA düzensiz). İletilen V'de H. Agresif atriyal stimülasyonda olasılıksal AF (tohum seçeneği) | CS distal CL SD'si HRA'dan düşük. Uzun ERP AF'yi sonlandırır | M | O |
| WP52 | Kateter yerleşimi alıştırması (ch1-catheter-placement-landmarks) | Bl.1 s.6-8 | K | eam3d PA/LAO'da sürükle ve bırak. Sinyale dayalı geçme kuralları. PA'da CS proksimal bipol vertebra kenarında. Erişim yolu metni | Her kateterin anatomik ve sinyal tabanlı geçme kuralı var | M | O |
| WP53 | AV kavşak ablasyonu ve pacing stratejisi (ch8-02, ch8-03) | Bl.8 s.179-182 | E | 'Kalıcı AF, hızlı yanıt' substratı. RF zaman çizelgesi: kavşak ritmi, Wenckebach, 10-20 s sonra tam blok, RV yedek pacing. koch-sp'de "AV kavşak" modu. VVIR ile DDD+mod değişimi ve 80-90/dk soruları | Blok yalnız doğru bölgede sürekli RF ile. Erken durunca toparlanma | M | O |
| WP54 | RF biyofiziği, uç tasarımı, test lezyonu kuralı, kriyo haritalama (ch8-08, ch8-09, ch8-10, ch8-19) | Bl.8 s.177-178, 208, 222-223 | K/E | `eam3d-rf-model.js:7-40,178-190`'a sıcaklık kontrol modu, 50 C izotermi, düşük akımda empedans artışı ve kesme, 4 mm / 8 mm / irrige seçici, pektinat sırt segmentleri. Canlı lab: etki zamanı kaydedilir, kısa RF'de "yaralı" lezyon 30 dk sonra döner; kriyo haritalama -20/-30 C'de geri dönüşlü | 4 mm'de CTI sırtında boşluk kalır. Kriyo haritalamadaki AV blok durdurunca düzelir | M | O |
| WP55 | CTI ablasyon tekniği (ch8-17) | Bl.8 s.206-212 | K | Segmental hat: ABL d'de V baskın, sonra yalnız A, sonra hiçbiri. CS pace sırasında son boşluk kapanınca Halo dönüşü. Ardından LRA pace istemi. "CTI bloğu AF'yi önlemez" notu | Blok yalnız tüm segmentler yanınca. Çift yönlü blok için LRA gerekir | M | O |

### 2g. Düşük değer metin paketleri

| WP | Başlık | Kitap | Tür | Modül / yöntem | Kabul ölçütü | Efor | Değer |
|---|---|---|---|---|---|---|---|
| WP56 | Pratik ve klinik kartlar (ch1-prep-drugs-sedation, ch1-surface-electrode-skin-prep, ch7-cardioversion-practice, ch7-pvs-indications, CH2-19, CH2-08, ch6-preexcited-af-threshold) | Bl.1 s.4-5, 11; Bl.2 s.17, 28, 46; Bl.6 s.145; Bl.7 s.154, 161 | E/K | Ön kontrol listesi (ilaç kesme 4 yarı ömür, sedasyon, dispersif plak). Cilt hazırlığı maddesi WCT gürültüsünü değiştirir. Senkron kardiyoversiyon ve amnezik sedasyon. PVS amaçları. Sedasyona bağlı uzun AH ve atropin. Süpernormalite öncesi ayırıcı (gap, önceki CL, faz 4, peeling back). Preeksite AF'de tarihsel <200 ms ile ESC 2019'un ≤250 ms'si ve "tüm kaydı tara" uyarısı | Kartlar TR ve EN. Sabit kılavuz sınıfı iddiası yok | S | D |
| WP57 | Ablasyon tarihçesi ve teknoloji kartları (ch8-07, ch8-12, ch8-16, ch8-21) | Bl.8 s.183-196, 222-226 | E/K | Hızlı yol ablasyonu (AH 65'ten 180'e) ve neden bırakıldığı. P dalgası pace map sınırı. Sol AV oluk kesiti (CS, sirkumfleks, yağ yastığı) ve retrograd aort riskleri. Temaslı, basket ve temassız haritalama tablosu | Metin iki dilde. Simülasyon gerekmez | S | D |

## 3. Faz önerisi

**Her fazda ortak kurallar:**
- Bir faz en fazla 5 dosyaya dokunur; test dosyaları da sayılır.
- Her faz kendi commit'idir. Bir sonraki faza onaydan sonra geçilir.

**Her fazdan sonra koşulacak doğrulama:**
1. `node scripts/eps/run-tests.mjs`. Bu betik tüm `src/eps` ve `scripts/eps` dosyalarında `node --check` çalıştırır, uzun tire taraması yapar ve tüm `test-*.mjs` testlerini koşar.
2. Fazın kendine özgü testi.
3. İlgili Playwright betiği (`scripts/eps/*-browser.cjs` veya `npm run eps-browser`).

Projede tip denetleyici yok. Sözdizimi denetimi `node --check` ile yapılıyor.

**Şerit konvansiyonu.** `ep-cases.js` ve `ep-case-text.js` 800 satıra yakın. Bu yüzden yeni şeritler F20'de açılan `src/eps/ep-cases-dx.js` ve `ep-case-text-dx.js` dosyalarına eklenir. Tabloda bu dosyalar `*` ile işaretli.

| Faz | WP | Dosyalar (en fazla 5) | Özgül doğrulama |
|---|---|---|---|
| F0 | Hazırlık (STEP 0) | ep-live-model.js, ep-live-panel.js, ep-cases.js, ep-case-text.js, egm-basics-panel.js. Yalnız ölü kod, kullanılmayan export ve debug temizliği | Davranış değişmez. run-tests ve `npm run eps-browser` yeşil |
| **Dalga A: hatalılar** | | | |
| F1 | WP1, WP4 | ep-live-model.js, ep-live-substrates.js, ep-live-text.js, test-ep-live.mjs, test-ep-live-maneuvers.mjs | VA en az 40 ms artar, konsantrik. ort-left ve pjrt değişmez. Kaçış dar ve His'li. Playwright: test-ep-live-browser.cjs |
| F2 | WP2, WP3 | ep-maneuver-sim.js, ep-case-text.js, wct-entrain-recordings.js, test-ep-sim.mjs, test-wct-entrain.mjs | -30/-60 ms durumları. Metinde BBR istisnası. test-ep-labs-browser.cjs |
| F3 | WP5 (metin), WP6, WP7, WP9 | svt-dx-model.js, svt-dx-text.js, ep-live-text.js, conduction-text.js, test-svt-dx.mjs | Flutter elenmez. "50-120" yok. test-conduction.mjs, test-svt-recordings-browser.cjs |
| **Dalga B: hızlı kazanımlar** | | | |
| F4 | WP8 (sayısal), WP11 | ep-cases.js, ep-maneuver-sim.js, ep-case-text.js, test-ep-cases.mjs, test-ep-sim.mjs | ΔS-A en az 50. A, V'den fazla ilerler |
| F5 | WP10 | eps-standard-recordings.js, ep-live-maneuvers.js, ep-live-text.js, test-eps-standard-recordings.mjs, test-ep-live-maneuvers.mjs | A1A2 ve S2 iki sütun. Önceki CL çipi |
| F6 | WP15, WP16 | egm-basics-model.js, egm-basics-panel.js, egm-basics-text.js, ep-live-substrates.js, test-egm-basics.mjs | RRP > FRP > ERP. HRA-His en az 30. test-ep-lessons-browser.cjs |
| F7 | WP12 | svt-dx-model.js, svt-dx-text.js, ep-case-text.js, test-svt-dx.mjs | Eksantrik seçilince yalnız AT ve AVRT kalır |
| F8 | WP13, WP14 | ves-loc-text.js, test-ves-loc.mjs, ep-live-model.js, ep-live-text.js, test-ep-live.mjs | 3 vurudan kısa koşu indüksiyon sayılmaz. test-ves-browser.cjs |
| F9 | WP17 | egm-basics-text.js, ep-live-maneuvers.js, ep-live-text.js, test-egm-basics.mjs, test-ep-live-maneuvers.mjs | Aralık testi. S1 600'e karşı 400 uyarısı |
| F10 | WP18 | ep-zone-text.js, wpw-loc-text.js, src/koch-sp-panel.js, src/koch-sp-text.js, scripts/test-koch-sp.mjs | Risk okuması yükseklikle değişir. scripts/test-koch-sp-browser.cjs |
| F11 | WP19 | ep-cases.js, ep-case-text.js, ep-live-substrates.js, test-ep-cases.mjs, test-ep-live.mjs | AH/HA kaliperleri His olaylarına oturur |
| **Dalga C: orta efor, yüksek değer** | | | |
| F12 | WP20a | recording-model.js, recording-panel.js, recording-text.js, recording-draw.js, test-recording.mjs | His metriği %30'un altında, ringing var. 20 Hz'de artefakt 15 ms'den geniş |
| F13 | WP20b | recording-lessons.js, recording-text.js, recording-panel.js, test-recording.mjs, test-recording-browser.cjs | Tümü 30 Hz'de P/T yaklaşık 0. Normal ön ayar ham şekle eşit |
| F14 | WP21 | ep-live-substrates.js, ep-live-model.js, ep-live-text.js, ep-live-panel.js, test-ep-live-drugs.mjs | Bolus penceresi açılır ve kapanır. Köken geçişi |
| F15 | WP22 (canlı) | ep-live-model.js, ep-live-substrates.js, ep-live-text.js, test-ep-live.mjs, test-ep-live-maneuvers.mjs | VH ve HA sütunları. Dual yolda en az 50 ms sıçrama |
| F16 | WP23a, WP26 (koç AH) | ep-live-substrates.js, ep-live-model.js, ep-live-coach.js, ep-live-text.js, test-ep-live.mjs | Konsantrik → eksantrik → geç konsantrik |
| F17 | WP23b, c | svt-avrt-localizations.js, ep-maneuver-sim.js, ep-case-text.js, test-ep-sim.mjs, test-svt-recordings-browser.cjs | Apeks ile bazal S-A ayrımı |
| F18 | WP25 | ep-pacing-lab.js, ep-pacing-text.js, test-ep-pacing.mjs, atypical-ap-phenomena.js, test-atypical-ap.mjs | Latent: HRA'dan delta yok, CS'den var |
| F19 | WP24 (canlı) | ep-live-substrates.js, ep-live-text.js, test-ep-live.mjs | Delta kaybı ile ORT aynı anda |
| F20 | Şerit paketi 1 (WP24 His ekstrasistolü, WP8 RV apeks kanalı, WP22 infra-His, WP39 iki-için-bir) | ep-cases-dx.js* (yeni), ep-case-text-dx.js* (yeni), ep-cases.js (kayıt), ep-beats.js, test-ep-cases.mjs | Şeritler doğrulanır. test-ep-labs-browser.cjs |
| F21 | WP26 | svt-dx-model.js, svt-dx-text.js, ep-cases-dx.js*, ep-case-text-dx.js*, test-svt-dx.mjs | Onset grubu. Son olay kaliperi |
| F22 | WP27 | ep-cases-dx.js*, ep-case-text-dx.js*, ep-maneuver-sim.js, ep-task.js, test-ep-task.mjs | HH→AA korelasyonu. Beş yönlü CS os |
| F23 | WP28 | ep-cases-dx.js*, ep-case-text-dx.js*, svt-dx-model.js, svt-dx-text.js, test-ep-cases.mjs | Lokal VA tuzağı. H-H = TCL |
| F24 | WP29 | ep-maneuver-sim.js, ep-case-text.js, ep-references.js, test-ep-sim.mjs, test-ep-references.mjs | PEI 80-90. AVNRT'de 120'nin üstü |
| F25 | WP30 | ep-maneuver-sim.js, ep-live-maneuvers.js, ep-live-text.js, ep-case-text.js, test-ep-live-maneuvers.mjs | Pacing sırasında A-A = TCL |
| F26 | WP31 | svt-dx-model.js, svt-dx-text.js, ep-live-substrates.js, ep-live-text.js, test-svt-dx.mjs | V>A'da JET önde, çelişki yok |
| F27 | WP32a | ep-live-maneuvers.js, ep-live-model.js, ep-live-text.js, ep-live-panel.js, test-ep-live-maneuvers.mjs | Aşamada durur. Polimorfik koşu VT sayılmaz |
| F28 | WP32b | ep-live-panel.js, ep-live-text.js, ves-loc-text.js, test-ep-live.mjs, test-ep-live-browser.cjs | 12 kanal görüntüsü. Klinik ile klinik dışı ayrımı |
| F29 | WP33 | ep-live-model.js, ep-live-substrates.js, ep-live-stim.js, ep-live-text.js, test-ep-live.mjs | Agresif burst hızlandırır |
| F30 | WP34, WP3 (HV sinüs kaliperi) | ep-cases-advanced.js, ep-case-text.js, test-ep-advanced.mjs | HV sabit, VH değişken |
| F31 | WP35 (WP5'i kapatır) | ep-live-substrates.js, ep-live-model.js, ep-live-text.js, ep-cases-advanced.js, test-ep-live.mjs | Üç mekanizma üç ayrı yanıt verir |
| F32 | WP36a | ep-flutter-circuit.js, ep-flutter-view.js, ep-live-text.js, ep-cases-dx.js*, test-ep-flutter-circuit.mjs | Reset eğrisi. Füzyon PCL ile artar |
| F33 | WP36b | ep-cases-dx.js*, ep-case-text-dx.js*, ep-flutter-circuit.js, test-ep-flutter-circuit.mjs, test-ep-cases.mjs | Kriter 3 şeridi. Koç kriteri adlandırır |
| F34 | WP37 | ep-flutter-view.js, ep-live-substrates.js, ep-cases-dx.js*, ep-case-text-dx.js*, test-ep-flutter-circuit.mjs | CTI'da PPI-TCL 30'un üstünde. Çift potansiyel |
| F35 | WP38, WP31 (ep-task) | svt-dx-recordings.js, ep-task.js, ep-task-text.js, test-ep-task.mjs, test-svt-recordings-browser.cjs | Adımlar kilitli |
| F36 | WP39a | ep-live-model.js, ep-live-coach.js, ep-cases-dx.js*, ep-case-text-dx.js*, test-ep-live.mjs | Ablasyondan sonra blok daha kısa S2'de |
| F37 | WP39b, WP53 (koch) | src/koch-sp-model.js, src/koch-sp-egm.js, src/koch-sp-text.js, src/koch-sp-panel.js, scripts/test-koch-sp.mjs | SP morfolojisi yüksekliğe bağlı. RB potansiyeli. koch-sp-browser |
| F38 | WP40 | amap-model.js, amap-text.js, ep-cases-advanced.js, ep-case-text.js, test-amap.mjs | Site seçim kuralı. test-amap-interactions-browser.cjs |
| F39 | WP41 | ap-ablation-recordings.js, ap-ablation-panel.js, ep-cases-dx.js*, ep-case-text-dx.js*, test-ap-ablation.mjs | Site sıralaması. İki yollu vaka |
| **Dalga D: büyük paketler** | | | |
| F40 | WP42a (restitüsyon, latans) | ep-live-model.js, ep-live-substrates.js, ep-live-maneuvers.js, ep-live-text.js, test-ep-live.mjs | AERP(400) < AERP(600). S2-V2 en az 40 ms uzar |
| F41 | WP42b (dal ERP, gap) | ep-live-model.js, ep-live-substrates.js, ep-live-text.js, eps-standard-recordings.js, test-ep-live.mjs | LBBB, sonra dar, sonra blok; "gap" etiketi |
| F42 | WP43a | ep-live-maneuvers.js, ep-live-substrates.js, ep-live-text.js, ep-live-panel.js, test-ep-live-maneuvers.mjs | VA WCL 300-350. HV blok sınıfı |
| F43 | WP43b | ep-live-maneuvers.js, ep-live-model.js, ep-live-text.js, eps-standard-recordings.js, test-ep-live-maneuvers.mjs | TRT. "Ölçülemez". SACT yaklaşık 75 |
| F44 | WP44 | ep-live-protocol-guide.js (yeni), ep-live-panel.js, ep-live-text.js, test-ep-live-maneuvers.mjs, test-ep-live-browser.cjs | Her substratta sonuç sayfası dolar |
| F45 | WP45a | wct-dx-model.js, wct-dx-text.js, wct-dx-panel.js (yeni), sekme kaydı dosyası, test-wct-dx.mjs (yeni) | Fig 9c kural testleri |
| F46 | WP45b | ep-live-substrates.js, ep-live-text.js, wct-entrain-recordings.js, test-ep-live.mjs, test-wct-entrain.mjs | 1:1 VA'lı VT. Overdrive ile dissosiyasyon |
| F47 | WP45c | ep-cases-dx.js*, ep-case-text-dx.js*, ep-strip-links.js, test-ep-cases.mjs, test-ep-strip-links.mjs | RSPV AT, bystander ve yoldan yola şeritleri |
| F48 | WP45d | ep-maneuver-sim.js, ep-case-text.js, ep-cases-dx.js*, test-ep-sim.mjs, test-ep-cases.mjs | PAC V'yi ilerletir, septal A sabit. Geçersiz durumlar |
| F49 | WP46 | ep-live-substrates.js, ep-live-model.js, ep-live-text.js, ep-live-stim.js, test-ep-live-drugs.mjs | RVOT VT izoproterenol ile indüklenir, adenozin sonlandırır |
| **Dalga E: orta değer** | | | |
| F50 | WP47 | ep-live-stim.js, ep-live-model.js, ep-live-panel.js, ep-live-text.js, test-ep-live-stim.mjs | Eşik altında capture yok. Sensed S2 çalışır |
| F51 | WP48 | ep-live-substrates.js, ep-live-model.js, ep-live-text.js, svt-dx-text.js, test-ep-live.mjs | Sinüs taşikardisinde "sonlandı" hiç çıkmaz |
| F52 | WP49 | ep-origin.js, ep-origin-text.js, ep-activation-map.js, test-ep-origin.mjs | Altı desen |
| F53 | WP50, WP37 (CH3-13 notu) | eam3d-model.js, eam3d-survey-model.js, eam3d-text.js, eam3d-rf-model.js, test-eam3d.mjs | Skar-IVC hattı sonlandırır |
| F54 | WP51a | afmap-model.js, afmap-text.js, afmap-panel.js, test-afmap.mjs | ERP uzayınca AF biter |
| F55 | WP51b | ep-live-model.js, ep-live-substrates.js, ep-live-text.js, ep-cases-dx.js*, test-ep-live.mjs | CS SD < HRA SD. Tohumlu AF |
| F56 | WP52, WP47 (eam3d etiketi) | eam3d-anatomy.js, eam3d-panel.js, eam3d-text.js, test-eam3d.mjs, test-eam3d-browser.cjs | Geçme kuralları. Vertebra işareti |
| F57 | WP53 (canlı) | ep-live-substrates.js, ep-live-model.js, ep-live-text.js, ep-cases-dx.js*, test-ep-live.mjs | Blok yalnız sürekli RF ile |
| F58 | WP54a | eam3d-rf-model.js, eam3d-rf-console.js, eam3d-rf-text.js, test-eam3d-rf.mjs | Düşük akımda kesme. 8 mm boşluğu kapatır |
| F59 | WP54b, WP41 (canlıda ORT sırasında RF) | ep-live-model.js, ep-live-panel.js, ep-live-text.js, test-ep-live.mjs | Kısa RF sonrası nüks. Kriyo geri dönüşlü. Son olay V |
| F60 | WP55 | ep-flutter-circuit.js, ep-flutter-view.js, ep-live-text.js, ep-case-text.js, test-ep-flutter-circuit.mjs | Halo dönüşü. LRA istemi |
| **Dalga F: metin** | | | |
| F61 | WP56 | ep-live-text.js, recording-text.js, atypical-ap-phenomena.js, ep-case-text.js, test-atypical-ap.mjs | Kartlar iki dilde |
| F62 | WP57 | wpw-kent-basics.js, wpw-loc-text.js, eam3d-text.js, ep-pvi-panel.js, pmap-text.js | test-wpw-loc, test-eam3d, test-ep-pvi, test-pmap, test-wpw-visual-browser.cjs |

**Bağımlılıklar:**
- WP1 (F1), WP23 (F16) ve WP22 (F15) için ön koşuldur.
- WP42 (F40-41) WP44'ten önce gelir. Uzun-kısa ile aberasyon (WP47) ve AV nod gap (latans) için de gereklidir.
- WP43 (F42-43) WP44'ten önce gelir.
- WP5'in kalıcı çözümü F31'dir.
- F20 yeni şerit dosyalarını açar. Sonraki şerit fazları bu dosyalara yazar.

## 4. Kapsam dışı ya da reddedilen iddialar

**Zaten kapsanıyor:**
- ch1-filter-numbers-conventions: bipolar 30-500, unipolar en fazla 1-2 Hz.
- ch1-display-sweep-trigger: 200 mm/s, kanal aç/kapa.
- CH2-13: QRS ve QTc, ecg-qt-lab içinde.
- CH2-20: 8 vuruluk sürüş.
- CH3-09: V1'de F polaritesi.
- ch9-12: yüzey EKG normal değerleri.

**Kapsam dışı:**
- ch1-lab-equipment-staffing: lab yerleşimi, personel, radyasyon.
- ch8-20: DC şok ablasyonu (tarihsel).

**Kısmen reddedilen ya da düzeltilen iddialar:**
- "Hatalı"dan "kısmi"ye düşenler: CH2-05, CH2-12, ch5-g09, ch6-dissociation-rule. Bunlar sayı veya ifade düzeltmesi olarak WP8, WP9 ve WP10'da.
- CH3-13 hatalı değil. Uygulama ablasyon sonrası skar flutter'ını modelliyor ve bu flutter'ın daha yavaş olması makul. WP37'de yalnız bir not eklenecek.
- ch1-filter: "Hiçbir yerde yüzey EKG filtrelenmiyor" iddiası yanlış. `src/ecg/ecg-recording-model.js:130-141` yüzey derivasyonlarını filtreliyor.
- ch6-termination: "Hiç sonlanma kaydı yok" iddiası yanlış. `at-markowitz-recordings.js` içinde 'at-adenosine-triggered' var.
- CH3-06: anteroseptal (para-Hisian) AT zaten kapsanıyor.
- ch7-pace-termination: ipucu ile model arasındaki "uyumsuzluk" gerçek değil (300 ms atpCl 320'nin altında, sonlandırıyor).
- ch8-11: ventrikül için gezici kateter zaten var (ves-loc).
- ch8-12: derivasyon başına uyumsuzluk listesi zaten var (pmap).
- ch8-13: "25-30 ms evrensel eşik değil" uyarısı zaten var.
- ch8-16: transseptal risk ve heparin, transseptal modülünde var.
- ch8-21: lazer, mikrodalga ve temassız dizi büyük ölçüde artık kullanılmıyor.
- ch4-dual-retro: retrograd sıçrama tümden imkansız değil, yalnız 700 ms'nin altındaki sürüşlerde imkansız.
- ch6-bbb-strips: 35 ms eşiği (Kerr) savunulabilir.
- ch6-preexcited-af-threshold: ESC 2019'un ≤250 ms eşiği hata değil.
- ch9-10: AVN_ERP 240 bir öğretim değeri, hata değil.
- ch7-cardioversion-practice: sinyal yorumuna marjinal katkısı var. Düşük öncelikte (WP56).

Değiştirilecek çekirdek dosyalar `/Users/yh/Documents/projects/3d card visualization/src/eps/` altında: ep-live-model.js, ep-live-substrates.js, ep-live-text.js, ep-live-maneuvers.js, ep-maneuver-sim.js, ep-case-text.js, ep-cases.js, svt-dx-model.js, svt-dx-text.js. Testler `/Users/yh/Documents/projects/3d card visualization/scripts/eps/` altında; koch-sp testleri `scripts/` altında.
