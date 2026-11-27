# Listings — Elan Həyat Dövrü (Yaratma → Moderasiya → Status → Bump/Görüntü/Telefon)

> Kodla doğrulanıb: `backend/src/main/java/com/cars/car/`, `backend/src/main/java/com/cars/ai/`,
> Flyway `V1`, `V2`, `V13`, `V23`, `V24`, `V52`, `V59`, testlər:
> `CarSpecificationTest`, `CarServiceIntegrationTest`, `CarServiceMediaTest`,
> `ListingModerationPipelineTest`, `MediaServiceValidationTest`, `MediaServiceCdnUrlTest`,
> `AdminModerationServiceTest`. Admin-tərəfli əl ilə moderasiya əməliyyatları üçün bax
> [`ADMIN.md`](./ADMIN.md) §2. AI provayder detalları üçün bax [`AI.md`](./AI.md).

---

## 1. Data modeli (`Car` entity, `cars` cədvəli)

| Qrup | Sahələr |
|---|---|
| Əsas | `make`, `model`, `year`, `price`, `priceCurrency` (default `AZN`), `mileage`, `mileageUnit` (default `km`, həmişə km kimi saxlanılır), `color`, `fuelType`, `transmission`, `condition` |
| Status | `status` (default `PENDING_REVIEW`) |
| Spesifikasiya | `bodyType`, `engineSize`, `horsepower`, `doors`, `seats`, `generationId`, `modificationId`, `drivetrain`, `marketId`, `extras`, `description`, `vin`, `location`, `country` |
| Əlaqə | `contactName`, `contactPhone`, `contactEmail` — **hesab profilindən fərqli ola bilər** |
| **Görüntü** | `viewCount` (default 0) — ümumi sayğac. 2026-11-05-dən hər sayılan baxış və alıcının telefon açması həm də gün üzrə `listing_daily_stats`-a yazılır (dilerin analitikası, [`flows/dealer-analytics`](./flows/dealer-analytics/FLOW.md)) |
| **Bump** | `bumpedAt` (nullable) — uyğunluq `max(createdAt, bumpedAt) + 24saat` ilə hesablanır |
| Nişanlar | `isOfficial`, `hasShowroom`, `vinVerified`, `availableByOrder`, `creditAvailable`, `creditRate`, `barterPossible` — **`hasShowroom` (Salon) və `availableByOrder` (Sifarişlə) qarşılıqlı-istisnadır, bax aşağı** |
| Tarixçə | `hasHit`, `painted`, `forParts` |
| **Gömrük təxmini** (2026-10-18) | `customsDutyEstimate`, `customsDutyBreakdown` (jsonb), `customsDutyUsdCourse`, `customsDutyCalculatedAt` — **yalnız sifarişlə elanlarda, yalnız serverdə hesablanır** (client-dən qəbul olunmur), redaktədə silinib yenidən hesablanır. Bax [`CUSTOMS.md`](./CUSTOMS.md) |
| **Sifarişlə: qiymətə nə daxildir** (2026-10-18, V98–V103) | **Əvvəl:** `customsIncluded` — "nəqliyyat və gömrük daxildir?" tək bəli/xeyr, sifarişlədə məcburi. **Sonra:** iki müstəqil, istəyə bağlı bayraq — `customsIncluded` (gömrük qiymətə daxildir), `transportIncluded` (nəqliyyat/karqo daxildir) + `customsOrigin` (OTHER/FREE_TRADE, gömrük təxmininin mənşəyi). Gömrük təxmini hər sifarişlə elan üçün hesablanır. Sifarişlə yalnız gömrük sahələri (il/yanacaq/mühərrik/qiymət) dolu olanda seçilə bilir. Bax [`CUSTOMS.md`](./CUSTOMS.md) |
| **Sifarişlə: mənbə ilə eyni** (2026-11-03, V113) | **Əvvəl:** iki checkbox (gömrük, nəqliyyat). **Sonra:** qiymət həmişə Bakıya çatdırılmış qiymətdir (`transportIncluded` həmişə true); bir seçim — gömrük daxildir (defolt) / yox; daxildirsə istəyə bağlı `bakuDeliveryPrice` (+valyuta), qiymətdən çox ola bilməz; sifarişlədə şəhər soruşulmur, "Xaricdən gətirilir" göstərilir. Bax [`CUSTOMS.md`](./CUSTOMS.md) §1a |
| **Qiymət intellekti** | `priceBadge`, `estimatedFairPrice`, `priceBadgeUpdatedAt` — **"gecə hesablanır" şərhi var, AMMA heç bir scheduled job onları çağırmır (bax §9) — hazırda ölü sütunlardır** |
| SEO/moderasiya | `slug` (unikal), `rejectionReason` |
| **Moderasiya audit** | `moderationDecision`, `moderationProvider`, `moderationConfidence`, `moderationCheckedAt`, `moderationRawJson` (jsonb) |
| Əlaqələr | `dealer` (opsional), `owner` (fərdi satıcı), `media` (cascade ALL), `inquiries` (cascade ALL) |

