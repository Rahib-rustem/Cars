# Gömrük rüsumu kalkulyatoru (`customs` modulu)

> Əlavə olunub: 2026-10-17/18 · Branch: `feature/customs-duty-calculator`
> Mənbə: Dövlət Gömrük Komitəsinin (DGK) açıq kalkulyator API-si — `e.customs.gov.az` →
> "Açıq məlumatlar" → "Servislər (API)" → "Kalkulyator-nəqliyyat vasitələri".

## 1. Nə dəyişdi — əvvəl → sonra

| Sahə | Əvvəl | Sonra |
|---|---|---|
| Sifarişlə elan (dealer) | Yalnız `customsIncluded` radio-su ("nəqliyyat **və** gömrük daxildir / daxil deyil", məcburi) — diler gömrük məbləğini görmürdü | **(yekun model, 2026-10-18)** "Qiymətə nə daxildir?" bloku: iki **müstəqil, istəyə bağlı kart** (eyni quruluş: ikon, checkbox başlığı, bir sətirlik izah; işarələnəndə xətlə ayrılmış gövdə açılır) — **"Gömrük rüsumu qiymətə daxildir"** (işarələnəndə "Avtomobil haradan gətirilir?" — iki düyməli seçim *Digər ölkələr / Azad ticarət ölkəsi*, defolt birincisi, (i)-də ölkə siyahısı — və iri şriftlə "Qiymətinizə daxil olan təxmini gömrük ≈ X" + "Gömrük necə hesablanır ⓘ") və **"Nəqliyyat (karqo) xərci qiymətə daxildir"** (izah: dəniz/quru karqo, sığorta, yükləmə; işarələnəndə alıcıya nə deyildiyi yazılır). Altında: "Alıcı qiymətin altında görəcək: «…»". Sifarişlə checkbox-u (Kreditlə ilə yer dəyişib) qiymət yazılmayınca kilidlidir; səbəb yalnız klikləyəndə görünür. (Aralıq variantlar — "xərcləri qiymətə əlavə et" switch-i, nəqliyyat məbləği inputu — ləğv olunub.) |
| Sifarişlə elan (alıcı, detal) | Yalnız "Sifarişlə" nişanı; gömrük haqqında heç bir məbləğ yox idi | Qiymətin sağında **həmişə ⓘ** (`InfoPopover` — hover/tap ilə açılan, üzərindəykən bağlanmayan panel). Nə isə daxildirsə qiymətin **altında bir sətir**: "Qiymətə gömrük rüsumu və nəqliyyat xərci daxildir" / "…gömrük rüsumu daxildir" / "…nəqliyyat xərci daxildir"; heç biri yoxdursa heç nə yazılmır. **ⓘ paneli:** daxildir/daxil deyil ifadəsi; gömrük daxildirsə "Qiymətə daxil olan təxmini gömrük ≈ X" (+ nəqliyyat daxil deyilsə qeyd), daxil deyilsə "Qiymətə əlavə — təxmini gömrük ≈ X" + "Ümumi təxmini qiymət ≈ qiymət + X"; içində ikinci hover **"Gömrük necə hesablanır ⓘ"** — DGK-nın bütün sətirləri, mənşə, tarix. Gömrük **hər sifarişlə elan üçün** hesablanır (daxil olub-olmamasından asılı olmayaraq). Mobil: ⓘ və sətir qiymət etiketinin altında, sağda |
| Sifarişlə elan (alıcı, kart) | Kartda yalnız "Sifarişlə" | Qiymətin **altında** qısa yaşıl yazı: "Gömrük daxildir" / "Nəqliyyat daxildir" / "Gömrük və nəqliyyat daxildir"; heç biri daxil deyilsə heç nə. İkon yoxdur |
| İctimai səhifə | Yox idi | `/sehifeler/gomruk-kalkulyatoru` (footer → Kömək → "Gömrük kalkulyatoru"): istifadəçi hər şeyi özü yazır (kataloqa bağlı deyil) + "avtomobili ölkəyə gətirmək" bələdçisi, sitemap-ə əlavə olunub |
| Tarif monitorinqi | Yox idi | Gündəlik benchmark job-u: DGK nəticələri dəyişsə **bütün adminlərə bildiriş** + saxlanmış təxminlər yenidən hesablanır; API tam çöksə bir dəfə "əlçatmaz", bərpada bir dəfə "yenidən işləyir" bildirişi |
| `cars` cədvəli | — | `customs_duty_estimate`, `customs_duty_breakdown` (jsonb), `customs_duty_usd_course`, `customs_duty_calculated_at` (V96) |
| Yeni cədvəl | — | `customs_settings` — monitor vəziyyəti (V97) |
| `cars` cədvəli (V98–V103) | `customs_included` (birləşmiş radio) | Yekun sütunlar: `customs_included`, `transport_included` (V102), `customs_origin` (V101). **V103** aralıq sütunları silir (`customs_shown`, `transport_cost`, `transport_cost_currency`) və boşları `false`-a normallaşdırır. Köhnə klient yalnız `customsIncluded` göndərirsə (o vaxt "nəqliyyat **və** gömrük" demək idi) `transportIncluded` da ondan götürülür |
| Mobil API kontraktı | — | `CarResponse`-a `customsDutyEstimate/Breakdown/CalculatedAt` + `DutyLineItem` sxemi; **v2:** `customsShown`, `transportCost`, `transportCostCurrency`. Dart client yenidən generasiya olunub. Mobil tətbiqin öz UI-ı və admin `CarFormModal` hələ köhnə radio-nu göndərir — backend onu `customsShown`-a çevirir |

