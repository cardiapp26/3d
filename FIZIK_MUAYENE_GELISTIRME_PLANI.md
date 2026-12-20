# Fizik Muayene Modülü İyileştirme Planı

**Tarih:** 19 Aralık 2026  
**Yetki seviyesi:** `review_only` (yalnız planlama; kod tabanında değişiklik yapılmadı).  
**Kapsam:** mod 08, `exam/` sayfası (oskültasyon, manevralar, venöz basınç alt sekmeleri).  
**Referans fikir kaynağı:** https://exam.ventriculus.org/ ("Ventriculus Cardiac Exam"). Site kopyalanmaz; yalnız fikir alınır. Referans sitenin özellikleri kullanıcının incelemesinden aktarıldı, bu plan için siteye ayrıca bakılmadı.  
**Temel durum ölçümü (19 Aralık 2026):** `node scripts/test-exam.mjs`, `test-exam-panel.mjs`, `test-exam-acute-valves.mjs`, `test-jvp.mjs`, `test-jvp-timeline.mjs` geçti. Tarayıcı testleri (`test-jvp-browser.cjs`, `test-auscultation.cjs`) çalıştırılmadı.

---

## 1. Mevcut durum özeti

### 1.1 Sayfa ve bağlantı
- `exam/index.html` tek satırlık kabuktur; `data-cardia-page="exam"` ile `src/main.js` yüklenir. Fizik muayeneye özgü işaretleme yoktur.
- `src/main.js:788-803` `createExamMode` çağrısını kurar: `onArea` 3B işaretçiyi seçer, `onOpenCath` kateter olgusunu açar, `onView` ders adımını sekmeye taşır.
- `src/main.js:820-829` `openJvpCase` JVP senaryosunu ders adımına bağlar; `src/main.js:1328` `?jvp=` URL parametresini okur.
- `src/main.js:559` `ausc-<alan>` seçimini `examMode.focusArea` ile panele iletir; `src/main.js:733` her karede `examMode.tick(state)` çağrılır.
- Ders içeriği `src/content.js:1591-1640` içindedir: TR ve EN, 18 adım, üç bölüm (`examView`: `auscultation`, `maneuvers`, `jvp`).

### 1.2 Mod ve alt sekmeler
- `src/exam-mode.js:27` üç alt sekme kurar: oskültasyon, manevralar, JVP. Oskültasyon ve manevralar aynı paneli (`createExamPanel`) paylaşır; `setSection` (`src/exam-panel.js:442-446`) yalnız grupları gizler.
- `src/exam-mode.js:49-60` akut kapak acilleri karşılaştırmasını oskültasyon sekmesine ekler; aynı anda tek ses kaynağı çalar.
- `src/exam-mode.js:61-68` JVP panelini kurar; panel 3B kalbin saatini `seekCycle`, `setBeating`, `setCycleSpeed` ile sürer.

### 1.3 Bulgular (lezyonlar)
`src/exam-findings.js:27-195` içinde 13 bulgu vardır:
- Referans: `normal`.
- Sistolik: `hocm`, `aortic_stenosis`, `mitral_regurgitation`, `vsd`, `mvp`, `acute_mitral_regurgitation`, `tricuspid_regurgitation`, `pulmonic_stenosis`, `innocent`.
- Diyastolik: `aortic_regurgitation`, `mitral_stenosis`, `acute_aortic_regurgitation`.
- Her bulgu `area`, `radiation` (yalnız serbest metin), `shape`, `grade`, `pitch`, `sounds`, `sensitivity`, `expected` (ders kitabı yanıtı) ve gerektiğinde `lembo` (Lembo 1988 duyarlılık ve özgüllük) taşır.
- ASD, akut perikardit, tamponad ve konstriktif perikardit oskültasyon bulgusu olarak yoktur. Tamponad ve konstriksiyon yalnız JVP örüntüsü olarak vardır (`src/jvp-physiology.js:56-65`).

### 1.4 Odaklar
- `src/exam-findings.js:15-21` beş odak tanımlar: aort, pulmoner, Erb, triküspit, mitral. Aksilla, karotis ve sırt odağı yoktur.
- `src/chest-surface.js:41-47` her odağı (taraf, hat, interkostal aralık) adresiyle göğüs düzlemine yerleştirir; `src/auscultation-points.js:21-26` 3B konumu üretir, `chestGuides` sternal kenar, interkostal çentik ve midklaviküler hattı çizer.
- **Önemli eksik:** odak seçimi sesi ve fonokardiyogramı değiştirmez. `audioParams` (`src/exam-panel.js:165-173`) `areaId` almaz; alan tıklaması (`src/exam-panel.js:402-408`) yalnız vurguyu değiştirir. Her odakta aynı üfürüm aynı şiddetle duyulur.

### 1.5 Manevra, pozisyon, solunum
- `src/exam-physiology.js:17` altı belirleyici tanımlar: `preload`, `rightReturn`, `afterload`, `contractility`, `hr`, `proximity`; `lvSize` türetilir (`:88`).
- `src/exam-physiology.js:33-77` 15 manevra tanımlar: istirahat, inspiryum, ekspiryum, Valsalva ıkınma ve bırakma, ayağa kalkma, çömelme, pasif bacak kaldırma, el sıkma, geçici arteriyel oklüzyon, amil nitrit, ekstrasistol sonrası atım, fenilefrin, sol lateral dekübit, kısa egzersiz.
- Manevralar başlangıç, sürdürme ve düzelme zaman çizelgesiyle oynar (`maneuverLevel`, `:101-107`); panelde ilerleme çubuğu vardır.
- Solunum ve pozisyon ayrı eksen değildir: inspiryum, ekspiryum ve sol lateral dekübit birer manevradır. Bu yüzden "Valsalva + sol lateral" veya "çömelme + ekspiryumda tutma" birleşimi kurulamaz. Öne eğik oturma, ekspiryumda tutma ve inspiryumda tutma yoktur.
- HOKM için dinamik LVOT gradyanı (`lvotGradient`, `:126-131`), gösterge ve şematik SAM çizimi vardır (`src/exam-panel.js:38-71`).
- Manevra `hr` belirleyicisini değiştirir, fakat 3B kalbin hızı (`heart.setBpm`, `src/heart.js:1575`) değişmez. Panelde KB ve HR sayısı gösterilmez.