**Miqrasiya tarixçəsi:** `V1` (əsas cədvəl) → `V2` (nişanlar, `slug`, `rejection_reason`) → `V13`
(kataloq sahələri) → `V23` (moderasiya audit + `ai_moderation_events` cədvəli +
`users.listing_trust`) → `V24` (valyuta/vəziyyət/əlaqə) → `V52` (mileage vahidi) → `V59`
(`bumped_at`, bu sessiyada əlavə edilib).

**Silmə: HARD DELETE.** `CarStatus`-da `DELETED` yoxdur — `deleteCar`/`deleteCarAsAdmin` sətri
tam DB-dən silir (əvvəlcə media obyektlərini S3/local-dan təmizləyir).
**2026-11-10:** sahibin silməsi (`deleteCar`) indi ictimai keşi də təmizləyir
(`FrontendRevalidateService.revalidateCarListing` — detal, marka/model/şəhər hub-ları).
Əvvəl: satma/redaktə/bump təmizləyirdi, silmə yox — silinmiş elan hub səhifələrində 1 saata qədər
(ISR `revalidate=3600`) görünür, kliklənəndə 404 açılırdı.
**2026-11-15:** silinmiş/olmayan elanın səhifəsi real **HTTP 404** qaytarır (əvvəl «tapılmadı» + 200, soft 404 —
detal seqmentinin `loading.tsx`-i skeleti əvvəl göndərirdi). Yoxlama `apps/public/src/app/(main)/cars/[slug]/layout.tsx`-də;
API xətası (5xx) 404 sayılmır, xəta kimi qalır (`carsApi.getBySlug`).

> **Salon vs Sifarişlə — qarşılıqlı istisna (2026-08-09 real-data QA-da təsdiqlənib, bax
> `QA_REAL_DATA_FINDINGS.md`):** `CarService.java`-da HƏM yaratma (`saveNewCar`), HƏM redaktə
> (`applyCarUpdate`) yolunda eyni şərhlə (`"Salon and Sifarişlə are mutually exclusive labels"`)
> tətbiq olunub — `availableByOrder=true` olan istənilən elanda `hasShowroom` **məcburi
> `false`** qoyulur, dealer-in salonu aktiv olsa belə. Bu, admin-create/update yolunu da əhatə
> edir, heç bir bypass yoxdur. Eligibility tərəfi isə simmetrikdir —
> `isEligibleOrderBusiness(dealer)` = `businessType==IMPORTER` **VƏ YA** `dealer.isSalonActive()`
> — yəni admin aktiv Salon dealer-inə də konkret marka üçün `ORDER_LISTING` icazəsi verə bilər
> (bax `DEALERS.md` "Rəsmi"/brand-authorization bölməsi); sadəcə O KONKRET elanda Salon nişanı
> gizlənir, dealer-in digər elanlarında qalır.

---

## 2. Status state machine

`CarStatus`: `DRAFT` · `PENDING_REVIEW` · `ACTIVE` · `SOLD` · `REJECTED` · `ARCHIVED` · `EXPIRED`

**2026-11-05 — `DRAFT` (əvvəl yox idi):** dilerin toplu idxalından yaranan qaralama. Yalnız sahib
görür (heç bir ictimai sorğu — siyahı, slug, salon səhifəsi, sitemap, mobil kataloq — `DRAFT`
qaytarmır, çünki hamısı `ACTIVE`/`SOLD` süzür), moderasiyaya getmir, bildiriş göndərmir. Adi
redaktə formu ilə (fotolarla, `CreateCarRequest`-in öz validasiyası) saxlananda yayımlanır →
`PENDING_REVIEW`; bu an satıcının yaratma kvotasına sayılır (`ListingAbuseGuard.assertCanPublishDraft`).
60 gün toxunulmayan qaralama silinir, 7 gün əvvəl `LISTING_DRAFT_EXPIRING` bildirişi gedir
(`CarService.purgeStaleDrafts`, gündəlik 03:30). Bax [`flows/dealer-import/FLOW.md`](./flows/dealer-import/FLOW.md).

| Keçid | Necə | Kim |
|---|---|---|
| (idxal) → `DRAFT` | Toplu idxal təsdiqi (`ListingImportService.commit`) | Diler |
| `DRAFT` → `PENDING_REVIEW` | Redaktə formu ilə saxlamaq (foto məcburi) | Diler |
| `DRAFT` → silinib | Sahib silir və ya 60 gün toxunulmayıb | Diler / sistem |
| (yeni) → `PENDING_REVIEW` | Adi yaratma | İstifadəçi/dealer |
| (yeni) → `ACTIVE` birbaşa | Admin-created (`POST /admin/cars`, admin "Yeni elan" = saytla eyni forma) — **moderasiyanı keçir** | Admin |
| istənilən → `PENDING_REVIEW` | **Hər edit statusu sıfırlayır**, yenidən moderasiyaya göndərir | Sahib/admin |
| `PENDING_REVIEW` → `ACTIVE` | AI trust-gate keçəndə avtomatik, ya da admin "Təsdiqlə" | AI/Admin |
| `PENDING_REVIEW` → `REJECTED` | AI rədd edir, ya da admin "Rədd et" (səbəb məcburidir) | AI/Admin |
| `ACTIVE`/`EXPIRED` → `SOLD` | Yalnız sahib; digər statusda 400 `listing.bulk_not_applicable` | Sahib |
| istənilən → `ARCHIVED` | Yalnız admin | Admin |
| istənilən → silinib | Hard delete, sahib və ya admin | Sahib/Admin |

