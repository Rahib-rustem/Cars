# catalog-make-nissan — agent qeyd dəftəri

Hər sessiya: tarix, nə araşdırıldı, kök səbəb, nə dəyişdi (əvvəl → sonra), nə həll olunmadı və niyə.

## 2026-10-18 — yaradıldı
- Gecə yoxlaması quruldu; açıq problemlər `NOTES.md`-də, kataloq şəkli `FACTS.md`-də.

## 2026-10-19 — ilk sahib sessiyası (yalnız oxuma; data dəyişikliyi yoxdur)

**Məhdudiyyət:** koordinatorun qərarı ilə mənbəyə heç bir sorğu göndərilmədi (13 agent paralel). `NOTES.md` boşdur — mərkəzi yoxlayıcı Nissan-a hələ çatmayıb (`state.json`-da `7:*` yoxdur). Ona görə mənbə ilə paritet **təsdiqlənə bilmədi**; data dəyişikliyi edilmədi, `7.json` toxunulmadı.

Nə edildi:
- `KNOWLEDGE.md` yaradıldı: 134 kataloq / 135 shard modeli, populyar 5-lik, hər nəsil üzrə illər/kuzov/yanacaq/ötürücü/qutu/mühərrik, elan sayları, qəribəliklər.
- Import diff icmalı: `7.json` HEAD ilə eynidir (son dəyişiklik `a442d86f`, Z Nismo + N6 əlavəsi). `vehicle-catalog.json`-da Nissan üçün yeganə fərq `adCount 1255 → 1161` (+ `modelGroups` açar sırası, məzmun eyni). Populyar sıra (Note, X-Trail, Sunny, Tiida, Juke; sortOrder 1–5) HEAD ilə eynidir. Hökm: təhlükəsiz.
- Media miqrasiyası `7.json`-u dəyişmədi (artıq lokal yollar idi).
- API ↔ JSON auditi: 1586 sorğu (`/profile?year=&generationId=`, hər nəsil üçün başlanğıc/orta/son il). Kataloqdakı bütün modellərdə dəstlər shard ilə eynidir. Yalnız NV200/NV400 (kataloqda yoxdur) ümumi fallback qaytarır.
- DB müqayisəsi: DB 531 nəsil / 1131 mod, shard 536 / 1148. Fərq = NV200+NV400 (2 nəsil, 7 mod) + eyni id-li 3 nəsil (10 dublikat mod).

Tapıntılar (kök səbəb):
1. **Eyni id-li nəsillər DB-də itir** — Tiida id 45 ("II (China Market)" 2016–2019), X-Trail id 281 ("III Restaylinq (T32)" 2017–2022), Sylphy id 17 ("III (China Market)" 2016–2026). Səbəb: `uq_vehicle_generations_model_legacy (model_id, legacy_source_id)` + `VehicleCatalogBackfillRunner`. Kod xətası; data ilə düzəlməz.
2. **Paladin (8341)** kataloqda var, shard-da yox → picker-də il yoxdur, `VehicleCatalogService.categoriesFromExternalOrHeuristic` ümumi 6 kuzov qaytarır (Liftbek/Kupe…).
3. **Default-only shard**: 264/536 nəsildə 1 modifikasiya; Nissan oktyabr importunda kəşflə yenilənməyib (`.checkpoint.json` `makes.7` — 2026-07-15 "Restored from on-disk shard").
4. Mövqe-id deşikləri: Murano III (Z52) yox (2016–2023 boş!), Pathfinder II (R50) əsas, March I (K10)/IV (K13) əsas, Caravan V (E26), Safari IV (Y60), Rogue I Rest., Gloria VI/VIII, Stanza III, Sylphy II.
5. Bizim 6 elandan 3-ü (Sunny 2006 Benzin AT, X-Trail 2014 2.5 CVT, Teana 2007 Qaz) üçün kataloq uyğun variant təklif etmir.
6. `vehicle-picker-suggestions.json` → "7" siyahısında `Atleon` (kataloqda yoxdur) və köhnə modellər (100NX…BE-1) "suggested" sayılır.

Növbəti dəfə üçün:
- Mərkəzi yoxlayıcı Nissan-ı doldurandan sonra əvvəlcə populyar 5-lik + Murano/Pathfinder/Qashqai/Patrol-a baxın.
- Tam refetch-dən əvvəl/sonra populyar sıranı `git show HEAD:` ilə yoxlayın; NV200/NV400 silinsə elan təsiri yoxdur.
- Audit skripti: hər nəsil × 3 il üçün API ↔ shard dəstlərini müqayisə edir (lokal, mənbəyə getmir) — yenidən yazmaq asandır, məntiqi bu qeyddə.

### Model üzrə paritet cədvəli (2026-10-19)
| Model | Mənbə ilə | API ↔ JSON | Qeyd |
|---|---|---|---|
| Note (3479) | yoxlanmayıb | eyni | default-only şübhəsi (E11 yalnız MT) |
| X-Trail (7) | yoxlanmayıb | eyni, amma id 281 dublikatı itir | elan 1 (2014 2.5 CVT uyğun variant yoxdur) |
| Sunny (218) | yoxlanmayıb | eyni | elan 1 (2006 Benzin AT yoxdur) |
| Tiida (485) | yoxlanmayıb | eyni, amma id 45 dublikatı itir | elan 2; 2014 ili boşdur |
| Juke (1259) | yoxlanmayıb | eyni | — |
| Paladin (8341) | yoxlanmayıb | data yox, saxta kuzovlar | shard-da yoxdur |
| Sylphy (5799) | yoxlanmayıb | id 17 dublikatı itir | — |
| Murano (376) | yoxlanmayıb | eyni | III (Z52) yoxdur |
| Qalan 126 model | yoxlanmayıb | eyni | — |
| NV200 (4304), NV400 (5777) | yoxlanmayıb | kataloqda yoxdur | yalnız shard-da |

### Koordinatorun B1/B2/B5 sualları (2026-10-19)
- **B1** təsdiq: Tiida `?year=2016..2019` → yalnız "III (C13)" (China Market II yoxdur); X-Trail `?year=2017..2022` → yalnız "III Restaylinq" (T32 variantı yoxdur); Sylphy `?year=2021..2026` → III nəsli heç təklif olunmur (yalnız I EV 2021–22, IV / IV Rest.).
- **B2** təsdiq: `VehicleCatalogBackfillRunner` (sətir 44) "skips any row whose legacy_source_id already exists" — shard düzəlişləri DB resync olmadan sayta çatmır. Bu sessiyada data dəyişikliyi olmadığı üçün aktual deyil, amma gələcəkdə "düzəldi" yalnız API ilə təsdiqdən sonra.
- **B5** sübutu (bizim elanlar vs kataloq): X-Trail III (T32) — kataloqda yalnız Ön ötürücü (1.6D, 1.6B, 2.0H), Tam yoxdur, 2.5 yoxdur; elan 76: 2014 2.5 CVT Tam. Pathfinder III — kataloqda yalnız Arxa, elan 9: Tam. Tiida C11/C12 hetçbek — 1.5/109 AT/CVT yalnız Sedan-da; elanlar 61, 101: hetçbek. Sunny 2006 — Benzin AT yoxdur; elan 33. Nəticə: bir kuzov×yanacaq×qutu üçün bir modifikasiya, ötürücü/mühərrik variantları itib.
- `mvn ... VehicleCatalogServiceTest` işlədilmədi: data dəyişikliyi yoxdur.