## 1a. Sifarişlə qiymət — mənbə ilə eyni (2026-11-03, V113, budaq `feature/order-price-breakdown`)

Mənbədə 10 sifarişlə elan yoxlanıldı (siyahı, 9 detal, tövsiyələr səhifəsi). Orada sifarişlə qiymət **həmişə Bakıya çatdırılmış qiymətdir**, detalda "Qiymət nədən ibarətdir" bloku var və gömrük **qiymət − Bakı təhvili** kimi göstərilir (8 elanın 8-i bu düsturla, biri "≈ 0 ₼" — hesablama yox, fərqdir). Sahibin qərarı: dilerin seçimi qalır — gömrük qiymətə daxildir, ya yox.

| Sahə | Əvvəl | Sonra |
|---|---|---|
| Elan forması (web) | İki kart: "Gömrük daxildir" (seçiləndə kalkulyator) və "Nəqliyyat (karqo) daxildir" | **Bir checkbox, defolt seçili:** "Gömrük qiymətə daxildir". Seçili → qiymət yekundur; istəyə bağlı **"Bakı təhvili (gömrüksüz)"** (məbləğ + valyuta) və canlı "Gömrük xərcləri ≈ qiymət − təhvil". Seçilməyib → qiymət Bakı təhvilidir; mənşə + DGK təxmini + "Cəmi (təxmini)". **Nəqliyyat kartı çıxdı** — sifarişlə qiymət həmişə çatdırılma daxil. Sifarişlə elanda **şəhər soruşulmur** |
| Elan forması (mobil) | "Daxildir / daxil deyil" radio, defolt yox | Eyni radio, **defolt "daxildir"**; daxildirsə Bakı təhvili sahəsi + canlı gömrük; seçimə görə izah; şəhər seçimi gizlənir |
| Detal (web + mobil) | Web: ⓘ paneli və qiymət altında "Qiymətə … daxildir" sətri; mobil: heç nə | **"Qiymət nədən ibarətdir"** bloku: daxildirsə Bakı təhvili (X $ ≈ Y ₼) + Gömrük xərcləri ≈ (qiymət − Y); daxil deyilsə Bakı təhvili (= qiymət) + Gömrük xərcləri (təxmini) ⓘ + Cəmi (təxmini); hesablanmayıbsa "hesablanır…". Altında qayda sətri. Daxildir, amma təhvil yazılmayıb → yalnız qayda sətri. "Şəhər" sətri → **"Xaricdən gətirilir"** |
| Kart (web + mobil) | Web: "Gömrük daxildir" yaşıl sətri; mobil: alt sətir boş | Yaşıl sətir çıxdı; alt sətir **"Sifarişlə, tarix"** (mənbədəki kimi) |
| Backend | `transportIncluded` dilerin seçimi | `transportIncluded` sifarişlədə **həmişə true** (V113 köhnələri də); yeni `bakuDeliveryPrice` + `bakuDeliveryPriceCurrency` (yalnız gömrük daxil olanda saxlanır, valyuta defolt USD); qiymətdən çoxdursa `listing.order_delivery_above_price` (400). Valyuta: `DisplayRates` (1 $ = 1.70 ₼, 1 € = 1.85 ₼ — web/mobil ilə eyni) |
| Mobil API | Detalda gömrük məlumatı yox idi | `MobileCatalogDetailResponse` + `CreateCarRequest`/`CarResponse`: `bakuDeliveryPrice`, `bakuDeliveryPriceCurrency`, detalda `customsDutyEstimate`; Dart klient yenidən generasiya |

