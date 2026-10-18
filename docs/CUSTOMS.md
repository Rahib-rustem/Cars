# Gömrük rüsumu kalkulyatoru (`customs` modulu)

> Əlavə olunub: 2026-10-17/18 · Branch: `feature/customs-duty-calculator`
> Mənbə: Dövlət Gömrük Komitəsinin (DGK) açıq kalkulyator API-si — `e.customs.gov.az` →
> "Açıq məlumatlar" → "Servislər (API)" → "Kalkulyator-nəqliyyat vasitələri".

## 1. Nə dəyişdi — əvvəl → sonra

| Sahə | Əvvəl | Sonra |
|---|---|---|
| Sifarişlə elan (dealer) | Yalnız `customsIncluded` radio-su: "Qiymətə nəqliyyat **və** gömrük daxildir / daxil deyil" — tək bəli/xeyr iki ayrı xərci birləşdirirdi və diler gömrük məbləğini **heç yerdə görmürdü** | **(v4, 2026-10-18)** Radio silindi. Sifarişlə seçiləndə əvvəlcə **yalnız bir sual + switch**: *"Gömrük və nəqliyyat xərclərini qiymətə əlavə etmək istərdinizmi?"* (defolt söndürülü — "Alıcı yalnız qiyməti görəcək"). Aktiv edəndə açılır: **"Avtomobil haradan gətirilir?"** (Digər ölkələr / Azad ticarət ölkəsi + (i) ölkə siyahısı; **elan formasında defolt "Digər ölkələr"** seçilidir — sifarişlə maşınların demək olar hamısı belədir; ictimai kalkulyatorda isə defolt yoxdur), **Gömrük rüsumu** (öz switch-i yoxdur, seçilmiş mənşəyə görə avtomatik, (i)-də tam breakdown — bubble `portal` ilə `<body>`-də), **"Nəqliyyat (karqo) xərci qiymətə daxildir"** — sadə switch, məbləğ inputu YOXDUR (v5, V102 `transport_included`) və "Alıcı elanda görəcək: Qiymət + Gömrük rüsumu · nəqliyyat daxildir/daxil deyil ≈ yekun". Əsas switch söndürülsə heç biri göndərilmir. **Sifarişlə checkbox-u** Kreditlə ilə yer dəyişib (sıra: Kreditlə, Barter, Sifarişlə); qiymət yazılmayıbsa checkbox kilidlidir, səbəb isə **yalnız klikləyəndə** görünür: "Sifarişlə seçmək üçün əvvəlcə qiyməti yazın." (başqa sahələr də çatmırsa: "…əvvəlcə doldurun: …"). Həm yeni elan (`ListingPriceLocationSection`), həm redaktə (`Step2Specs`); köhnə elanı redaktə edəndə mənşə "Digər ölkələr" gəlir (onlar elə də hesablanıb) |
| Sifarişlə seçimi | Hər zaman seçilə bilirdi | Gömrük üçün lazım olan sahələr (il, yanacaq, mühərrik həcmi — elektrikdə yox, qiymət) dolmayınca **Sifarişlə checkbox-u deaktivdir** və altında hansı sahələrin çatmadığı yazılır (`ListingBadgePicker` `lockedKeys`). Artıq seçilibsə söndürmək həmişə mümkündür; sonradan sahə silinsə submit `orderSpecs` xətası verir |
| Sifarişlə elan (alıcı, detal) | Detal səhifədə yalnız "Sifarişlə" nişanı; gömrük haqqında **heç bir məbləğ yox** idi | Diler switch-i aktiv edibsə `OrderExtraCostsPanel`: **"Qiymətə əlavə xərclər"** — "+ Təxmini gömrük rüsumu (i) ≈ X", yekun "Gömrüklə birlikdə təxmini ≈ Z" (qiymət AZN-ə çevrilir) və altında 🚚 "Nəqliyyat (karqo) xərci qiymətə daxildir" (yaşıl) / "…daxil deyil". (i)-də hansı mənşə üçün hesablandığı yazılır. gömrük hələ hesablanmayıbsa "hesablanır…" və yekun yoxdur. **Switch söndürülübsə panel ümumiyyətlə göstərilmir** — yalnız qiymət |
| Sifarişlə elan (alıcı, kart) | Kartda yalnız "Sifarişlə" | Qiymətin yanında **ikonlar**: 🏛 gömrük (hover/tap: "Qiymətə əlavə: təxmini gömrük ≈ X"), 🚚 yalnız nəqliyyat qiymətə daxildirsə ("Nəqliyyat (karqo) xərci qiymətə daxildir"). Bubble `portal` ilə açılır. Bubble yuxarı açılır (kartın `overflow-hidden`-i kəsməsin). *(v1-dəki "gömrük daxil / +gömrük" sözləri ikonlarla əvəz olundu.)* |
| İctimai səhifə | Yox idi | `/sehifeler/gomruk-kalkulyatoru` (footer → Kömək → "Gömrük kalkulyatoru"): istifadəçi hər şeyi özü yazır (kataloqa bağlı deyil) + "avtomobili ölkəyə gətirmək" bələdçisi, sitemap-ə əlavə olunub |
| Tarif monitorinqi | Yox idi | Gündəlik benchmark job-u: DGK nəticələri dəyişsə **bütün adminlərə bildiriş** + saxlanmış təxminlər yenidən hesablanır; API tam çöksə bir dəfə "əlçatmaz", bərpada bir dəfə "yenidən işləyir" bildirişi |
| `cars` cədvəli | — | `customs_duty_estimate`, `customs_duty_breakdown` (jsonb), `customs_duty_usd_course`, `customs_duty_calculated_at` (V96) |
| Yeni cədvəl | — | `customs_settings` — monitor vəziyyəti (V97) |
| `cars` cədvəli (V98) | `customs_included` xərclərin göstərilməsini idarə edirdi | `customs_shown`, `transport_cost`, `transport_cost_currency` əlavə olundu; köhnə sətirlər: `customs_shown = (customs_included = false)`. **V99:** mövcud sifarişlə elanlarda `customs_shown = true`. `customs_shown` = dilerin "xərcləri əlavə et" switch-i (göndərilməyibsə köhnə `customsIncluded`-dan: "daxil deyil" → true). **V101:** `customs_origin` (OTHER / FREE_TRADE) — gömrük bu mənşəyə görə hesablanır, saatlıq recompute da; null (köhnə sətir) = OTHER; mənşə dəyişəndə gedən hesablamanın nəticəsi atılır (lost-update qoruması). `customs_included` yalnız köhnə mobil/admin klientləri üçün saxlanılır, artıq məcburi deyil (`LISTING_CUSTOMS_REQUIRED` atılmır) |
| Mobil API kontraktı | — | `CarResponse`-a `customsDutyEstimate/Breakdown/CalculatedAt` + `DutyLineItem` sxemi; **v2:** `customsShown`, `transportCost`, `transportCostCurrency`. Dart client yenidən generasiya olunub. Mobil tətbiqin öz UI-ı və admin `CarFormModal` hələ köhnə radio-nu göndərir — backend onu `customsShown`-a çevirir |

