# Salon səhifəsinin SEO-su — test halları (CASES)

> Axın: [`FLOW.md`](FLOW.md). Format: `docs/flows/README.md`. Sahib: `dealer-agent`.

## Xülasə

- **Yazılıb:** 2026-11-05, budaq `feat/dealer-growth`. ✅ = keçir (2026-11-06 tam qaçış: backend 1147, web 568 + shared 93 + admin 30, mobil 895). ❌ = hələ yazılmayıb.

**Test faylı qısaltmaları:**
`HTTP` = `backend/src/test/java/com/cars/dealer/SalonSeoMarketPriceHttpIntegrationTest.java` ·
`CCT` = `…/car/CarControllerTest.java` ·
`DSEO` = `packages/shared/src/seo/dealerSeo.test.ts` ·
`DSM` = `apps/public/src/shared/libs/seo/dealerSitemap.test.ts` ·
`MDC` = `backend/src/test/java/com/cars/mobile/MobileDealerControllerTest.java` ·
`MREPO` = `apps/mobile/test/features/dealer/data/dealer_repository_impl_test.dart` · `MDS` = `…/dealer/presentation/dealer_detail_screen_test.dart`

| ID | Hal | Növ | Platforma | Test | Status |
|---|---|---|---|---|---|
| SEO-001 | Marka çipləri yalnız canlı ictimai elanları sayır (DRAFT, PENDING yox), ən çox olan birinci | müsbət/mənfi | BE | `HTTP#dealerMakesAndMakeFilter` | ✅ |
| SEO-002 | `?make=` böyük-kiçik hərfə həssas olmadan süzür | müsbət | BE | `HTTP#dealerMakesAndMakeFilter` | ✅ |
| SEO-003 | `make` olmadan vitrin əvvəlki kimi bütün canlı elanları verir | reqressiya | BE | `HTTP#dealerMakesAndMakeFilter`, `CCT#getDealerCars_substitutesBumpAwareSort_whenNoExplicitSortIsRequested` | ✅ |
| SEO-004 | Sitemap: canlı salon + onun marka səhifəsi var | müsbət | BE | `HTTP#sitemapListsLiveSalonsAndTheirMakes` | ✅ |
| SEO-005 | Sitemap: elansız salon və aktiv olmayan salon yoxdur | mənfi | BE | `HTTP#sitemapListsLiveSalonsAndTheirMakes` | ✅ |
| SEO-U-001 | Marka səhifəsinin kanonik URL-i, başlığı, təsviri | müsbət | shared | `DSEO` | ✅ |
| SEO-U-002 | Schema: şəkillər, veb sayt, xidmətlər, markalar; `openingHours` yoxdur | müsbət | shared | `DSEO` | ✅ |
| SEO-U-003 | Boş salon: boş massiv və boş sahə yazılmır | kənar | shared | `DSEO` | ✅ |
| SEO-U-004 | Web sitemap: salon və salon×marka URL-ləri `hubs.xml`-də, AZ-only, prioritetlər | müsbət | web | `DSM` | ✅ |
| SEO-U-005 | Bayraq açıq olanda robots salon yollarını bağlamır, panel yolları bağlı qalır | müsbət | web | `DSM` | ✅ |
| SEO-006 | Mobil: eyni marka siyahısı və `?make=` süzgəci, anonim | paritet | BE | `HTTP#dealerMakesAndMakeFilter`, `MDC#getDealerListings_passesTheMakeFilterThrough`, `MDC#getDealerMakes_returnsTheSalonsLiveMakes` | ✅ |
| SEO-M-001 | Mobil: çipə toxunma şəbəkəni o markaya daraldır, "Hamısı" geri qaytarır | müsbət | mobil | `MDS` | ✅ |
| SEO-M-002 | Mobil: tək markalı salonda çip yoxdur | mənfi | mobil | `MDS` | ✅ |
| SEO-M-003 | Mobil repozitoriya: `make` ötürülür; boş marka adları atılır | müsbət | mobil | `MREPO` | ✅ |
| SEO-E2E-001 | Salon səhifəsində "Kia" çipi → `/avtosalonlar/{slug}/kia`, başlıq "Kia elanları", yalnız Kia kartları, səhifə başlığı "Kia — Salon"; tanınmayan marka → 404 | e2e | web | `apps/e2e/tests/dealer/salon-seo.spec.ts` | ✅ |
| SEO-E2E-002 | `robots.txt` salon yollarını bağlamır; `hubs.xml`-də salon və salon×marka URL-ləri | e2e | web | `apps/e2e/tests/dealer/salon-seo.spec.ts` | ✅ |