Testlər: backend `CustomsDutyListingIntegrationTest` (6 yeni), `CarServiceOrderListingIntegrationTest`, `DisplayRatesTest`; web `orderExtraCosts.test.ts`, `OrderPriceInfo.test.tsx`, `ListingOrderCostsField.test.tsx`, `listingFormSchema.test.ts`, `CarCard.test.tsx`; mobil `order_price_breakdown_test`, `order_price_breakdown_block_test`, `listing_commercial_details_test`, `listing_request_mapper_test`, `catalog_listing_card_test`.

### 1b. Başlıq qiyməti = yekun, izah sətri yox (2026-11-04, budaq `fix/order-price-headline-total`)

Sahibin iradı: mənbədə böyük qiymət həmişə yekun (ən böyük) rəqəmdir, bizdə gömrük daxil olmayanda başlıqda Bakı təhvili, yekun isə blokun içində idi; görünən qayda sətri də 2026-10-18 "sadə, ətraflı yalnız hover-də" qərarına zidd idi.

| Sahə | Əvvəl | Sonra |
|---|---|---|
| Başlıq qiyməti — detal + kart (web + mobil), gömrük **daxil deyil** | Bakı təhvili (məs. ≈ 21 760 ₼, altında 12 800 $) | **≈ Bakı təhvili + gömrük təxmini** (məs. ≈ 29 092 ₼), xarici valyuta sətri yoxdur. Təxmin hələ hesablanmayıbsa — əvvəlki kimi Bakı təhvili |
| Başlıq qiyməti, gömrük **daxil** | Qiymət | Dəyişmədi (qiymət onsuz da yekundur) |
| "Qiymət nədən ibarətdir" bloku | Bakı təhvili, gömrük, (daxil deyilsə) "Cəmi (təxmini)" sətri + altında qayda sətri ("Qiymətə … daxildir / daxil deyil") | Yalnız **Bakı təhvili** və **Gömrük xərcləri** (daxil deyilsə "(təxmini)" + ⓘ hesablama). "Cəmi" sətri və qayda sətri **çıxdı** — başlıq yekundur. Daxildir, amma təhvil yazılmayıb → **heç nə** (əvvəl tək qayda sətri) |
| Mobil siyahı API | `MobileCatalogListingResponse`-da gömrük sahəsi yox | `customsIncluded`, `customsDutyEstimate` əlavə olundu (kart yekunu hesablaya bilsin); Dart klient yenidən generasiya |
| Kod | — | Web: `buildListingCardPriceRow({ orderTotalAzn })` (`@cars/shared`), `orderTotalAzn(car)` (`orderExtraCosts.ts`); mobil: `buildListingCardPriceRow(orderTotalAzn:)`, `OrderPriceBreakdown.headlineTotalAzn`, `CatalogListing.orderTotalAzn`. Silinən mətnlər: `order.price.noteIncluded/noteNotIncluded`, mobil `orderPriceTotal`, `orderPriceNoteIncluded/NotIncluded`. Elan formasındakı "Cəmi (təxmini)" önizləməsi qaldı (diler üçündür) |

Qeyd: filtr və sıralama hələ saxlanılan qiymətlə (Bakı təhvili) işləyir — başlıqdakı yekun yalnız göstərişdir.

### 1c. Gömrük həmişə sistem tərəfindən hesablanır — dilerin seçimi yoxdur (2026-11-04, budaq `fix/order-price-auto-customs`, V114)