**2026-11-10 düzəliş (audit):** `PATCH /api/cars/{id}/sold` (və mobil `/sold`) statusu yoxlamırdı —
gözləmədə, rədd edilmiş, qaralama elan da `SOLD` olurdu. `SOLD` ictimai göründüyü üçün bu, moderasiyanı
keçmədən (hətta rədd edilmiş) elanı sayta çıxarırdı. İndi `CarService.requireLiveOrExpired`: yalnız
`ACTIVE`/`EXPIRED` → `SOLD`, qalanı 400 `listing.bulk_not_applicable` (toplu əməliyyatla eyni qayda),
status dəyişmir. Test: `CarServiceIntegrationTest#markAsSold_notLiveListing_rejected_andStaysOutOfPublicView`.

**2026-08-17 düzəliş:** `PATCH /api/cars/{id}/status` HTTP endpoint-i silindi — heç bir keçid
yoxlaması, bildiriş, slug regenerasiyası və ya AI event log-u olmadan istənilən statusa keçirən,
heç bir frontend-in istifadə etmədiyi, yuxarıdakı "rəsmi" `approve`/`reject`/`archive`
endpoint-lərinə paralel nəzarətsiz bir yol idi. `CarService.updateStatus(id, status)` metodu özü
yalnız test setup-ı üçün saxlanılıb (HTTP-dən artıq əlçatan deyil).

---

## 3. Yaratma axını

`POST /api/cars` (`DEALER`/`BUYER`/`ADMIN`) → `CreateCarRequest` validasiyası (make/model/il
1900–2030/qiymət>0/kilometraj≥0/rəng/yanacaq/sürətlər qutusu/vəziyyət/əlaqə adı/telefon
`+994XXXXXXXXX`/`ListingMediaLimits.MIN_IMAGES`–`MAX_IMAGES` arası şəkil məcburidir) →
`CarService.saveNewCar`:

**Əlaqə nömrəsi (2026-11-26, R7).** `ValidationPatterns.AZ_CONTACT_PHONE`: `+994` + verilmiş kod + 7 rəqəm.
Mobil 10/50/51 (Azercell), 55/99 (Bakcell), 70/77 (Nar), 60 (Naxtel); şəhər 12 (Bakı), 18 (Sumqayıt),
20–26 (regionlar), 36 (Naxçıvan) — milli nömrə planı (2011-08-01-dən). Eyni siyahı: web
`isAzContactPhone` (`azPhone.ts`), app `isAzContactPhone` (`az_phone.dart`), mobil OpenAPI `pattern`.
- **Əvvəl:** istənilən 9 rəqəm keçirdi (`011…`, `000…` də); mesaj «Düzgün mobil nömrə…» deyirdi.
- **İndi:** verilməmiş kod formada, app-da (sahənin altında, əvvəl yalnız göndər düyməsi gizlənərdi) və
  backend-də rədd olunur; mesaj «Düzgün mobil və ya şəhər nömrəsi daxil edin (məs: 050 123 45 67, 012 345 67 89).»
- Toplu idxal salonun nömrəsini əvvəl normallaşdırır (`AzPhone.normalize`): boşluqla saxlanan salon
  nömrəsi (`+994 12 345 67 89`; dev-də 28 salon) hər sətri «salon» sütununda yıxırdı.
- Giriş (OTP) nömrəsi ayrıca qaydadır (`AZ_MOBILE_PHONE`, SMS üçün yalnız mobil) — dəyişməyib.

1. Vəziyyət bayraqlarının uyğunluğu yoxlanılır (NEW vəziyyətdə `hasHit`/`painted`/`forParts`
   ola bilməz).
2. Sətir saxlanılır, slug yaradılır, yeni şəkillər watermark-lanır.
3. `notifyReview=true`-dursa (adi yaratma/edit üçün belədir, admin-yaratma üçün yox) →
   satıcıya "nəzərdən keçirilir" bildirişi, sonra **transaction commit-dən SONRA**
   (`TransactionSynchronization.afterCommit`) async moderasiya planlaşdırılır.
4. Moderasiya `@Async("moderationExecutor")` ilə tam ayrı thread-də işləyir — sorğu dərhal
   `PENDING_REVIEW` ilə qayıdır, nəticə yalnız bildirişlə çatdırılır.
