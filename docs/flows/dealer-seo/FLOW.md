# Salon səhifəsinin SEO-su — axın (FLOW)

> Test halları: [`CASES.md`](CASES.md). Plan: [`docs/planning/dealer-growth-tasks.md`](../../planning/dealer-growth-tasks.md) Task 5.1.
> Sahib: `dealer-agent`. Yazılıb: 2026-11-05, budaq `feat/dealer-growth`.

**Əvvəl → indi (2026-11-05):**

| Əvvəl | İndi |
|---|---|
| `robots.txt` `/avtosalonlar`, `/dealers`, `/komek/avtosalonlar` yollarını şərtsiz bağlayırdı ("proqram dayandırılıb"). Halbuki `PUBLIC_SHOWROOM_PROGRAM_ENABLED = true` idi, yəni salon səhifələri canlı idi, amma axtarışa bağlı idi | Bu yollar yalnız bayraq `false` olanda bağlanır (`apps/public/src/app/robots.ts`) |
| `/api/seo/sitemap` cavabındakı `dealers` siyahısı həmişə boş idi (`List.of()`, "müvəqqəti söndürülüb"), web də bu siyahını oxumurdu | Aktiv salonlar, ən azı bir canlı elanı olanlar: salon səhifəsi + stokundakı hər marka üçün bir səhifə. Hamısı `hubs.xml`-ə düşür |
| Salon səhifəsində markaya görə bölmə yox idi | `/avtosalonlar/{slug}/{marka}` səhifəsi (məs. `/avtosalonlar/baku-motors/toyota`) və salon səhifəsində marka çipləri (daxili keçidlər) |
| `AutoDealer` schema: ad, təsvir, loqo, telefon, e-poçt, ünvan | Bunlara əlavə: `image` (loqo + örtük şəkilləri), `sameAs` (veb sayt), `brand` (stokdakı markalar), `amenityFeature` (kredit, trade-in, zəmanət, test sürüşü) |

## 1. Marka səhifəsi

- **Route:** `apps/public/src/app/(main)/avtosalonlar/[slug]/[marka]/page.tsx`. Görünüş eyni `DealerDetailView`-dur (`makeSlug` prop ilə).
- **Marka hansı qayda ilə seçilir:** `GET /api/cars/dealer/{id}/makes` salonun canlı ictimai elanlarındakı markaları sayları ilə qaytarır. URL-dəki slug `toSeoSlug(make)` ilə tutuşdurulur (backend `SlugService.toSlug` ilə eyni qayda; sitemap URL-i də bu qayda ilə qurulur).
- **404:** salonun həmin markada canlı elanı yoxdursa və ya marka tanınmırsa, səhifə `notFound()` qaytarır. Metadata `noindex` olur. Boş səhifə heç vaxt indeksə düşmür.
- **Elanlar:** `GET /api/cars/dealer/{id}?make=` — böyük-kiçik hərfə həssas deyil. Vitrinin digər qaydaları eynidir: yalnız ACTIVE, sifarişlə elanlar bayraq söndürülübsə gizli.
- **Metadata:** `buildDealerMakePageMeta` → `"{Marka} — {Salon}"`, kanonik `/avtosalonlar/{slug}/{marka}`, breadcrumb `Avtosalonlar › Salon › Marka`.
- **Çiplər:** salonda 2 və daha çox marka varsa göstərilir: "Hamısı" + hər marka (say ilə). Aktiv çip `aria-current="page"` alır.

## 1b. Mobil tətbiq (paritet)

- **Əvvəl:** tətbiqin salon ekranında (`dealer_detail_screen.dart`) bütün elanlar bir şəbəkədə idi, marka filtri yox idi.
- **İndi:** web-dəki çiplərin eynisi — "Hamısı" + hər marka (say ilə), üfüqi sürüşür; salonda 2+ marka olanda görünür. Mənbə `GET /api/mobile/v1/dealer/{id}/makes` (anonim), süzgəc `GET /api/mobile/v1/dealer/{id}/listings?make=`. Çip dəyişəndə köhnə şəbəkə yenisi gələnə qədər qalır (skelet yanıb-sönmür). Seçilmiş marka arada satılıb boş qalarsa, "Hamısı"-na qayıtmaq üçün çiplər boş vəziyyətdə də göstərilir.
- Kod: `DealerMake` (domen), `DealerRepository.getDealerMakes`, `DealerListingsController.selectMake`, `DealerMakeChips`.

## 2. Sitemap

- Backend `SeoService.buildDealerEntries()` → `CarRepository.findSalonSitemapRows`: `salon_status = 'ACTIVE'`, slug var, ACTIVE elan var (sifarişlə elanlar bayrağa görə). Hər (salon, marka) üçün bir sətir; salonun `lastModified` dəyəri ən son elanınkıdır.
- Web `dealerSitemapEntries()` (`shared/libs/seo/loadSitemapData.ts`) bu siyahını `hubs.xml`-ə əlavə edir. Yalnız AZ URL-lər yazılır, çünki səhifə metadata-sı AZ kanonik verir. Prioritet: salon 0.65, salon×marka 0.55. Bayraq söndürüləndə siyahı boş qalır.

## 3. Schema (`dealerSchema(dealer, makes)`)

- `image`: loqo + bütün örtük şəkilləri, təkrarsız. Bir şəkil olanda sətir, bir neçə olanda massiv.
- `brand`: stokdakı markalar (`Brand`). `amenityFeature`: xidmətlər (`LocationFeatureSpecification`, `value: true`).
- **`openingHours` qəsdən yoxdur:** profildəki iş saatı sərbəst mətndir ("B.e.–Cümə 09:00–19:00"). schema.org isə `Mo-Fr 09:00-19:00` formatı tələb edir, səhv dəyər yazmaqdansa sahəni buraxırıq. Plan ünvanlar siyahısını (`addresses`) da istəyirdi. Bu sahə salonda var (`dealers.addresses`), amma ictimai cavab (`DealerPublicResponse`) onu vermir, ona görə schema hələ tək `address`-lə qalır. Filialları schema-ya çıxarmaq ayrıca kiçik işdir (DTO + tip + schema). (Əvvəlki redaktədə "sahə yoxdur" yazılmışdı — bu səhv idi.)

## 4. Hələ edilməyənlər

- **Lighthouse (2026-11-06, ölçüldü):** production build (`next build` + `next start`, ayrıca dist qovluğu), test dilerinin məlumatı, Lighthouse 13.6, mobil profil, hər səhifə 3 qaçış — median:

  | Səhifə | Performans | LCP | CLS | TBT |
  |---|---|---|---|---|
  | `/avtosalonlar/avtoline-test-motors` | 87 | 1,4 s | 0 | 526 ms |
  | `/avtosalonlar/avtoline-test-motors/kia` | 99 | 1,4 s | 0 | 86 ms |
  | `/` (müqayisə) | 66 | 5,4 s | 0 | 522 ms |

  Hədəf (LCP < 2,5 s, CLS < 0,1) ödənir. Qeyd: ölçmə lokal maşındadır; maşın yüklü olanda (paralel stendlər, kataloq yoxlayıcısı) eyni səhifələr 34–62 bal göstərdi, ana səhifə də eyni şəkildə düşdü — nəticələr mühitdən asılıdır, prod-da yenidən ölçmək lazımdır. "Əvvəl" ölçməsi yoxdur: salon səhifələri əvvəl indeksə bağlı idi, marka səhifəsi isə yox idi.
- Google Rich Results Test yalnız canlı URL ilə işləyir. Merge-dən sonra prod-da yoxlanmalıdır.
