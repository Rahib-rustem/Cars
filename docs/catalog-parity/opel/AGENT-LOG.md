# catalog-make-opel — agent qeyd dəftəri

Hər sessiya: tarix, nə araşdırıldı, kök səbəb, nə dəyişdi (əvvəl → sonra), nə həll olunmadı və niyə.

## 2026-10-18 — yaradıldı
- Gecə yoxlaması quruldu; açıq problemlər `NOTES.md`-də, kataloq şəkli `FACTS.md`-də.

## 2026-10-19 — ilk sahib sessiyası (yalnız oxuma + lokal yoxlama)
Koordinator qaydası: mənbəyə heç bir sorğu göndərilmədi (verify/fetch skriptləri işə salınmadı). Mənbə müqayisəsi mərkəzi checker-ə qalır; NOTES.md-də Opel üçün hələ 0 model yoxlanılıb.

**Edilənlər**
- `KNOWLEDGE.md` yaradıldı: 51 model / 145 nəsil, hər nəsil üçün illər, kuzov, yanacaq, ötürücü, qutu, mod sayı, mühərriklər; populyar sıra; elan sayları; təsir siyahısı; şübhəli yerlər Q1–Q7.
- Import diff (iş ağacı vs HEAD): `29.json` **dəyişməyib**; `vehicle-catalog.json`-da Opel üçün yalnız `adCount` 1639 → 1443; `models` (50) və `modelGroups` (Astra, Vectra, Zafira, Vita, Meriva) eynidir. Hökm: safe.
- API yoxlaması (localhost:8080): 145 nəsil × (yearFrom, yearTo) — yanacaq/qutu/ötürücü/kuzov/mod sayı JSON ilə 50 modeldə tam uyğun. Yalnız Movano (1158) API-də boşdur (catalog/DB-də yoxdur).
- Lokal yoxlamalar: boş nəsil yox; dublikat mod id yox; mod → kateqoriya/nəsil/model istinadları düzgün; specs Opel-də heç nə doldurmur.
- `mvn -q -Dcars.build.dir=target-verify-opel test -Dtest=VehicleCatalogServiceTest` → 30/30 keçdi (Testcontainers DB; build qovluğu sonra silindi). Data dəyişikliyi olmadığı üçün baza nəticə.

**Data dəyişikliyi:** yoxdur — mənbə məlumatı olmadan "dəqiq uyğunluq" düzəlişi təxmin olardı.

**Canlı yoxlama lazımdır (koordinatora verildi):** 29:1158 Movano (catalog-a əlavə? nəsil dəsti), BedFord CF250 (mənbədə var, bizdə yox), 29:657 Zafira B Restaylinq 2005–2014, 29:405 Vita nəsil adları, 29:318 Astra (populyar #1, G 1998–2009 / H Restaylinq 2006–2014), 29:319, 29:1188, 29:636 (Kiril "В Restaylinq"), 29:320, 29:838 Combo Cargo/E Restaylinq.

**Növbəti dəfə üçün:** NOTES.md dolduqdan sonra populyarlardan başla; Movano əlavəsi vehicle-catalog.json + DB backfill tələb edir (bizim yazma sahəmiz deyil — təklif kimi ver).