## 2. DGK API — kəşf edilmiş faktlar (2026-10-17, canlı yoxlanılıb)

- `POST https://c2b-fbusiness.customs.gov.az/api/v1/dictionaries/calAutoDutyv2` — açar/token **tələb etmir**.
- Request: `{"autoType":"Car","engineType":"Petrol","engine":2000,"commerceType":"nonFree","issueDate":"01.07.2020","price":20000}` — `price` **USD**, `engine` sm³, `issueDate` `dd.MM.yyyy`.
- **`commerceType` = mənşə (istehsal) və göndərən ölkə** (e.customs.gov.az-ın öz JS bundle-ından təsdiqlənib, 2026-10-18): `nonFree` — "Digər ölkələr"; `free` — "Azad ticarət sazişi bağlanan ölkədə istehsal olunub və oradan gətirilir" (Rusiya, Gürcüstan, Moldova, Ukrayna, Özbəkistan, Türkmənistan, Qazaxıstan, Qırğızıstan, Tacikistan) → **idxal rüsumu (kod 20) = 0**. Başqa dəyər → 422 "Ticarət növü düzgün seçilməyib".
- **Düzəldilmiş səhv (2026-10-18):** əvvəl hər sorğuda `"Free"` göndərilirdi → idxal rüsumu həmişə 0, ƏDV də azalırdı; təxminlər ~30% az idi (məs. 2018 dizel 2.0 L, 45 000 AZN: **10 466,62 → 15 281,02 AZN**, fərq 4 080 AZN idxal rüsumu + ƏDV). İndi mənşəni **diler seçir** (elan formasında defolt "Digər ölkələr"; köhnə sətirlər OTHER); ictimai kalkulyatorda da "İstehsal və göndərən ölkə" **məcburi seçimdir, defolt yoxdur** — Gömrük Komitəsinin formasında olduğu kimi. **V100** bütün saxlanmış təxminləri silir → saatlıq recompute düzgün dəyərlə doldurur; monitor benchmark açarları `benchmark:v2:`-yə keçdi (yalançı "tarif dəyişdi" bildirişi olmasın).
- Response pulları **AZN**-dir (DGK özü `price × usdCourse` çevirir). `duties[]` 10 sətir + `total`.
- Yanlış dəyər → body `"code":422` (HTTP 200 ola bilər). Burst-da **rate limit**: düz mətn `This request is limited`.
- `engineType` qəbul olunanlar (sınaqla təsdiq): `Petrol`, `Diesel`, `Gas`, `Electric`, `HybridPetrol`, `HybridDiesel`, `MildHybridPetrol` (böyük/kiçik hərf fərq etmir). Plug-in hibrid və qaz-kombinasiya variantlarının yazılışı **tapılmadı**.