5. **Tranzaksiyalar (2026-11-26).** Moderasiya öz tranzaksiyasında işləyir; düşərsə (istənilən xəta,
   commit zamanı DB xətası da) ehtiyat addım **təzə** tranzaksiyada elanı
   `moderationProvider=async_error`, `moderationDecision=FAILED` ilə admin növbəsinə yazır və
   adminlərə «Yeni elan moderasiyada» + «əl ilə yoxlama» bildirişlərini göndərir. Ehtiyat addım da
   düşərsə səbəbi `ERROR` log-a yazılır. Hər `ai_moderation_events` sətri ayrıca (`REQUIRES_NEW`)
   tranzaksiyada yazılır.
   - **Əvvəl:** hər şey bir tranzaksiyada idi. Audit sətri DB xətası verəndə `logEvent`-in `catch`-i
     onu zərərsiz göstərirdi, amma PostgreSQL tranzaksiyanı artıq ləğv etmişdi — sonrakı hər yazı,
     ehtiyat addım da daxil, düşürdü: elan qərarsız qalırdı, admin xəbər tutmurdu (REAL-AI-004 bunun
     bir halı idi). Commit zamanı düşən xəta isə ehtiyat addıma heç çatmırdı.
   - **İndi:** audit sətrinin xətası yalnız log-a düşür, moderasiya qərarını verir; moderasiyanın
     özü düşəndə elan yenə admin növbəsinə çatır. Audit sətirləri geri qaytarılan moderasiyada da
     qalır — nə baş verdiyi görünür.

**Model seçimi (2026-11-16).** Formada qrupdakı model (Mercedes «C 300 4MATIC», BMW «320») mənbə
formasında olduğu kimi yalnız qrupu ilə təklif olunur («C-Class», «3-series»). Əvvəl — maşının öz
model adını yazan axtarışda heç nə tapmırdı. İndi — `GET /api/vehicle/makes/{id}/picker-models?q=`
qrupu üzvü ilə də tapır və `matchedModel` qaytarır (web düymədə «C 300 4MATIC bu qrupdadır»);
sorğusuz cavabda hər qrup `memberModels` daşıyır — mobil siyahını lokal axtarır və eyni sətri
göstərir. Saxlanan model yenə qrupdur.

---

## 4. Moderasiya pipeline-ı (`ListingModerationService.moderateAfterSubmit`)

Ardıcıl mərhələlər (hər biri `ai_moderation_events` cədvəlinə bir audit sətri yazır —
`stage`+`decision`+provider+xərc/latency+səbəb kodları):

**Mərhələ 1 — Sərt qaydalar (`ListingRuleChecker`)** — AI aktiv olub-olmamasından asılı olmayaraq
həmişə işləyir. Uğursuz olarsa **birbaşa RƏDD** (heç vaxt avto-təsdiq): min şəkil (3 adi/7
sifarişlə), max şəkil (20 fərdi/48 dealer), max video (1), qiymət aralığı (0–5,000,000 AZN),
kataloq (make/model/il), il aralığı (1950–bu il+1), kilometraj, spesifikasiya, rəng, yer,
telefon, təsvirdə əlaqə/link aşkarlanması, "ilkin ödəniş" dilində qiymət.

**Mərhələ 1b — Qiymət kənarlaşması (`PriceOutlierService`)** — heç vaxt avto-rədd etmir, sadəcə
`REVIEW`-a göndərir (median × 0.35–3.00 aralığından kənar, zədəli/rənglənmişdə aralıq 0.10-a
qədər daralır; ən azı 5 müqayisə lazımdır, olmasa keçilir).
`moderation_raw_json` və hadisənin `raw_json`-u JSON-dur:
`{"kind":"PRICE_OUTLIER","price","currency","median","lowerBound","upperBound","comparables","conditionRelaxed"}`;
admin moderasiya kartı onu «Qiymət anomaliyası: qiymət 900 AZN, gözlənilən 13 475 AZN – 115 500 AZN (median 38 500 AZN, 6 oxşar elan)»
kimi göstərir (`priceOutlierSummary`). Aylıq AI tavanı keçiləndə: `{"kind":"BUDGET_HARD_CAP","hardCapUsd","monthToDateUsd"}`.
- **Əvvəl (2026-11-26-dək, R4):** hər iki yol `jsonb` sütununa adi mətn yazırdı → PostgreSQL bütün moderasiya
  tranzaksiyasını geri qaytarırdı: elan qərarsız qalırdı, admin «Yeni elan moderasiyada» bildirişi almırdı (yalnız AI açıq olanda).
- **İndi:** bütün `jsonb` yazıları `ListingModerationService#asJsonb`-dan keçir — JSON olduğu kimi, qalan hər şey
  `{"text": …}` kimi saxlanır; qeyd (`median=…`) hadisənin `message` sahəsindədir.

**Mərhələ 2 — Təhlükəsizlik (OpenAI Moderation, `omni-moderation-latest`, pulsuz)** — mətn
yoxlanılır (make+model+yer+təsvir). `flagged=true` → dərhal RƏDD, **Policy mərhələsi tam
keçilir**. Açar konfiqurasiya olunmayıbsa sakitcə keçilir.