### 1.6 Ses üretimi
- `src/exam-audio.js` tarayıcıda Web Audio sentezi kullanır; dosya yoktur. Kalp sesleri kısa sinüs "thump"larıdır (`:18`, `:76-97`); üfürüm, filtrelenmiş beyaz gürültüdür ve kazancı `murmurEnvelope` ile her atımda biçimlenir (`:99-112`).
- Frekans karakteri `PITCH_FILTERS` tablosundan gelir (`:21-29`). Çan ve diyafram seçimi, ses düzeyi ve "sesleri etiketle" seçeneği yoktur. Ses yalnız açık ve kapalıdır.
- S2 ayrılması fazla bağlıdır (`src/exam-findings.js:260`). 72/dk için hesaplanan değerler: normalde istirahat ve ekspiryumda 10 ms, inspiryumda 27,6 ms; pulmoner darlıkta 41,9 ms ve 53,6 ms. Ekspiryum istirahatten dar değildir (`max(0, rightReturn)`). Sabit ayrılma (ASD) ve paradoks ayrılma yoktur. Panel ayrılmayı ms olarak yazmaz.

### 1.7 Fonokardiyogram ve şerit
- `sampleExamStrip` (`src/exam-panel-parts.js:127-153`) iki atımlık üfürüm, kalp sesleri ve EKG örnekler; `paintPhono` (`:317-327`) sistol bandıyla çizer; imleç ortak kalp saatinden gelir (`src/exam-panel.js:337-340`).
- Karotis nabız trasesi ve JVP trasesi oskültasyon şeridinde yoktur. JVP kendi panelinde EKG ve S1/S2 ile ayrı çizilir (`src/jvp-panel.js:348-394`).

### 1.8 JVP ile oskültasyon aynı modelden mi besleniyor?
- **Hayır.** İkisi aynı kalp saatini (`CYCLE_SYNC`, `phaseToTime`) paylaşır, fakat aynı hasta durumunu paylaşmaz. Oskültasyon bulgusu `FINDINGS`, JVP örüntüsü `JVP_SCENARIOS` ile ayrı seçilir. Aort darlığı seçilince JVP değişmez.
- JVP'nin üç senaryosu (normal, konstriksiyon, tamponad) ortalama RA basıncını `hemo-scenarios.js` dosyasından alır (`src/jvp-physiology.js:86-89`); kateter modülüyle çapraz bağ vardır (`src/jvp-panel.js:91-92`, `src/hemo-mode.js:4`).
- JVP solunumu (`exp`, `insp`) ile oskültasyon solunumu (manevra) birbirinden bağımsızdır.

### 1.9 Test, quiz, dil
- Test ve quiz modu yoktur. "Gizli hasta", skor veya cevapları gizleme seçeneği yoktur. Ders adımları (`src/content.js`) rehber işlevi görür, fakat lezyon başına adım adım odak turu değildir.
- Dil: her metin `{ tr, en }` nesnesi veya `TEXT`, `JVP_TEXT`, `ACUTE_TEXT` tablosudur (`src/exam-panel-parts.js:12-87`, `src/jvp-content.js:16-153`). `setLanguage` tüm panelleri yeniden çizer.
- Birim testleri: `scripts/test-exam.mjs` (73 beklenen yanıt, ayırt edici manevralar, LVOT), `test-exam-panel.mjs`, `test-exam-acute-valves.mjs`, `test-jvp.mjs`, `test-jvp-timeline.mjs`; hepsi `npm test` içindedir. Tarayıcı testi: `test-jvp-browser.cjs` (`npm run test:jvp`). `scripts/test-auscultation.cjs` hiçbir npm script'ine bağlı değildir.
- README tanımı: `README.md:124`. Model belgesi: `research/PHYSICAL_EXAM.md`. JVP raporu: `research/VENOZ_BASINC_FIZIK_MUAYENE_MODUL_RAPORU.md`.

### 1.10 Mobil
- `src/exam-panel.css:110-117` iki kırılma noktası içerir (640 px ve 360 px). Tarayıcı testinde telefon düzeni yalnız JVP için denetlenir (`scripts/test-jvp-browser.cjs` başlığı).

---

## 2. Boşluk analizi

Öncelik: P0 temel gerçekçilik veya öğretim akışı, P1 önemli zenginleştirme, P2 isteğe bağlı. Efor: S (≤ 1 gün), M (2–4 gün), L (≥ 5 gün).

| # | Referans sitedeki özellik | Bizde var mı | Fark | Öncelik | Efor |
|---|---|---|---|---|---|
| 1 | Tek kalp modeli: ses, nabız, JVP birlikte değişir | Kısmen | Ortak saat var; ortak hasta durumu yok. Oskültasyon ve JVP ayrı seçilir. | P0 | L |
| 2 | Odak başına duyulabilirlik ("Nothing heard at this point") | Yok | Odak seçimi sesi değiştirmez (`src/exam-panel.js:165-173`). | P0 | M |
| 3 | Chest piece (çan, diyafram) | Yok | Yalnız metinde "çan ile dinle" önerisi var. | P0 | S |
| 4 | Pozisyon ekseni (sırtüstü, sol yan, öne eğik oturma) | Kısmen | Sol lateral manevra olarak var; öne eğik oturma yok; birleşim kurulamaz. | P0 | M |
| 5 | Solunum ekseni (normal, ekspiryumda tut, inspiryumda tut) | Kısmen | İnspiryum ve ekspiryum manevra olarak var; tutma yok; manevrayla birleşmez. | P0 | M |
| 6 | Manevralar ve kısa fizyoloji cümlesi | Var | 15 manevra ve not var; referanstan geniş. Valsalva bırakma, fenilefrin, PVC sonrası bizde fazladan var. | Korunacak | - |
| 7 | Canlı HR ve KB değişimi (70 → 84) | Yok | `physio.hr` hesaplanır, sayı gösterilmez; 3B kalp hızı değişmez. | P1 | M |
| 8 | S2 ayrılması ms olarak, ekspiryum ve inspiryum | Kısmen | Fazda hesaplanır, ms yazılmaz; sabit ve paradoks ayrılma yok. | P1 | S |
| 9 | Ses düzeyi ve "Label sounds" | Kısmen | Fonokardiyogram etiketli; ses düzeyi yok. | P2 | S |
| 10 | Senkron şerit: EKG + fono + karotis + JVP | Kısmen | EKG + fono var; karotis ve JVP aynı şeritte yok. Karotis için `arterialWave` hazır (`src/hemodynamics.js:81-99`). | P0 | M |
| 11 | "What you hear here" kartı ve "Hide answers" | Kısmen | Bulgu kartı var (`renderCard`, `src/exam-panel.js:209-221`); odak duyarlı değil; gizleme yok. | P1 | S |
| 12 | "Neck and pulse" kartı: 45° JVP cetveli, karotis karakteri, KB, apeks, tril | Kısmen | JVP yüksekliği metin olarak var (`src/jvp-panel.js:261-262`); cetvel, karotis karakteri, apeks, tril yok. | P1 | M |
| 13 | Bedside vücut haritası, eponim bulgular (var / yok) | Yok | Periferik bulgu verisi ve figür yok. | P1 | L |
| 14 | Rehber tur (lezyon başına 7 adım, 2 ipucu) | Kısmen | Ders adımları var; lezyon başına odak turu yok. | P1 | M |
| 15 | Test modu (gizli hasta, tanı seçimi, skor) | Yok | Hiç yok. | P1 | M |
| 16 | 12 durum (ASD, perikardit, tamponad, konstriksiyon dâhil) | Kısmen | 13 bulgu var; ASD, perikardiyal frotman, tamponad ve konstriksiyon oskültasyonu yok. | P1 | M |
| 17 | Aksilla ve karotis odağı | Yok | Beş odak var; yayılım yalnız metin. | P0 | M |
| 18 | Kaynak altbilgisi (kılavuzlar) | Kısmen | Lembo 1988 ve JVP kaynakları var; kapak ve perikard kılavuzu yok. | P1 | S |
| 19 | Mobil ve erişilebilirlik | Kısmen | İki kırılma noktası; oskültasyon için tarayıcı testi yok. | P1 | M |