### Bizim `FuelType` → DGK `engineType` (`FuelTypeToEngineTypeMapper`)

| Bizim | DGK | Qeyd |
|---|---|---|
| GASOLINE | Petrol | dəqiq |
| DIESEL | Diesel | dəqiq |
| ELECTRIC | Electric | mühərrik həcmi 0 göndərilir |
| HYBRID | HybridPetrol | **təxmini** — hibridin benzin/dizel olduğunu saxlamırıq |
| PLUG_IN_HYBRID | HybridPetrol | **təxmini** — DGK-nın plug-in dəyəri tapılmadı |
| LPG, CNG | Gas | DGK-da tək qaz bucket-i |

### Digər təxminlər (UI-da "təxmini" kimi göstərilir)

- **İstehsal tarixi:** elanda yalnız il var → `01.07.{il}` (il ortası; cari ilin avtomobili iyuldan əvvəl bu günə bərabərləşdirilir).
- **Valyuta:** AZN/EUR qiymətlər saytın öz məzənnələri ilə USD-yə çevrilir (`app.customs.azn-per-usd=1.7`, `azn-per-eur=1.85` = `packages/shared` `USD_AZN_RATE`/`EUR_AZN_RATE`).
- `autoType=Car`, `commerceType=Free` (fiziki şəxs, minik avtomobili) sabitdir.

## 3. Arxitektura

```
Wizard (dealer)  ──POST /api/customs/preview (DEALER/ADMIN, CSRF)──┐
Public səhifə   ──POST /api/customs/calculate (anonim, IP limit)──┤→ CustomsDutyService → CustomsDutyGovApiClient → DGK
Elan save (byOrder) ── afterCommit → CustomsDutyRecalculator (@Async) ┘          (heç vaxt exception atmır)
CustomsRateMonitorJob ── gündəlik benchmark + saatlıq recompute ───────┘
```

- **İctimai kalkulyator heç vaxt login tələb etmir.** Backend: `/api/customs/calculate` `permitAll` + CSRF-dən azad; vaxtı keçmiş token anonim kimi keçir (`JwtAuthFilter`). Frontend: sorğu `skipAuthRedirect: true` ilə gedir (`@cars/api-client`) — 401-də nə silent refresh, nə `/login` yönləndirməsi olur; 401/403 "kalkulyator hazırda cavab vermir" kimi göstərilir, "daxil olun" kimi yox. (2026-10-18 düzəliş: köhnə backend-lə sorğu login-ə yönləndirirdi.)
- **Saxlanan məbləğ yalnız serverdə hesablanır.** `CreateCarRequest`-də gömrük sahəsi **yoxdur**; wizard-dakı rəqəm sadəcə önizləmədir.
- **Elan save-i heç vaxt DGK-ı gözləmir:** hesablama commit-dən sonra fon thread-ində, DB tranzaksiyasından kənarda gedir. DGK çöksə elan yenə saxlanır, sahələr `null` qalır, saatlıq recompute doldurur.
- **Lost-update qoruması:** nəticə yalnız elan hələ də sifarişlədirsə **və** giriş məlumatları (yanacaq/mühərrik/il/qiymət/valyuta) dəyişməyibsə yazılır.
- **Redaktədə** köhnə məbləğ dərhal silinir (köhnə rəqəm heç vaxt göstərilmir), sonra yenidən hesablanır.

## 4. Monitorinq (`CustomsRateMonitorJob`)