**Mərhələ 3 — Policy (Gemini əsas, OpenAI fallback)**:
- Əsas: Gemini (`gemini-flash-latest`) — şəkillər (6-yə qədər, hər biri ≤1.5MB) + video (≤8MB)
  göndərilir. Brend uyğunsuzluğu, ekran görüntüsü/watermark/əlaqəsiz media, bulanıqlıq yoxlanılır.
- Gemini mövcud deyilsə **və** `openai_fallback_enabled=true` (default true) → OpenAI
  `gpt-4o-mini` — **YALNIZ MƏTN, şəkil/video görmür**, prompt-da açıq deyilib "heç vaxt APPROVE
  qaytarma".
- **Hər iki AI provayder aşağı olarsa** → `PENDING_REVIEW`-da qalır, `FAILED` statusu ilə —
  heç vaxt avto-qərar vermir (test: `bothAiProvidersDown_staysPendingNeverAutoDecides`).
- Video varsa amma yoxlana bilməyibsə, APPROVE nəticəsi `REVIEW`-a düşürülür (`VIDEO_UNVERIFIED`).

**Mərhələ 4 — Etibar qapısı (yalnız AI APPROVE olanda)**: avto-dərc üçün İKİSİ də lazımdır:
`moderation_auto_publish_trusted=true` (default true) **VƏ** satıcının `listingTrust=TRUSTED`.
İkisi də doğrudursa → `ACTIVE`. Əks halda AI təsdiq edib olsa da admin növbəsində gözləyir.

**AI söndürülübsə** (`app.ai.moderation.enabled=false` və ya `ai_settings.ai_moderation_enabled`
DB-də false) — qaydalar yenə işləyir, AI tam keçilir, **həmişə** `REVIEW`-a (admin növbəsinə)
göndərilir, heç vaxt avto-dərc etmir.

**Vacib qayda:** AI-nin avto-rəddi heç vaxt abuse-strike sayılmır — yalnız insan admin AI-nin
təklif etdiyi kodu təsdiqləyərək rədd etsə say artır (bax `ADMIN.md` §2 və §10 aşağıda).

---

## 5. Bump (pulsuz gündəlik yuxarı çəkmə)

`POST /api/cars/{id}/bump` — yalnız sahib, yalnız `ACTIVE` və ya `EXPIRED` elan (`EXPIRED` → `ACTIVE`,
"yenidən aktivləşdir"). Başqa status → 400 `listing.bulk_not_applicable` (2026-11-10-a qədər səhvən
403 `listing.not_owned` — "elan sizin deyil" — qayıdırdı). Cooldown: **24 saat**,
`max(createdAt, bumpedAt) + 24h`-dan hesablanır (yeni elan dərhal bump edilə bilməz — anchor
`createdAt`-dır). Uyğun deyilsə `429 LISTING_BUMP_NOT_ELIGIBLE`, cavabda `nextEligibleAt`.
Uğurlu olduqda `bumpedAt=indi`, frontend cache revalidasiya olunur.

**Sıralamaya təsiri** (`CatalogSort.java`, `com.cars.car`) — "Yeni" sıralaması (default, həm veb
kataloq axtarışı, həm veb/mobil diler storefront grid-i, həm mobil kataloq axtarışı) əvvəlcə
`bumpedAt DESC`, sonra `createdAt DESC` ilə sıralanır — sadəcə `createdAt` yox. Bu, `bumpedAt`
sütununun DB-yə yazılmasından (bu sessiyanın əvvəlində) sonra bir müddət unudulmuşdu: bump
düyməsi vurulanda `bumpedAt` düzgün yazılırdı, amma heç bir sorğu ona baxmadığı üçün elanın
görünən yeri dəyişmirdi. `CatalogSort.withBumpPriority()` bunu düzəldir və 4 nöqtədə paylaşılır
(`CarController#getCars`, `CarController#getDealerCars`, `MobileCatalogController`,
`MobileDealerController#getDealerListings`) ki, gələcəkdə yenidən ayrılmasınlar. Diqqət:
"Elanlarım" (idarəetmə siyahısı, `MobileListingController#myListings` və veb dashboard) qəsdən
xaric edilib — bu, sırf `createdAt` ilə qalır, çünki idarəetmə görünüşüdür, alıcıya göstərilən
reytinq deyil.

---

## 6. Görüntü sayğacı

`POST /api/cars/{id}/view` — **tam açıq, autentifikasiyasız, rate-limit YOXDUR** (contact-reveal-dən
fərqli olaraq). Yalnız `ACTIVE`/`SOLD` elanlar üçün artır (bulk `UPDATE`, entity-ni refresh
etmir). Ayrıca `getCarById` da (owner/admin olmayan görüntüləyici üçün) sayır; `getCarBySlug`
**saymır** (60 saniyəlik server cache-i olduğu üçün, əks halda az sayılardı).

---

## 7. Telefon reveal