---

## 3. Korunacak üstünlükler ve özgün fırsatlar

### 3.1 Koddan doğrulanan üstünlükler (korunacak)
1. **3B kalp ile ortak saat.** Fonokardiyogram imleci (`src/exam-panel.js:337-340`), akut kapak şeritleri (`cursorX`, `src/exam-acute-valves-model.js:74-77`) ve JVP imleci aynı `getCycleState().phase` değerini okur. JVP dalgası seçilince 3B kalp o faza gider (`selectWave`, `src/jvp-panel.js:146-153`).
2. **3B oskültasyon odakları.** Odaklar ortak göğüs çerçevesinde (`src/chest-surface.js`) kemik işaretleriyle tutarlıdır; 3B işaretçi seçimi paneli sürer (`src/main.js:559`).
3. **Test edilmiş manevra modeli.** 73 ders kitabı yanıtı ve Lembo 1988 tablosu `scripts/test-exam.mjs` ile sınanır; model ve ders kitabı yan yana tabloda gösterilir (`responseTable`, `src/exam-panel-parts.js:159-184`). Referans site bu karşılaştırmayı göstermez (kullanıcı incelemesine göre).
4. **Dinamik LVOT ve SAM.** HOKM gradyanı manevrayla canlı değişir (`src/exam-physiology.js:126-131`).
5. **JVP derinliği.** AF ve AV dissosiyasyonu şeritleri, abdominojuguler test protokolü, pozitif basınçlı ventilasyon, parametre kaydı ve CSV dışa aktarımı vardır (`src/jvp-timeline.js`, `src/jvp-parameters.js`).
6. **Kateter modülüyle sayı paylaşımı.** JVP ortalaması `hemo-scenarios.js` dosyasından gelir; kateter ve muayene birbirini açar (`src/main.js:814-829`).
7. **Akut kapak acilleri karşılaştırması.** Beş satırlı, sesli, ortak saatli karşılaştırma (`src/exam-acute-valves.js`).

### 3.2 Referansın yapmadığı, bizim ekleyebileceğimiz fırsatlar
1. **Lezyon başına tek kaynak tablo.** `hemo-scenarios.js` AS, MS, MR, AR, HOKM, ASD, VSD, konstriksiyon ve tamponad için istasyon basınçları ve dalga bayrakları içerir (`src/hemo-scenarios.js:12-18`, `:23-253`). `parvus_tardus`, `spike_and_dome`, `wide_pulse_pressure`, `pulsus_paradoxus`, `kussmaul` bayrakları karotis ve JVP trasesini doğrudan besleyebilir. Muayene, kateter ve JVP aynı sayıları okur; referansta kateter karşılığı yoktur.
2. **Wiggers ile bağ.** `profileFromStations` (`src/wiggers.js:66`) bir senaryonun basınçlarından Wiggers profili üretir. Muayene lezyonu seçilince Wiggers diyagramı aynı lezyonun basınçlarını gösterebilir. Wiggers şeridinin muayene modunda görünür olup olmadığı **doğrulanmadı** (`src/main.js:259` başlık düğmesi tüm modlarda olabilir).
3. **Ekokardiyografi çapraz bağı.** `src/echo-valve-disease.js` `as-severe`, `ar-severe`, `ms-severe`, `mr-severe-primary`, `mr-severe-secondary` lezyonlarını tanımlar (`:38-161`). "Aynı hastanın ekosu" bağlantısı JVP→kateter örüntüsüyle kurulabilir. Eko modunun URL ile lezyon açma desteği **doğrulanmadı**; `src/main.js:1325-1340` yalnız `scenario`, `jvp`, `structure`, `view` parametrelerini okur.
4. **3B steteskop ve duyulabilirlik haritası.** Odak duyulabilirliği hesaplanınca 3B işaretçiler şiddete göre renklenebilir; kullanıcı 3B göğüste odak seçerek dinler. Referansta göğüs 2B SVG'dir.
5. **Manevranın 3B kalbe etkisi.** Manevra HR'yi `heart.setBpm` ile sürebilir; kalp hızlanır, ses ve şerit birlikte hızlanır.
6. **Model ve ders kitabı karşılaştırması test modunda.** Test sonunda "modelin gösterdiği yanıt" ile "ders kitabı yanıtı" yan yana açıklanabilir.

---

## 4. Hedef mimari

### 4.1 İlke
Tek giriş, tek çıkış, saf fonksiyon:

