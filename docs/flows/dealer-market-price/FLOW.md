# Dilerin elanlarında bazar qiyməti — axın (FLOW)

> Test halları: [`CASES.md`](CASES.md). Plan: [`docs/planning/dealer-growth-tasks.md`](../../planning/dealer-growth-tasks.md) Task 5.2 / 5.3.
> Sahib: `dealer-agent`. Yazılıb: 2026-11-05, budaq `feat/dealer-growth`.

**Əvvəl → indi (2026-11-05):** əvvəl qiymət qiymətləndirməsi yalnız elan **yaradılarkən və ya redaktə
olunarkən** görünürdü: `POST /cars/price-assessment`, yalnız fırıldaq hədləri (median×0.35 – ×3). Artıq
dərc olunmuş elanın bazara nisbətən harada olduğunu diler heç yerdə görmürdü. İndi dilerin "Elanlarım"
siyahısında (web və mobil) hər canlı elanın yanında "Bazardan ucuz / Bazar qiymətində / Bazardan baha"
etiketi var, yanında yazılı olaraq "Oxşar N elanın median qiyməti: X".


> **Düzəliş (2026-11-06):** əvvəl fərq faizi 2 rəqəmə yuvarlaqlaşdırılırdı — median 30 000-də 26 999 (−10,003%) "bazar qiymətində" çıxırdı. İndi müqayisə yuvarlaqlaşdırmasızdır (qiymət·100 ilə median·(100 ± 10)). Test: `MarketPriceServiceTest#positionBands`.

## 1. Hesablama (`com.cars.ai.MarketPriceService`)

- **Müqayisə elanları və median `PriceOutlierService.assess(Car)` ilə eynidir.** Meyar: eyni marka/model, il ±1, eyni vəziyyət, eyni valyuta, ACTIVE, elanın özü xaric. Əvvəl eyni şəhər yoxlanır, 5-dən az elan varsa bütün ölkə. Yeni alqoritm yoxdur.
- **Mövqe:** median ətrafında ±10% (`MARKET_BAND_PERCENT`). −10%-dən aşağı → `BELOW`, +10%-dən yuxarı → `ABOVE`, sərhədlər daxil olmaqla arası → `MARKET`.
  - **Plandan fərq:** plan mövqeni `lowerBound/upperBound` sərhədlərindən götürməyi deyirdi. Bunlar fırıldaq hədləridir (0.35× və 3×). Onlarla demək olar ki, hər elan "bazar qiymətində" görünərdi, ona görə median ±10% seçildi.
- **Az məlumat:** 5-dən az müqayisə elanı varsa cavab `{"available": false}` olur, mövqe və median uydurulmur. UI heç nə göstərmir.
- **Yalnız ACTIVE:** qaralama, yoxlamada, satılmış və s. elanlarda sahə ümumiyyətlə yoxdur.
- **Keş:** hər elan üçün 6 saat yaddaşda saxlanır (instans daxilində). Elanın qiyməti və ya valyutası dəyişən kimi dərhal yenidən hesablanır. Keş 20 000 elanı keçəndə təmizlənir.
- İstifadə olunmayan `Car.priceBadge` / `estimatedFairPrice` sahələrinə toxunulmayıb. Onları heç bir kod doldurmur, ictimai cavabda həmişə `null` olurlar.

## 2. Harada görünür, harada görünmür

| Səth | `marketPrice` |
|---|---|
| `GET /api/dashboard/listings` (web "Elanlarım") | ✅ |
| `GET /api/mobile/v1/listings` (salon üzvü) | ✅ (eyni `DashboardService.getMyListings`) |
| `GET /api/cars/{id}`, `/api/cars`, `/api/cars/dealer/{id}`, mobil kataloq | ❌ heç vaxt — testlə yoxlanır |

## 3. UI

- **Web:** `apps/public/src/modules/dashboard/components/MarketPriceBadge.tsx` — `MyListingsView`-da 30 günlük rəqəmlərin altında. Rəngli çip və median mətni. Median mətni yalnız hover-də yox, hər zaman yazılı görünür (toxunma ekranında da oxunsun).
- **Mobil:** `MarketPriceLine` (`managed_listing_card.dart`) — eyni çip və mətn. Xəritələmə `ListingRepositoryImpl.mapMarketPrice`: `available=false` → `null`.
- **Mətnlər:** web `dash.marketPrice.*`, mobil `marketPrice*` (az/en/ru).