`GET /api/cars/{id}/contact-phone` — açıq, IP-based rate-limit: `app.contact-reveal.ip-max`
(default **30**) / `app.contact-reveal.ip-window-minutes` (default **10**) — bütün elanlar üzrə
ümumi, elan-spesifik deyil. Fallback ardıcıllığı: elanın öz `contactPhone`-u → dealer telefonu →
sahibin telefonu. `PhoneMask` maskalama məntiqi frontend-in `obfuscatePhone()`-u ilə **eynidir**
(≤6 rəqəm → tam maska; əks halda ilk 4 + `•` + son 3).

---

## 8. Qiymət qiymətləndirməsi

`POST /api/cars/price-assessment` (web) və `POST /api/mobile/v1/listings/price-assessment` (mobil) —
**giriş tələb edir** (web: `SecurityConfig`-də ayrıca icazə yoxdur → `anyRequest().authenticated()`;
anonim satıcıda sorğu alınmır, xəbərdarlıq görünmür), tövsiyə xarakterlidir, elanı bloklamır. Median ×
0.35–3.0 aralığından kənara çıxanda `outlier=true` qaytarır (§4-dəki eyni `PriceOutlierService`; iki
endpoint eyni servisi çağırır).

**Formada xəbərdarlıq** ("Qiymət bənzər elanların {min}–{max} aralığından kənardadır…"):
- **Əvvəl (2026-10-24-ə qədər):** yalnız web-in **redaktə** formasında (`Step2Specs.tsx`); web-in elan
  **yaratma** formasında və mobil tətbiqdə yox idi. (Bu bölmə əvvəl "UI göstərilmir" deyirdi — səhv idi:
  `PUBLIC_AI_FEATURES_ENABLED=false` yalnız AI-təklif panelini gizlədir, qiymət xəbərdarlığını yox.)
- **İndi:** web yaratma + redaktə forması eyni `usePriceAssessment` hook-u və `PriceOutlierWarning`
  komponentini işlədir; mobil `ListingFormController` eyni girişlərlə (marka, model, il, qiymət, valyuta,
  yürüşdən vəziyyət, şəhər, vurulub/rənglənib/ehtiyat hissə üçün), eyni 450 ms gecikmə ilə soruşur və
  `ListingCommercialSection`-da eyni mətni (az/en/ru) eyni formatda ("60 000 AZN") göstərir. Köhnəlmiş
  cavab yeni girişin üstünə yazılmır; xəta xəbərdarlıq göstərmir.
- **Düzəliş (2026-10-25, MEDIA-X-001):** web yaratma formasına qoşulduqdan sonra hook **qonaq** üçün də
  sorğu göndərirdi → 401 → refresh 401 → `/login`-ə yönləndirmə, doldurulmuş forma itirdi (qonaq axını
  dev-də işləmirdi). **İndi:** sorğu yalnız `isSessionReady` olanda gedir; qonaq xəbərdarlıq görmür
  (endpoint giriş tələb edir; mobil yaratma onsuz da giriş tələb edir). Real brauzerdə yoxlanıb:
  `create-listing-edge-cases.spec.ts` qonaq testi yenidən keçir.
- **Testlər:** `usePriceAssessment.test.tsx` (web), `MobileListingControllerTest`,
  `listing_price_assessment_test.dart` (mobil — mutasiya ilə yoxlanıb).

**§1-dəki `priceBadge`/`estimatedFairPrice` ilə QARIŞDIRILMASIN** — bu tamam fərqli, canlı işləyən
bir advisory endpoint-dir; `priceBadge` isə (gecə hesablanmalı olan, amma heç bir scheduled job-u
olmayan) ayrı, ölü xüsusiyyətdir.

---

## 9. Sui-istifadə qoruması (`ListingAbuseGuard`)

**Yaratmadan əvvəl** (`assertCanCreate`): hesab söndürülübsə (403), saatda ≤5/gündə ≤10 yeni elan
(429), eyni anda ≤5 gözləyən elan (429) — **aktiv salon üçün 50 / 200 / 50** (2026-11-05, toplu
idxal; əvvəl dilerlər də 5/10/5 idi; `app.listing.create.salon.*`), **eyni satıcının** VIN təkrarı və ya
make+model+il+kilometraj təkrarı (409 `LISTING_DUPLICATE` — **yalnız eyni satıcı daxilində**,
fərqli satıcılar arası VIN yoxlaması YOXDUR).

**Admin rəddindən sonra** (`onModerationReject`, yalnız insan admin rəddi zamanı çağırılır):
sabit "strike" kod siyahısı (SAFETY_FLAGGED, NSFW, SCAM, STOLEN, FAKE_PHOTOS, WATERMARK və s.) —
forma səhvləri (min şəkil, brend uyğunsuzluğu, qiymət) strike sayılmır. `app.listing.abuse.max-strikes`
(default 3) 48 saat pəncərəsində dolarsa hesab söndürülür (`enabled=false`, `disabled=true`) və
bütün refresh token-lər ləğv edilir. Adminlər özləri strike-dan azaddır.

---

## 10. Axtarış/filtr (`CarSpecification`)