```
examState({ lesionId, areaId, piece, position, respiration, maneuverId, level, bpm, rhythm })
  → Object.freeze({
      physio,                     // birleşik belirleyiciler (manevra + solunum + pozisyon)
      murmur: { grade, direction, audible, envelope(u) },
      sounds: [{ label, u, amp, audible }],
      s2: { splitMs, order: 'A2P2'|'P2A2'|'single', fixed },
      areaGain: { aortic, pulmonic, erb, tricuspid, mitral, axilla, carotid },
      vitals: { hr, sbp, dbp, pulsePressure },
      carotid: { character, pressure(u) },
      jvp: { scenario, respiration, heightCm },
      neck: { apex, thrill },
      stations: [...]             // periferik bulgular (Faz 7)
    })
```

- Girdi geçersizse varsayılana düşer ve uyarı alanı döner; DOM'a dokunmaz.
- Çıktı dondurulmuş nesnedir; panel, ses, şerit ve 3B yalnız okur.
- Aynı girdi aynı çıktıyı verir; `scripts/` altında Node ile test edilir.

### 4.2 Eksenlerin birleşimi
- Solunum, pozisyon ve chest piece manevradan ayrı eksen olur. `composePhysio` bunları toplar: `physio = maneuverDelta·level + respirationDelta + positionDelta`, sonra `lvSize` türetilir.
- Geriye uyum: `MANEUVERS.inspiration`, `expiration`, `left_lateral` kalır; yanıt tablosu ve 73 beklenen yanıt değişmez. Yeni eksenler yalnız birleşik durumda kullanılır.
- Chest piece belirleyici değildir; duyulabilirlik çarpanıdır: düşük frekanslı sesler (rulman, S3, S4) diyaframda zayıflar, yüksek frekanslı sesler (AY, S2 bileşenleri) çanda zayıflar.

### 4.3 Odak duyulabilirliği
- Her bulguya yapılandırılmış alan eklenir: `best` (en iyi odak), `radiatesTo` (ör. `['carotid', 'apex']`), `localized` (MS için doğru).
- `areaGain(finding, areaId)`: en iyi odakta 1, yayıldığı odakta 0,6–0,8, komşu odakta 0,3–0,5, uzak odakta 0. Katsayılar öğretim değeridir; parametre kaydına girer.
- `areaGain` × derece 1'in altına düşerse kart "Bu odakta üfürüm duyulmuyor; başka bir odak deneyin." der.

### 4.4 Dosya yerleşimi
Mevcut düz `src/exam-*.js` adlandırması korunur. Her dosya 200–400 satır hedeflenir, 800 satır üst sınırdır.

| Dosya | Durum | Sorumluluk |
|---|---|---|
| `src/exam-physiology.js` | Değişir | Manevra tablosu; `composePhysio` için delta dışa aktarımı. |
| `src/exam-bedside.js` | Yeni | `RESPIRATIONS`, `POSITIONS`, `CHEST_PIECES` tabloları ve `composePhysio`. Saf. |
| `src/exam-findings.js` | Bölünür | Yalnız bulgu verisi (Faz 0). Faz 6'da büyürse `exam-findings-valves.js` ve `exam-findings-pericardial.js` olarak ikiye ayrılır. |
| `src/exam-phono.js` | Yeni (bölmeden) | `heartSoundEvents`, `murmurEnvelope`, `mvpClickPhase`, yeni şekiller (frotman, knock, sabit ayrılma). |
| `src/exam-state.js` | Yeni | `examState`, `areaGain`, `s2Split`; tek giriş noktası. Saf. |
| `src/exam-lesion-links.js` | Yeni | Lezyon → `hemo-scenarios` kimliği, JVP senaryosu, eko lezyonu, karotis karakteri. Tek tablo. |
| `src/exam-pulse.js` | Yeni | Karotis trasesi (`arterialWave` üzerinden), KB, nabız basıncı, manevra etkisi. Saf. |
| `src/exam-strip-model.js` | Yeni | EKG, fono, karotis, JVP örneklemi aynı zaman ekseninde. Saf. |
| `src/exam-strip.js` | Yeni | Senkron şeridin canvas çizimi; `paintPhono` buraya taşınır. |
| `src/exam-neck-card.js` | Yeni | Boyun ve nabız kartı: 45° JVP cetveli (SVG), karotis karakteri, KB, apeks, tril. |
| `src/exam-stations-data.js` | Yeni | Lezyon × istasyon eponim bulguları (var, yok, sayısal örnek), kaynak anahtarı. |
| `src/exam-body-map.js`, `.css` | Yeni | SVG vücut haritası ve istasyon listesi. |
| `src/exam-tour.js` | Yeni | Lezyon başına rehber tur verisi ve ilerleme mantığı. Saf. |
| `src/exam-quiz.js` | Yeni | Tohumlu olgu seçimi, gizli durum, cevap kontrolü, skor. Saf. |
| `src/exam-guide-panel.js` | Yeni | "Rehber", "Serbest", "Kendini sına" mod anahtarı, tur ve quiz arayüzü. |
| `src/exam-parameters.js` | Yeni | `jvp-parameters.js` düzeninde parametre kaydı (değer, birim, kaynak, durum). |
| `src/exam-panel.js` | Değişir | Yeni kontroller; durumu yalnız `examState` üzerinden okur. 468 satırdır; büyürse kontroller `exam-panel-controls.js` dosyasına ayrılır. |
| `src/exam-panel-parts.js` | Değişir | Metin tablosu; çizim kodu `exam-strip.js` dosyasına taşınır. |
| `src/exam-audio.js` | Değişir | `areaGain`, chest piece filtresi, ses düzeyi. |
| `src/exam-mode.js` | Değişir | Yeni alt sekme ("Yatak başı"), mod anahtarı, JVP senkronu, HR sürme. |

### 4.5 JVP ile birleşim
- `exam-lesion-links.js` her lezyon için JVP senaryosunu verir (ör. `tricuspid_regurgitation` → `tr`, tamponad → `tamponade`, diğerleri → `normal`).
- Oskültasyon lezyonu değişince JVP paneli aynı senaryoya geçer; solunum ekseni JVP `respiration` değerine eşlenir (`normal` → `exp`, `insp-hold` → `insp`). JVP panelinin kendi seçicisi kalır, fakat "lezyona bağlı" anahtarıyla kilitlenebilir.
- JVP'nin sayısal modeli (`jvp-physiology.js`) değişmez; yalnız seçim bağlanır.

