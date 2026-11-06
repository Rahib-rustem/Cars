# Dilerin elanlarında bazar qiyməti — test halları (CASES)

> Axın: [`FLOW.md`](FLOW.md). Format: `docs/flows/README.md`. Sahib: `dealer-agent`.

## Xülasə

- **Yazılıb:** 2026-11-05, budaq `feat/dealer-growth`. ✅ = keçir (2026-11-06 tam qaçış: backend 1147, web 568 + shared 93 + admin 30, mobil 895). ❌ = hələ yazılmayıb.

**Test faylı qısaltmaları:**
`U` = `backend/src/test/java/com/cars/ai/MarketPriceServiceTest.java` ·
`HTTP` = `…/dealer/SalonSeoMarketPriceHttpIntegrationTest.java` ·
`MPB` = `apps/public/src/modules/dashboard/components/MarketPriceBadge.test.tsx` ·
`MCARD` = `apps/mobile/test/features/listings/presentation/widgets/managed_listing_card_market_price_test.dart`

| ID | Hal | Növ | Platforma | Test | Status |
|---|---|---|---|---|---|
| MP-U-001 | ±10% sərhədləri (−10% və +10% MARKET daxilindədir) | kənar | BE | `U#positionBands` | ✅ |
| MP-U-002 | 5-dən az müqayisə elanı → `available=false`, mövqe və median yoxdur | mənfi | BE | `U#notAvailableWithoutComparables` | ✅ |
| MP-U-003 | ACTIVE olmayan hər status → sahə yoxdur, hesablama aparılmır | mənfi | BE | `U#nonActiveListingsGetNothing` | ✅ |
| MP-U-004 | Keş: 6 saat ərzində təkrar hesablanmır; qiymət/valyuta dəyişəndə və ya vaxt bitəndə yenidən hesablanır | keş | BE | `U#cacheResetsOnPriceChangeAndExpiry` | ✅ |
| MP-001 | Real DB: BELOW / MARKET / ABOVE, median, müqayisə sayı, valyuta | müsbət | BE | `HTTP#dealerListShowsMarketPosition` | ✅ |
| MP-002 | Real DB: müqayisəsiz elan → `{"available": false}` | mənfi | BE | `HTTP#dealerListShowsMarketPosition` | ✅ |
| MP-003 | Qaralamada sahə yoxdur | mənfi | BE | `HTTP#dealerListShowsMarketPosition` | ✅ |
| MP-004 | Mobil siyahıda eyni dəyər | paritet | BE | `HTTP#dealerListShowsMarketPosition` | ✅ |
| MP-005 | Qiymət dəyişəndə növbəti sorğuda yeni mövqe | keş | BE | `HTTP#priceChangeRecomputes` | ✅ |
| MP-006 | İctimai elan, vitrin, kataloq, mobil kataloq cavablarında sahə yoxdur | təhlükəsizlik | BE | `HTTP#marketPriceNeverPublic` | ✅ |
| MP-UI-001 | Web: üç etiket və median mətni | müsbət | web | `MPB` | ✅ |
| MP-UI-002 | Web: `available=false` və ya sahə yoxdursa heç nə | mənfi | web | `MPB` | ✅ |
| MP-M-001 | Mobil: üç etiket və median mətni | müsbət | mobil | `MCARD` | ✅ |
| MP-M-002 | Mobil: sahə yoxdursa sətir yoxdur | mənfi | mobil | `MCARD` | ✅ |
| MP-M-003 | Mobil xəritələmə: available → domen, false/null → null | müsbət/mənfi | mobil | `MCARD` | ✅ |