Bütün filtrlər **AND** ilə birləşir (OR yoxdur). **Status filtri verilməzsə default `ACTIVE`**
— ictimai axtarış (`GET /api/cars`) həmişə yalnız `ACTIVE` görür, başqa status heç vaxt sızmır.
Dəstəklənən filtrlər: make/model (LIKE), il/qiymət/kilometraj aralığı, yanacaq/sürətlər
qutusu/vəziyyət (dəqiq), ban növü (prefiks-LIKE), yer, kredit/barter/rəsmi/sürücülük bayraqları,
rəng/ötürücü (LIKE), mühərrik/güc aralığı, yer sayı/qapı (dəqiq), bazar, satıcı tipi
(dealer/private), əlavələr (çox-LIKE), hasHit/painted/forParts (üç-halli: true/false-və-ya-null).

---

## 11. Slug

`CarSlugIdPrefixMigrator` — **hər tətbiq açılışında** işləyir (bir dəfəlik miqrasiya deyil,
idempotent yoxlama), köhnə `make-model-il-id` formatını `id-make-model-il`-ə çevirir. Səhvlər
loglanır, açılışı dayandırmır. Oxşar, tənbəl (lazy) versiyası hər oxuma zamanı da işləyir
(`ensureCanonicalSlug`).

---

## 12. Frontend fayl xəritəsi

**Elan yaratma — bir axın, hər rol** (2026-11-25): axının özü `packages/listing-form/src/CreateListingForm.tsx`-dir.
Sayt: `apps/public/src/modules/dashboard/views/CreateListingView.tsx` (`POST /cars`, kontakt prefill, yönləndirmə;
`components/PublicListingFormEnv.tsx` saytın API/dil/sessiyasını verir). Admin: `apps/admin/src/modules/cars/views/AdminCreateListingView.tsx`
(`/cars/new`, salon seçimi, `POST /admin/cars` — dərhal `ACTIVE`; `components/AdminListingFormEnv.tsx`).
**Redaktə də bir formadır:** `packages/listing-form/src/EditListingForm.tsx` — sayt `views/EditListingView.tsx`
(`PUT /cars/{id}`), admin `apps/admin/src/modules/cars/views/AdminEditListingView.tsx` (`/cars/:id/edit`,
`PUT /admin/cars/{id}`); ikisi də elanı tam `GET /cars/{id}`-dən oxuyur, saxlama elanı yenidən yoxlamaya göndərir.
Əvvəl admin `CarFormModal`-da kataloqsuz, ayrıca forma ilə yaradır və redaktə edirdi — 2026-11-25-də silindi. Komponentlər

`packages/listing-form/src/create-listing/` altında (2026-11-25-dək `components/create-listing/`; paket: `packages/listing-form/docs/`) `Step2Specs.tsx`, `Step3Media.tsx`,
`Step4Review.tsx`, `ListingDetailsForm.tsx`, `ListingContactFields.tsx`,
`ListingPriceLocationSection.tsx`, `VehicleConditionFields.tsx`, `PublishOtpModal.tsx`,
`ListingResultModal.tsx`. Kataloq-kaskad pikerləri (bax `VEHICLE_CATALOG.md`): `MakePicker.tsx`,
`ModelPickerPanel.tsx`, `GenerationPicker.tsx`, `ModificationPicker.tsx`,
`useVehicleCascadeProfile.ts` və s.

**Elan görüntüləmə** (`apps/public/src/modules/cars/`): `views/CarDetailView.tsx`,
`views/CarsListView.tsx`, `views/CatalogHubView.tsx`, `components/ContactSellerSection.tsx`.

---

## 13. Test örtüyü

| Test | Nəyi sübut edir |
|---|---|
| `CarSpecificationTest` | Filtrlərin AND ilə düzgün birləşməsi, qeyri-ACTIVE-in sızmaması |
| `CarServiceIntegrationTest` | Tam yaşam dövrü: yarat→(təsdiq)→redaktə→satılıb/sil, sahiblik qaydaları |
| `CarServiceMediaTest` | Watermark idempotentliyi — dəyişməyən şəkillər təkrar damğalanmır |
| `ListingModerationPipelineTest` | Hər mərhələnin qərarının sətrə tətbiqi (mock AI, real qaydalar) |
| `MediaServiceValidationTest` | Presign tip/ölçü, path-traversal, sahiblik yoxlamaları |
| `MediaServiceCdnUrlTest` | CDN vs köhnə S3 URL-lərinin eyni açara uzlaşması |
| `AdminModerationServiceTest` | Admin əl ilə moderasiya (bax `ADMIN.md`) |

**Test olunmayan/bilinməyən:** `ListingAbuseGuard`-ın yaratmadan-əvvəl qapıları,
`ContactRevealRateLimiter`, `PhoneMask`, `PriceOutlierService`, `CarSlugIdPrefixMigrator` üçün
ayrıca test faylı tapılmadı — yalnız `CarServiceIntegrationTest`/`AdminModerationServiceTest`
daxilində dolayı əhatə var.

---

## 14. REST API