Sahibin qərarı: "Elan yaradarkən checkbox-u sil. Prosesi sadələşdiririk, sistem avtomatik hesablayıb istənilən sifarişlə elanında bunu göstərəcək." §1a-dakı "gömrük daxildir / daxil deyil" seçimi və §1a/§1b-dəki "Bakı təhvili" sahəsi ləğv olundu.

| Sahə | Əvvəl (§1a/§1b) | Sonra |
|---|---|---|
| Elan forması (web + mobil) | "Gömrük qiymətə daxildir" checkbox (mobil: radio), daxildirsə "Bakı təhvili (gömrüksüz)" sahəsi | **Seçim yoxdur.** "Gömrük" bölməsində bir izah ("Elanın qiyməti Bakı təhvili qiymətidir… gömrük avtomatik hesablanır") + mənşə + canlı gömrük və ≈ cəmi önizləməsi (web) |
| Elanın qiyməti | Seçimdən asılı: ya yekun, ya Bakı təhvili | **Həmişə Bakı təhvili** (çatdırılma daxil, gömrük yox) |
| Detal bloku | Daxildirsə Bakı təhvili + (qiymət − təhvil); təhvil yazılmayıbsa **heç nə** | **Hər sifarişlə elanda:** "Bakı təhvili 27 000 $ ≈ 45 900 ₼" (bir sətir) + "Gömrük xərcləri ≈ 11 000 ₼" (sistemin hesabı); hesablanmayıbsa "hesablanır…" |
| Başlıq qiyməti (detal + kart) | Yalnız "daxil deyil"də ≈ cəmi | **Hər sifarişlə elanda ≈ qiymət + gömrük** (məs. ≈ 56 900 ₼); gömrük hələ hesablanmayıbsa qiymətin özü |
| Backend | `customsIncluded` dilerdən, `bakuDeliveryPrice` saxlanırdı; qiymətdən çoxdursa `listing.order_delivery_above_price` | `applyOrderExtraCosts` həmişə `customsIncluded=false`, `bakuDeliveryPrice=null` (köhnə klientin göndərdiyi nəzərə alınmır); xəta kodu silindi. **V114:** mövcud sifarişlə elanlar da `customs_included=false`, təhvil sahələri boşaldılır |
| Kod | — | Web: `orderPriceBreakdown` tək hal (`kind: 'order'`), `ListingOrderCostsField` checkbox-suz, `bakuDeliveryOf`/`bakuDeliveryAbovePrice` silindi. Mobil: `OrderPriceBreakdown.of` yalnız qiymət + təxmin, `ListingCommercialDetails`-dən `customsIncluded`/`bakuDelivery*` çıxdı. Silinən mətnlər: `listing.orderPrice.customsIncluded/includedHint/notIncludedHint/delivery.*/deliveryAbovePrice`, `order.price.customsEstimated` və mobil analoqları |

DB sütunları (`baku_delivery_price*`, `customs_included`) və API sahələri geri uyğunluq üçün qalır, amma sifarişlə elanda həmişə boş / false-dur.

### 1d. Elan formasında diler üçün izah, mənşə seçimi və canlı hesab (2026-11-04, budaq `feature/order-customs-form-guide`)

Sahibin tələbi: diler "Sifarişlə" seçəndə sistemin avtomatik hesabını görməli, Bakı təhvilini yazmalı olduğunu peşəkar, aydın dildə başa düşməli; yeganə seçimi mənşədir (Digər ölkələr / Azad ticarət, defolt Digər), qısa izah + ⓘ-da ətraflı.

