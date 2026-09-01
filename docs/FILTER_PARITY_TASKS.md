# Filter parity — mobil veb ↔ mobil app

**Məqsəd:** `apps/public` mobil veb filter sheet (`CarFilters.tsx`, `lg:hidden`) ilə `apps/mobile` `CatalogFilterSheet` **funksionallıq və dizayn** baxımından bir-bir eyni olmalıdır.

**Referans (source of truth):** veb mobil sheet — `PrimaryFilterFields` (compact) + `AdvancedFiltersPanel` (sheet).

---

## Status xülasəsi

| # | Tapşırıq | Prioritet | Status |
|---|----------|-----------|--------|
| F1 | Sıfırla sheet-i bağlamasın — yalnız formu təmizləsin (veb kimi) | P0 | ✅ |
| F2 | Quick chip grid: **2 sütun** (veb `grid-cols-2`), 3 yox | P0 | ✅ |
| F3 | Sheet başlığı **Filtrlər** (`listing.filters.mobileTitle`) | P1 | ✅ |
| F4 | Footer: **Sıfırla** + **Axtar** (veb `listing.filters.reset` / `action.search`) | P1 | ✅ |
| F5 | **Ətraflı axtarış · N** — aktiv advanced filter sayı | P1 | ✅ |
| F6 | Kataloq trigger: tam en **Filtr (N)** düyməsi (veb `lg:hidden` button) | P1 | ✅ |
| F7 | Advanced bölmə sırası: Specs → History → Tech → Extras → Popular makes | P2 | ✅ struktur uyğundur |
| F8 | Section divider / uppercase başlıqlar (`SectionTitle` stili) | P2 | ⏳ |
| F9 | Qiymət range: `ConnectedRange` group label **Qiymət** (veb `car.price`) | P2 | ⏳ |
| F10 | İl range: tək joined row (`ConnectedRange variant=year`) | P2 | ⏳ |
| F11 | Aktiv filter chip-ləri kataloq üstündə (veb `ActiveFilterChips`) | P2 | ✅ `CatalogResultsHeader` |
| F12 | Runtime flag: Sifarişlə chip-ləri `CatalogConfig` / `ORDER_LISTINGS` | P1 | ✅ |
| F13 | Filter param parity + CI contract | P1 | ✅ `listings-api-contract.json` |
| F14 | E2E: veb mobil sheet + app sheet eyni filter → eyni nəticə | P3 | ⏳ |

**Simvol:** ✅ bitdi · 🔄 işdə · ⏳ gözləyir

---

## Compact sheet (default açılış)

Hər iki tərəfdə eyni olmalıdır:

1. Marka + Model (2 sütun)
2. Şəhər (tam en)
3. Qiymət min–max (joined range, **Qiymət** label)
4. Quick chips (2 sütun grid):
   - Yeni / İşlənmiş
   - Stokda / Sifarişlə *(flag aktiv olanda)*
   - Kredit / Barter
5. **Ətraflı axtarış** linki (advanced count badge)
6. Footer **sabit:** Sıfırla | Axtar *(scroll-dan kənar)*

---

## Advanced sheet (Ətraflı axtarış)

1. Compact blok (yuxarıdakı 1–4) yenidən
2. **Yığcam göstər** linki
3. **Xüsusiyyətlər:** il, ban, yanacaq
4. **Tarixçə:** zərbəsiz, rənglənməmiş, ehtiyat deyil, VIN
5. **Texniki:** ID, ötürücü, ban tipi, rəng, bazar, qapı, yer, yürüş, mühərrik, güc, satıcı tipi
6. **Əlavələr** (meta-dan)
7. **Populyar markalar**

**Olmamalı:** sıralama (sort) mobil sheet-də — vebdə də yoxdur.

---

## Dizayn tokenləri (paritet)

| Element | Veb mobil | Mobil app |
|---------|-----------|-----------|
| Sheet max hündürlük | `92dvh` | `92%` ekran |
| Chip grid | `grid-cols-2 gap-1.5` | `crossAxisCount: 2` |
| Section title | `text-[10px] uppercase tracking` | `_SectionLabel` |
| Footer düymələr | `flex-1` + `flex-1` | `Expanded` + `Expanded(flex:2)` |
| Filter trigger | `w-full` secondary button | tam en `OutlinedButton` kataloqda |

---

## Test planı

```bash
# Veb
npm run test --workspace=@cars/public -- src/modules/cars/components/CarFilters.test.tsx

# Mobil
cd apps/mobile && flutter test test/features/catalog/presentation/catalog_filter_sheet_test.dart

# Contract
npm test --workspace=@cars/shared -- --run src/catalog/listingsApiParity.test.ts
```

**Manual:** eyni filter (məs. BMW + Bakı + Kredit + VIN) — veb `/elanlar` və app kataloq eyni sayda elan.

---

## Fayl xəritəsi

| Veb | Mobil app |
|-----|-----------|
| `CarFilters.tsx` | `catalog_filter_sheet.dart` |
| `PrimaryFilterFields.tsx` | `_mainSection()` |
| `QuickFilterChips.tsx` | `catalog_quick_filter_chips.dart` |
| `carFilterUtils.ts` | `catalog_filter.dart` + `catalog_filter_chip_display.dart` |
| `ActiveFilterChips.tsx` | `catalog_results_header.dart` |
| `ConnectedRange` | `catalog_connected_range.dart` |

---

*Son yeniləmə: 2026-09-01 — P0 filter düzəlişləri ilə birlikdə.*
