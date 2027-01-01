# EKG derslerinin kaynakları

Derslerdeki çizimler ve sinyaller eğitim amacıyla üretilmiştir. Sosyal medya görselleri, videolar veya hasta kayıtları uygulamaya aktarılmadı. X profilinin tamamına ulaşılamadı. Aşağıdaki bağlantılar, incelenen örnekleri ve tıbbi dayanakları ayırır.

| Ders | Görsel anlatım fikri | Tıbbi kaynak |
| --- | --- | --- |
| Frontal eksen ve D1 | [Ters kayıtlar](https://x.com/KagawaECG/status/2136936728950911475), [D1](https://x.com/KagawaECG/status/2089088858441019402) | [AHA standardizasyon](https://doi.org/10.1016/j.jacc.2007.01.024), [D1 olguları](https://pmc.ncbi.nlm.nih.gov/articles/PMC12040377/) |
| Koroner bölge karşılaştırması ve alıştırma | [Altı örnek](https://x.com/KagawaECG/status/2127206604944892036), [LAD, RCA, LCx](https://x.com/KagawaECG/status/2133151358589260190), [devamı](https://x.com/KagawaECG/status/2134118901776781543) | [ST dağılımı](https://pmc.ncbi.nlm.nih.gov/articles/PMC6931954/) |
| İnferior MI: RCA mı, LCx mi | Kullanıcının paylaştığı el çizimi (kaynağı belirtilmedi, yeniden çizildi) | [III > II ve aVL / I](https://doi.org/10.1016/s0002-9149(97)00678-4), [RCA %78, LCx %44](https://pubmed.ncbi.nlm.nih.gov/12861960/), [I ve baskın LCx](https://doi.org/10.1016/j.amjcard.2004.05.053) |
| Anatomik değişkenlik | [LCx](https://x.com/KagawaECG/status/2134549620797899248), [RCA](https://x.com/KagawaECG/status/2127243698945901036), [kısa eksen](https://x.com/KagawaECG/status/2128602524009845203) | [Akut koroner sendrom](https://pmc.ncbi.nlm.nih.gov/articles/PMC6931956/), [ASE](https://doi.org/10.1016/j.jacc.2019.02.027) |
| Strain ve PAC | [Strain](https://x.com/KagawaECG/status/2091282108870516750), [P morfolojisi](https://x.com/KagawaECG/status/2002607313073610761) | [LVH](https://pmc.ncbi.nlm.nih.gov/articles/PMC8101826/), [Fokal atriyal taşikardi](https://pmc.ncbi.nlm.nih.gov/articles/PMC4356716/) |
| Seri EKG, swirl ve AV blok | [KagawaECG erişilebilir profil arşivi](https://www.sotwe.com/KagawaECG) | [N dalgası](https://pubmed.ncbi.nlm.nih.gov/21663984/), [Swirl](https://pubmed.ncbi.nlm.nih.gov/40319770/), [ACC](https://pmc.ncbi.nlm.nih.gov/articles/PMC10691881/), [AV blok](https://www.ncbi.nlm.nih.gov/books/NBK482359/) |

## Model sınırları

Ekstremite derivasyonları frontal vektörden hesaplanır. Göğüs derivasyonlarına örnek bölgesel voltajlar atanır. Kalp kesitleri, anjiyografik damar haritası veya kantitatif duvar hareketi ölçümü sunmaz. LCx ve RCA senaryoları olası örüntülerdir. Araştırma bulguları olan N dalgası ve precordial swirl bağımsız tanı kuralları olarak kullanılmaz. PAC örnekleri, fokal atriyal aktivasyona ilişkin literatürden uyarlanmıştır. Zaman çizelgeleri klinik seyri öngörmez.

Doğrulama için proje kökünde `node scripts/test-pathophysiology.mjs`, `node scripts/test-pathophysiology-browser.cjs` ve `npm run build` çalıştırılır.