| Metod | Path | Auth | Təyinat |
|---|---|---|---|
| GET | `/api/cars` | açıq | Axtarış/siyahı (həmişə ACTIVE-only) |
| GET | `/api/cars/slug/{slug}` | açıq (+ opsional principal) | Slug ilə detal |
| GET | `/api/cars/{id}` | açıq (+ opsional principal) | ID ilə detal |
| GET | `/api/cars/{id}/contact-phone` | açıq, IP rate-limit | Telefonu aç |
| POST | `/api/cars/{id}/view` | açıq | Görüntü sayğacı (beacon) |
| POST | `/api/cars/price-assessment` | giriş tələb edir | Qiymət kənarlaşması yoxlaması (mobil: `/api/mobile/v1/listings/price-assessment`) |
| POST | `/api/cars` | `DEALER`/`BUYER`/`ADMIN` | Elan yarat |
| PUT | `/api/cars/{id}` | eyni, sahib | Redaktə (→ `PENDING_REVIEW`) |
| DELETE | `/api/cars/{id}` | eyni, sahib/admin | Hard delete |
| PATCH | `/api/cars/{id}/sold` | eyni, sahib | `ACTIVE`/`EXPIRED` → `SOLD` |
| POST | `/api/cars/{id}/bump` | eyni, sahib | Pulsuz gündəlik bump |
| GET | `/api/cars/dealer/{dealerId}` | açıq | Dealer-in ictimai vitrini |

Admin-tərəfli `approve`/`reject`/`archive`/bulk/CRUD endpoint-ləri üçün bax
[`ADMIN.md`](./ADMIN.md) §2.

---

## 15. Bilinən boşluqlar (açıq qeyd olunur, gizlədilmir)

1. `priceBadge`/`estimatedFairPrice`/`priceBadgeUpdatedAt` və
   `findCarsNeedingPriceBadgeUpdate()` sorğusu mövcuddur, amma **heç bir `@Scheduled` job onları
   çağırmır** — "gecə hesablanır" şərhi hazırda gerçək deyil.
2. ~~Görüntü sayğacı beacon-unda rate-limit yoxdur~~ — 2026-08-17-də düzəldildi:
   `ViewCountRateLimiter` (IP+elan cütü üzrə dedupe, `app.car-view.dedupe-window-minutes`
   default 15 dəq) `POST /cars/{id}/view`-ə qoşuldu. **Qeyd:** eyni `CarService.getCarById`
   metodu vasitəsilə `GET /api/cars/{id}` (paylaşılan, hazırda web-dən çağırılmır) və
   `GET /api/mobile/v1/catalog/listings/{id}` (mobil, real istifadədədir) də görüntünü
   sinxron, rate-limitsiz artırır — bu, beacon-dan **ayrı, hələ açıq qalan** bir yoldur (eyni
   servis metodu bir neçə çağırıcı arasında paylaşıldığı üçün ayrıca refaktor tələb edir).
3. Sui-istifadə eyni-satıcı-daxili yoxlanılır, fərqli satıcılar arası VIN təkrarı aşkarlanmır.
4. **[TASK, 2026-08-22] Şəkil tamlığı üzrə istiqamətləndirmə yoxdur.** turbo.az-da test
   yükləməsi zamanı upload-dan sonra belə bir xəbərdarlıq göründü: "Şəkillərinizdə bu
   hissələrin tam göründüyündən əmin olun: sükan, ön panel, faralar və arxa işıqlar." Bizdə
   hazırda bu cür yoxlama/istiqamətləndirmə yoxdur — istifadəçi istənilən şəkilləri yükləyə
   bilər, hansı hissələrin əskik olduğu barədə heç bir siqnal verilmir. **Gələcək iş:**
   turbo.az-ınkından daha peşəkar/dəqiq bir yanaşma araşdırılsın (məs. yüklənən şəkillərdə
   sükan/ön panel/fara/arxa işıq kimi standart kadrların olub-olmadığını aşkarlayan bir
   yoxlama), amma **hələlik yalnız qeyd olaraq qalır, implementasiya edilmir** — bax
   [[never-touch-listing-media-validation]] qaydası, mövcud media validasiyasına toxunmadan
   ayrıca araşdırılıb ayrıca branch-da aparılmalıdır.
5. **[TASK, 2026-08-22] Əsas şəkil (cover photo) konvensiyası araşdırılmayıb.** turbo.az-dakı
   elanların əksəriyyətində əsas şəkil kimi avtomobilin ön tərəfdən və ya sağ-ön küncdən
   çəkilmiş görüntüsü seçilib — salon içi və ya digər bucaqlar əsas şəkil kimi demək olar
   görünmür. Aydın deyil bunun turbo.az tərəfindən platform səviyyəsində tətbiq olunan bir
   qayda olub-olmadığı (məs. upload UI-də default sıralama/tövsiyə), yoxsa sadəcə
   istifadəçi davranışının təbii nəticəsi olduğu. **Gələcək iş:** bu araşdırılsın, nəticəyə
   görə bizim öz elan yaratma axınımızda əsas şəkil seçimi üçün oxşar bir
   istiqamətləndirmə/default tətbiq etməyin dəyərli olub-olmadığına qərar verilsin.