- 9 benchmark (kiçik/böyük benzin × yeni/köhnə, dizel, qaz, elektrik, hibrid benzin/dizel), qiymət sabit $20 000.
- **Yaş sabitdir** (`bu gün − N il`, dəqiq gün) — sabit il olsaydı avtomobil "qocalıb" yaş pilləsini keçəndə yalançı "tarif dəyişdi" bildirişi gələrdi.
- **Bütün breakdown** müqayisə olunur (yalnız cəm yox) + `usdCourse`.
- Dəyişiklik → `NotificationService.customsRateChangeAlert` (kateqoriya `CUSTOMS_RATE_CHANGE`, bütün aktiv adminlər, in-app + push) + `rates-changed-at` yazılır → saatlıq recompute bütün köhnə təxminləri yeniləyir.
- Bütün benchmark-lar cavabsız (API düşüb / format dəyişib) → **keçiddə bir dəfə** "əlçatmaz", bərpada bir dəfə "yenidən işləyir". Qismən çöküş bildiriş vermir və baseline-ı silmir.
- DGK-nın rate limit-inə görə zənglər arası 2 s fasilə.

## 5. Konfiqurasiya (`application.properties`)

| Açar | Default | Məna |
|---|---|---|
| `app.customs.enabled` (`CUSTOMS_ENABLED`) | `true` | Bütün xüsusiyyət. `false` olarsa: elanlarda məbləğ yoxdur, endpoint-lər 503 (testlərdə `false`) |
| `app.customs.api.base-url` | DGK URL | |
| `app.customs.api.timeout-seconds` | 10 | |
| `app.customs.public-rate.ip-max` / `ip-window-minutes` | 20 / 10 | Anonim kalkulyator limiti |
| `app.customs.rate-check.enabled` (`CUSTOMS_RATE_CHECK_ENABLED`) | `true` | Gündəlik benchmark + bildirişlər (testlərdə `false`) |
| `app.customs.rate-check.cron` | `0 0 5 * * *` | |
| `app.customs.recompute.cron` / `batch-size` / `pause-ms` | saatlıq :20 / 30 / 2000 | Boş/köhnə təxminlərin doldurulması |

**Defolt açıqdır** (2026-10-18 dəyişdi: əvvəl `false` idi — footer-dəki ictimai səhifə bayraq yazılmadan işləmirdi). Söndürmək üçün `CUSTOMS_ENABLED=false`. Testlərdə `application-test.properties` hər ikisini söndürür ki, heç bir test real DGK-ya getməsin. Sifarişlə elanlar həmçinin `ORDER_LISTINGS_ENABLED=true` tələb edir.

## 6. Xəta kodları

`customs.calculator_rate_limit` (429), `customs.calculator_disabled` (503), `customs.calculator_unavailable` (503), `validation.required` (400, yanacaq elektrik deyilsə mühərrik həcmi). Hamısı `az/en/ru`-da tərcümə olunub.

## 7. Testlər

- Backend: `CustomsDutyGovApiClientTest` (canlı cavab formaları, 422, rate-limit mətni), `CustomsDutyServiceTest` (valyuta, mapping, tarix), `CustomsDutyListingIntegrationTest` (real Postgres: server-hesablama, DGK düşük, redaktə, yarış), `CustomsDutyControllerTest` (auth, CSRF, IP limit, 400/503), `CustomsRateMonitorJobTest` (baseline, dəyişiklik, down/recovery, sabit yaş).
- Frontend: `customsFormat.test.ts`, `orderExtraCosts.test.ts`, `OrderExtraCostsPanel.test.tsx`, `ListingOrderCostsField.test.tsx`, `CustomsCalculatorForm.test.tsx`, `useCustomsDutyPreview.test.ts`, `listingFormSchema.test.ts` (Sifarişlə sahə qapısı, nəqliyyat validasiyası), `CarCard.test.tsx` (ikonlar), `InfoTooltip.test.tsx`, `ListingBadges.test.tsx` (`lockedKeys`).
- Backend v2: `CarServiceOrderListingIntegrationTest` — yeni sahələrin saxlanması, nəqliyyat valyutası defoltu, köhnə klient çevrilməsi, nəqliyyatın silinməsi, sifarişlə söndürüləndə təmizlənmə.

## 8. Bilinən məhdudiyyətlər

- Plug-in hibrid və qaz-kombinasiyalar üçün DGK-nın öz pilləsi istifadə olunmur (yuxarıdakı xəritə).
- Breakdown sətir adlarının en/ru tərcüməsi DGK kodlarına görədir; DGK yeni kod əlavə etsə, onun Azərbaycanca adı göstərilir.
- Admin panelində (`AdminCarResponse`) bu sahələr hələ göstərilmir.