---

## 5. Fazlı uygulama planı

Kurallar: her faz en çok 5 dosyaya dokunur (testler ve `package.json` dâhil). Her faz önce testi yazar (kırmızı), sonra kodu (yeşil). Her fazın sonunda şu komutlar çalışır:

```
npm run check
npm test
npm run test:jvp        # JVP ve mod geçişi etkilenen fazlarda
```

Proje TypeScript değildir; `npx tsc --noEmit` uygulanmaz. ESLint yapılandırması bulunup bulunmadığı **doğrulanmadı**; varsa `npx eslint . --quiet` eklenir. Her faz kullanıcı onayıyla bir sonrakine geçer.

**Sıra gerekçesi.** Örnek sıradan iki fark vardır. (1) Odak ve chest piece duyulabilirliği birleşik modelin hemen arkasına alındı; çünkü şu an odak seçimi sesi hiç değiştirmez ve bu, muayenenin temel gerçekçilik açığıdır. (2) Nabız modeli şeritten önce gelir; çünkü şerit karotis trasesine ihtiyaç duyar. Lezyon genişletme, istasyonlardan ve test modundan önce gelir; çünkü ikisi de 12+ lezyonluk tam küme ister.

### Faz 0: Temizlik ve bölme (davranış değişmez) · S
- **Dosyalar:** `src/exam-findings.js`, `src/exam-phono.js` (yeni), `src/exam-audio.js`, `src/exam-panel-parts.js`, `src/exam-acute-valves-model.js`.
- **İş:** `projects/CLAUDE.md` "Step 0" kuralına göre ölü kod, kullanılmayan dışa aktarım ve hata ayıklama satırı taranır; ayrı commit olur. `heartSoundEvents`, `murmurEnvelope`, `mvpClickPhase` `exam-phono.js` dosyasına taşınır; `exam-findings.js` geriye uyum için yeniden dışa aktarır.
- **Doğrulama:** mevcut beş birim testi değişmeden geçer.
- **Kabul:** `exam-findings.js` yalnız veri ve `respond`, `responseScore`, `matchesExpected` içerir; çıktılar bit düzeyinde aynıdır.

### Faz 1: Birleşik durum modeli ve eksenler · M
- **Dosyalar:** `src/exam-bedside.js` (yeni), `src/exam-state.js` (yeni), `src/exam-physiology.js`, `scripts/test-exam-state.mjs` (yeni), `package.json`.
- **İş:** `RESPIRATIONS` (`normal`, `exp-hold`, `insp-hold`), `POSITIONS` (`supine`, `left-lateral`, `sitting-forward`), `CHEST_PIECES` (`diaphragm`, `bell`) tabloları; `composePhysio`; `examState` ilk sürümü (physio, murmur, sounds, `s2.splitMs`). Öne eğik oturma için yeni belirleyici gerekir mi, yoksa `proximity` benzeri `baseProximity` mı kullanılır, testle kararlaştırılır.
- **Testler (önce):** `examState` dondurulmuş nesne döner; aynı girdi aynı çıktı; manevra ekseni tek başına eski `respond` ile aynı sonucu verir; inspiryum tutma P2'yi geciktirir; ekspiryum tutma ayrılmayı daraltır (`max(0, ...)` kısıtı düzeltilir); `s2.splitMs` normal için beklenen aralıktadır (Bölüm 6'daki değerler doğrulanana kadar parametre kaydında "uzman onayı bekliyor").
- **Kabul:** 73 beklenen yanıt değişmez; yeni test `npm test` içinde koşar.