| Sahə | Əvvəl (§1c) | Sonra |
|---|---|---|
| Web — "Gömrük" bölməsi | Başlıq "Gömrük", bir sətir izah; mənşə — iki kiçik düymə, ⓘ-da azad ticarət ölkələri; önizləmə: gömrük + cəmi | Başlıq **"Gömrük avtomatik hesablanır"** + ⓘ (DGK kalkulyatoru, hansı məlumatlar nəzərə alınır, serverdə yenidən hesablanma, alıcının nə gördüyü); izah: "Qiymət sahəsinə Bakı təhvilini (gömrüksüz) yazın… sizdən yalnız mənşə tələb olunur". Mənşə — **iki kart yan-yana**, hər birində qısa izah (Digər: "Avropa, ABŞ, Koreya… idxal rüsumu tətbiq olunur"; Azad ticarət: "həm istehsal, həm göndərmə — idxal rüsumu tutulmur" + ⓘ ölkə siyahısı), defolt Digər. Önizləmə **"Alıcı elanda görəcək"**: Bakı təhvili, Gömrük xərcləri ≈ (ⓘ sətirlər), **Elanın qiyməti ≈** |
| Mobil — "Gömrük" bölməsi | Başlıq + bir sətir izah; mənşə seçimi **yox idi** (həmişə OTHER), canlı hesab **yox idi** | Web ilə eyni mətnlər; ⓘ toxunanda **alt panel** açılır (hover toxunuşda yoxdur); mənşə — iki radio, hər birində izah, azad ticarət yanında ⓘ ölkə siyahısı; **canlı hesab** (450 ms debounce, web-in qaydaları): Bakı təhvili, Gömrük ≈, Elanın qiyməti ≈; spesifikasiya çatmırsa / kalkulyator cavab vermirsə aydın status |
| Mobil API | Gömrük önizləməsi yox idi | **`POST /api/mobile/v1/listings/customs-preview`** (yalnız DEALER/ADMIN) — web-in `/api/customs/preview` ilə eyni cavab; ortaq məntiq `CustomsDutyService.estimateOrFail`. Dart klient: `CustomsDutyRequest`/`CustomsDutyEstimate` |
| Mobil sorğu | `customsOrigin` göndərilmirdi | Sifarişlə elanda `customsOrigin` (OTHER / FREE_TRADE) göndərilir, redaktədə geri yüklənir, qaralamada saxlanır |

Mənbədə olan, bizdə hələ olmayan: "Sifarişlə" nişanının yanında tövsiyələr səhifəsinə keçid (alıcı üçün 7 bənd); axtarışda "Hamısı / Satışdadır / Sifarişlə" seçimi və başlıqda "Sifarişlə" menyusu.

## 2. DGK API — kəşf edilmiş faktlar (2026-10-17, canlı yoxlanılıb)

- `POST https://c2b-fbusiness.customs.gov.az/api/v1/dictionaries/calAutoDutyv2` — açar/token **tələb etmir**.
- Request: `{"autoType":"Car","engineType":"Petrol","engine":2000,"commerceType":"nonFree","issueDate":"01.07.2020","price":20000}` — `price` **USD**, `engine` sm³, `issueDate` `dd.MM.yyyy`.
- **`commerceType` = mənşə (istehsal) və göndərən ölkə** (e.customs.gov.az-ın öz JS bundle-ından təsdiqlənib, 2026-10-18): `nonFree` — "Digər ölkələr"; `free` — "Azad ticarət sazişi bağlanan ölkədə istehsal olunub və oradan gətirilir" (Rusiya, Gürcüstan, Moldova, Ukrayna, Özbəkistan, Türkmənistan, Qazaxıstan, Qırğızıstan, Tacikistan) → **idxal rüsumu (kod 20) = 0**. Başqa dəyər → 422 "Ticarət növü düzgün seçilməyib".
- **Düzəldilmiş səhv (2026-10-18):** əvvəl hər sorğuda `"Free"` göndərilirdi → idxal rüsumu həmişə 0, ƏDV də azalırdı; təxminlər ~30% az idi (məs. 2018 dizel 2.0 L, 45 000 AZN: **10 466,62 → 15 281,02 AZN**, fərq 4 080 AZN idxal rüsumu + ƏDV). İndi mənşəni **diler seçir** (gömrük checkbox-u işarələnəndə; defolt "Digər ölkələr"; köhnə sətirlər OTHER); ictimai kalkulyatorda da "İstehsal və göndərən ölkə" **məcburi seçimdir, defolt yoxdur** — Gömrük Komitəsinin formasında olduğu kimi. **V100** bütün saxlanmış təxminləri silir → saatlıq recompute düzgün dəyərlə doldurur; monitor benchmark açarları `benchmark:v2:`-yə keçdi (yalançı "tarif dəyişdi" bildirişi olmasın).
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