### Faz 2a: Odak ve chest piece duyulabilirliği (model) · M
- **Dosyalar:** `src/exam-findings.js`, `src/exam-state.js`, `src/chest-surface.js`, `src/auscultation-points.js`, `scripts/test-exam-state.mjs`.
- **İş:** bulgulara `best`, `radiatesTo`, `localized`; `AUSCULTATION_AREAS` ve `AREA_ADDRESS` içine `axilla` (sol orta aksiller hat, 5. aralık) ve `carotid` eklenir. Karotis göğüs düzleminde değildir; 3B konum için boyun noktası önerilir (açık soru 3). `areaGain` ve `pieceGain` hesaplanır.
- **Testler (önce):** AS karotiste duyulur, MR aksillada duyulur, MS yalnız apekste duyulur, MS rulmanı diyaframda belirgin zayıflar, AY çanda zayıflar, uzak odakta `audible === false` olur.
- **Kabul:** `scripts/test-auscultation.cjs` 7 odakla güncellenmeye hazırdır (Faz 10'da bağlanır).

### Faz 2b: Odak, pozisyon, solunum, chest piece arayüzü ve ses · M
- **Dosyalar:** `src/exam-panel.js`, `src/exam-panel-parts.js`, `src/exam-audio.js`, `src/exam-panel.css`, `scripts/test-exam-panel.mjs`.
- **İş:** panel yalnız `examState` okur. Kontroller: chest piece, pozisyon, solunum, ses düzeyi, "sesleri etiketle". `audioParams` `areaGain` ve `pieceGain` taşır; filtre chest piece'e göre değişir. Duyulmayan odakta kart uyarı verir. S2 ayrılması ms ve sıra ile yazılır.
- **Testler (önce):** `test-exam-panel.mjs` içinde `sampleExamStrip` odak kazancını uygular; metin anahtarları iki dilde vardır.
- **Kabul:** 3B işaretçi seçimi sesi ve şeridi değiştirir; tarayıcıda elle kontrol edilir.

### Faz 3: Nabız, KB ve lezyon bağları (model) · M
- **Dosyalar:** `src/exam-lesion-links.js` (yeni), `src/exam-pulse.js` (yeni), `src/exam-state.js`, `scripts/test-exam-pulse.mjs` (yeni), `package.json`.
- **İş:** lezyon → `hemo-scenarios` kimliği eşlemesi (ör. `aortic_stenosis` → `aortic_stenosis_severe`, `hocm` → `hocm`, `vsd` → `vsd_left_to_right`). Karotis trasesi `arterialWave` ile üretilir; karakter bayraklardan okunur (`parvus_tardus`, `spike_and_dome`, `wide_pulse_pressure`). Manevra KB'yi ve HR'yi değiştirir (`afterload`, `hr` belirleyicilerinden; katsayılar öğretim değeridir).
- **Testler (önce):** AS karotisi geç tepelidir; AR nabız basıncı geniştir; HOKM karotisinde sistol ortası çentik vardır; Valsalva ıkınmada HR artar, nabız basıncı daralır; eşlemesi olmayan lezyon `normal` senaryosuna düşer.
- **Kabul:** kateter modülünün sayıları değişmez (`test-jvp.mjs` kateter çapraz kontrolü geçer).

### Faz 4: Senkron şerit (EKG + fono + karotis + JVP) · M
- **Dosyalar:** `src/exam-strip-model.js` (yeni), `src/exam-strip.js` (yeni), `src/exam-panel.js`, `src/exam-panel-parts.js`, `scripts/test-exam-panel.mjs`.
- **İş:** dört kanal aynı zaman ekseninde iki atım; sistol ve diyastol bantları renkli; imleç ortak saatten gelir. `paintPhono` `exam-strip.js` dosyasına taşınır. JVP kanalı `jvpCurve(examState.jvp.scenario)` ile çizilir.
- **Testler (önce):** dört kanalın örnek sayısı eşittir; S1 karotis yükselişinden önce gelir; JVP `c` dalgası S1 çevresindedir; `v` tepesi S2'den sonra gelir; aynı girdi aynı örneklemi verir.
- **Kabul:** önbellek anahtarı yalnız girdiler değişince yeniden örnekler; kare başına çizim maliyeti artmaz (elle kontrol).

### Faz 5: Boyun ve nabız kartı, JVP ve HR senkronu · M
- **Dosyalar:** `src/exam-neck-card.js` (yeni), `src/exam-panel.js`, `src/exam-mode.js`, `src/exam-panel.css`, `scripts/test-exam-panel.mjs`.
- **İş:** 45° JVP cetveli (0–12 cm, sternal açı referansı; `heightAboveSternalAngle` kullanılır), karotis karakteri, KB ve nabız basıncı, apeks vurusu, tril. Lezyon değişince JVP sekmesi aynı senaryoya geçer. Manevra HR'si isteğe bağlı olarak `heart.setBpm` ile 3B kalbe uygulanır; çıkışta 72/dk geri yüklenir.
- **Testler (önce):** cetvel yüksekliği `heightAboveSternalAngle` ile aynıdır; tamponad lezyonunda JVP senaryosu `tamponade` olur.
- **Kabul:** `npm run test:jvp` geçer; JVP sekmesine geçiş ve çıkış kalp hızını bozmaz.

### Faz 6: Lezyon kapsamını genişletme · M
- **Dosyalar:** `src/exam-findings.js` (gerekirse `exam-findings-pericardial.js` ile bölünür), `src/exam-phono.js`, `src/exam-lesion-links.js`, `scripts/test-exam.mjs`, `src/content.js`.
- **İş:** `asd` (sabit geniş S2 ayrılması, pulmoner akım üfürümü, triküspit diyastolik akım rulmanı), `acute_pericarditis` (üç bileşenli frotman, öne eğik oturmada artar), `tamponade_exam` (hafiflemiş kalp sesleri, pulsus paradoksus, Beck triadı; JVP `tamponade`), `constriction_exam` (perikardiyal knock, Kussmaul; JVP `constriction`). Paradoks ayrılma ileri seçenek olarak eklenir. Ders adımları iki dilde eklenir.
- **Testler (önce):** ASD'de ayrılma inspiryum ve ekspiryumda eşittir; knock A2'den sonra ve S3'ten önce gelir; frotmanın sistol ve diyastol bileşenleri vardır; yeni lezyonların beklenen manevra yanıtları sınanır.
- **Kabul:** her yeni lezyonun TR ve EN metni ve kaynak anahtarı vardır; `exam-findings` dosyaları 800 satırı aşmaz.

### Faz 7a: Periferik bulgu verisi · M
- **Dosyalar:** `src/exam-stations-data.js` (yeni), `src/exam-parameters.js` (yeni), `scripts/test-exam-stations.mjs` (yeni), `package.json`.
- **İş:** istasyonlar: baş-yüz, boyun, eller-kollar, göğüs, karın, kasık, bacaklar. Her lezyon × istasyon için bulgu listesi: `present`, `absent` ("arayın, burada yok"), sayısal örnek (ör. Hill işareti için brakiyal ve popliteal sistolik basınç). Sayısal örnekler `exam-pulse.js` KB değerinden türetilir, elle yazılmaz.
- **Testler (önce):** her lezyonun her istasyonu tanımlıdır; her bulgunun iki dil metni ve kaynak anahtarı vardır; Hill farkı `exam-pulse` çıktısıyla tutarlıdır; Kussmaul konstriksiyonda var, saf tamponadda yoktur (`src/jvp-content.js:74` ile tutarlı).
- **Kabul:** Bölüm 6 listesindeki her eponim bulgu parametre kaydında "uzman onayı bekliyor" durumuyla görünür.

### Faz 7b: Vücut haritası arayüzü · M
- **Dosyalar:** `src/exam-body-map.js` (yeni), `src/exam-body-map.css` (yeni), `src/exam-mode.js`, `src/content.js`.
- **İş:** dördüncü alt sekme "Yatak başı": SVG insan figürü, tıklanabilir istasyonlar, klavye ile gezilebilir liste. Göğüs istasyonu oskültasyon sekmesine geçer. Bir ders adımı eklenir.
- **Kabul:** istasyonlar `button` öğesidir; `aria-pressed` ve görünür odak halkası vardır; telefon genişliğinde liste figürün altına iner.

### Faz 8: Rehber tur · M
- **Dosyalar:** `src/exam-tour.js` (yeni), `src/exam-guide-panel.js` (yeni), `src/exam-mode.js`, `scripts/test-exam-tour.mjs` (yeni), `package.json`.
- **İş:** lezyon başına 5–7 adım. Her adım bir `examState` girdisi (odak, chest piece, pozisyon, solunum, manevra), "ne dinlenecek" metni ve iki ipucu taşır. Adım uygulanınca panel ve 3B kalp o duruma geçer. Mod anahtarı: "Rehber", "Serbest", "Kendini sına" (sonuncusu Faz 9'da açılır).
- **Testler (önce):** her tur adımı geçerli bir `examState` girdisidir; her adımda hedef bulgu `audible === true` olur; iki dil metni vardır.
- **Kabul:** mevcut ders adımları (`content.js`) bozulmaz; tur ders adımlarından bağımsız çalışır (açık soru 1).

### Faz 9a: Test modu mantığı · S
- **Dosyalar:** `src/exam-quiz.js` (yeni), `scripts/test-exam-quiz.mjs` (yeni), `package.json`.
- **İş:** tohumlu olgu seçimi, gizli durum, seçenek listesi (tüm lezyonlar), cevap kontrolü, skor; sonuçta model ve ders kitabı karşılaştırması. Saf; depolama yok.
- **Testler (önce):** aynı tohum aynı olgu dizisini verir; gizli durum lezyon kimliğini dışa vermez; skor doğru sayılır.

### Faz 9b: Test modu arayüzü · M
- **Dosyalar:** `src/exam-guide-panel.js`, `src/exam-panel.js`, `src/exam-mode.js`, `src/exam-panel.css`.
- **İş:** lezyon seçicisi gizlenir; bulgu kartı ve yanıt tablosu bulanıklaşır; kullanıcı serbestçe muayene eder, sonra tanı seçer; skor "x / y doğru" biçiminde görünür. "Cevapları gizle" anahtarı serbest modda da kullanılır.
- **Kabul:** test modunda DOM'da lezyon adı görünmez (seçici `option` metni dâhil); `aria-live` skoru duyurur.

### Faz 10: Mobil ve erişilebilirlik · M
- **Dosyalar:** `src/exam-panel.css`, `src/exam-body-map.css`, `src/exam-strip.js`, `scripts/test-exam-browser.cjs` (yeni), `package.json`.
- **İş:** telefon düzeni, dokunma hedefleri (≥ 44 px), `prefers-reduced-motion` desteği (akut kapak şeridindeki örnek izlenir, `src/exam-acute-valves.js:128`), şeridin metin karşılığı, klavye gezinmesi. `test-auscultation.cjs` `package.json` içine bağlanır.
- **Testler:** Playwright ile 375×812 ve masaüstü; sekme geçişi, odak değişimi sesi değiştirir, test modunda lezyon adı gizli kalır.
- **Kabul:** yatay kaydırma yok; tüm kontroller klavyeyle erişilir.

### Faz 11 (P2): 3B ve modül bağları · M
- **Dosyalar:** `src/auscultation-points.js`, `src/exam-mode.js`, `src/heart.js` (yalnız vurgu API'si), `src/main.js` (yalnız çapraz bağ), `scripts/test-auscultation.cjs`.
- **İş:** 3B odak işaretçileri `areaGain` ile renklenir (duyulabilirlik haritası); "Wiggers'ta aç" ve "Ekoda aç" bağlantıları. Eko derin bağlantısı eko modunda URL desteği gerektirir (doğrulanmadı; açık soru 5).
- **Kabul:** `main.js` değişikliği 30 satırı geçmez; diğer modların testleri geçer.

---

## 6. Klinik doğruluk için kaynak doğrulama listesi

Düzen: `SOURCES.md` biçimi (kaynak, ne için kullanıldı, neyi desteklemez) ve `src/jvp-parameters.js` durum etiketleri (`synthetic-teaching`, `synthetic-expert-review-pending`) izlenir. Her madde `src/exam-parameters.js` içinde bir kayıt olur; `research/PHYSICAL_EXAM.md` "Sources" bölümü ve `SOURCES.md` içinde yeni bir "Physical examination" başlığı güncellenir. Kaynak tam metni okunmadan madde "doğrulandı" sayılmaz.

### 6.1 Manevra yanıtları
| Madde | Mevcut durum | Doğrulanacak kaynak |
|---|---|---|
| Sistolik üfürüm yanıtları | Lembo 1988 tam metin Tablo 1 ile karşılaştırıldı (`research/PHYSICAL_EXAM.md`) | Değişiklik yok; yeni eksen birleşimleri için yeniden sınanır. |
| Diyastolik üfürüm, MVP zamanlaması, amil nitrit, fenilefrin | "Standart ders kitabı" (kaynak sayfası yok) | Braunwald fizik muayene bölümü veya eşdeğer; sayfa numarası eklenir. |
| MVP ve el sıkma çelişkisi | Test dışı, derste belirtilmiş | Ek kaynakla çözülür veya çelişki korunur. |
| Valsalva sırasında HR ve KB büyüklüğü (ör. 70 → 84) | Modelde yok | Valsalva fizyolojisi kaynağı; sayı öğretim değeri olarak işaretlenir. |
| Öne eğik oturma ve ekspiryumda tutma etkisi (AY, frotman) | Yalnız metin | Fizik tanı kaynağı. |
| Manevra yanıtları yeni lezyonlarda (ASD, frotman, tamponad, konstriksiyon) | Yok | Fizik tanı kaynağı; ESC perikard kılavuzu. |

### 6.2 S2 ayrılması ve zamanlama değerleri
| Madde | Mevcut değer (72/dk) | Doğrulanacak |
|---|---|---|
| Normal ekspiryum ayrılması | 10 ms | Ders kitabı aralığı (genelde < 30 ms, tek ses gibi); doğrulanmadı. |
| Normal inspiryum ayrılması | 27,6 ms | Ders kitabı aralığı (genelde 30–60 ms); model alt sınırın altında olabilir; doğrulanmadı. |
| Pulmoner darlık geniş ayrılma | 41,9 / 53,6 ms | Kaynak gerekir. |
| ASD sabit ayrılma | Yok | Kaynak gerekir. |
| Paradoks ayrılma (ciddi AD, LBBB, HOKM) | Yok | Kaynak gerekir; referans sitenin "45 ms ekspiryum (P2 önce), 5 ms inspiryum" örneği yalnız fikirdir, kaynak değildir. |
| A2-açılma sesi aralığı, perikardiyal knock zamanı, S3 zamanı | OS 0,03 faz; S3 0,08 faz (`src/exam-findings.js:266-268`) | ms karşılığı ve kaynak aralığı. |

### 6.3 Eponim ve periferik bulgular
Her biri için tanım, eşik ve hangi lezyonda "var" sayıldığı kaynakla eşlenir:
- AY: su çekici (Corrigan) nabız, Quincke, de Musset, Müller, Traube, Duroziez, Hill işareti (popliteal-brakiyal sistolik fark eşikleri), Mayne işareti (kol kaldırınca diyastolik düşüş eşiği), Austin Flint üfürümü. Bu işaretlerin duyarlılığının düşük olduğu ve bazılarının tartışmalı olduğu kartta belirtilir.
- MS: malar flush, sert S1, açılma sesi, Graham Steell üfürümü.
- AD: parvus et tardus, Gallavardin fenomeni, hafif A2, apeks vurusunun yer değiştirmemesi.
- HOKM: çift tepeli karotis, Brockenbrough-Braunwald-Morrow (kateter modülünde var; `research/HEMODYNAMICS_REFERENCE.md` bölüm H).
- Perikard: Beck triadı, pulsus paradoksus (eşik > 10 mmHg), Kussmaul (konstriksiyonda; saf tamponadda beklenmez), Friedreich işareti, perikardiyal knock, üç bileşenli frotman.
- Genel: gode bırakan ödem, hepatomegali, asit (sağ kalp yetersizliği bulguları).

### 6.4 Kılavuzlar ve kaynaklar (altbilgi)
- ACC/AHA 2020 kapak hastalığı kılavuzu: künye ve DOI eklenir.
- ESC/EACTS 2025 kapak hastalığı kılavuzu: varlığı ve künyesi **doğrulanmadı**; kullanıcı aktarımına dayanır.
- ESC 2025 perikard hastalıkları kılavuzu: varlığı ve künyesi **doğrulanmadı**; kullanıcı aktarımına dayanır.
- Lembo NJ ve ark. N Engl J Med 1988;318:1572-8 (mevcut).
- JVP kaynakları (`src/jvp-content.js:7-14`, mevcut).
- Altbilgi metni: "Yalnız eğitim amaçlıdır; sesler sentezdir ve gerçek bir göğüs kaydı değildir."

---

## 7. Riskler, açık sorular, kapsam dışı

### 7.1 Riskler
1. **Model ve ders kitabı uyumu.** Eksenleri birleştirmek (ör. çömelme + inspiryum) yeni yanıtlar üretir; ders kitabında karşılığı olmayan birleşimler yanlış öğretebilir. Önlem: tabloda yalnız tek eksen yanıtları "beklenen" ile karşılaştırılır; birleşimler "model tahmini" etiketi taşır.
2. **Sahte kesinlik.** S2 ms değeri, KB sayıları ve Hill farkı gerçek ölçüm gibi okunabilir. Önlem: her sayı parametre kaydına girer ve arayüzde "öğretim değeri" etiketi taşır (`DATA_LABEL` örneği, `src/jvp-parameters.js:19-22`).
3. **Ses kalitesi.** Sinüs "thump" ve beyaz gürültü, çan ve diyafram farkını sınırlı gösterir; küçük hoparlörde rulman duyulmayabilir. Önlem: şerit ve metin her zaman sesin yerine geçer.
4. **Ölçek büyümesi.** `exam-panel.js` 468 satırdır; yeni kontrollerle 800 satıra yaklaşabilir. Önlem: kontroller ayrı dosyaya ayrılır.
5. **Çalışma ağacı.** EPS ve EKG bölümlerinde commit edilmemiş değişiklikler vardır. Her faz yalnız listelenen dosyalara dokunur; `package.json` değişikliği mevcut commit edilmemiş farkla çakışabilir, birleştirme dikkatle yapılır.
6. **3B karotis ve aksilla konumu.** Göğüs çerçevesi yalnız ön göğüs düzlemini tanımlar (`src/chest-surface.js`); boyun ve aksilla için şematik konum gerekir.
7. **Telif.** Referans sitenin metni, figürü ve tur içeriği kopyalanmaz; tüm metinler özgün yazılır.

### 7.2 Açık sorular (kullanıcı kararı gerekir)
1. Rehber tur mevcut ders adımlarıyla (`src/content.js:1591-1640`) birleşsin mi, yoksa panel içinde ayrı mı dursun?
2. Solunum ve pozisyon ayrı eksen olunca `inspiration`, `expiration`, `left_lateral` manevra listesinde kalsın mı (yanıt tablosu için), yoksa yalnız eksende mi görünsün?
3. Karotis ve aksilla odakları 3B sahnede gösterilsin mi (boyun ve yan göğüs için yeni şematik konum), yoksa yalnız 2B göğüs haritasında mı?
4. Manevra HR'si 3B kalbin hızını gerçekten değiştirsin mi? Değiştirirse diğer modlarla paylaşılan saat etkilenir.
5. Eko çapraz bağı istenir mi? Eko modunda URL ile lezyon açma desteği gerekir (doğrulanmadı).
6. Test modu skoru tarayıcıda saklansın mı (`localStorage`), yoksa oturumla sınırlı mı kalsın?
7. Yeni lezyonlar (ASD, perikardit, tamponad, konstriksiyon) ilk sürümde hangi sırayla gelsin? Hepsi tek fazda mı, yoksa ikiye mi bölünsün?
8. ESC/EACTS 2025 ve ESC 2025 perikard kılavuzlarının künyelerini kullanıcı mı sağlayacak, yoksa literatür aramasıyla mı doğrulansın?
9. Vücut haritası figürü özgün SVG olarak mı çizilsin, yoksa mevcut bir lisanslı figür mü kullanılsın?

### 7.3 Kapsam dışı
- Gerçek hasta kaydı veya lisanslı ses dosyası kullanımı.
- Tanı koyan veya klinik karar destekleyen herhangi bir özellik.
- Referans sitenin metin, görsel veya tur içeriğinin kopyalanması.
- EPS, EKG, anjiyografi ve CIED bölümlerindeki değişiklikler.
- JVP sayısal modelinin (`jvp-physiology.js`, `jvp-timeline.js`) yeniden yazılması; yalnız seçim bağlanır.
- Kullanıcı hesabı, sunucu tarafı skor tablosu.

---

## 8. Yetki onayı

Bu plan `FIZIK_MUAYENE_GELISTIRME_PLANI.md` olarak kaydedildi. Kullanıcı `execute` yetkisi verirse uygulama Faz 0 ile başlar. Her fazın sonunda doğrulama komutları çalışır ve sonraki faz için onay beklenir.
