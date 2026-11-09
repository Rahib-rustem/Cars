# Dilerlər üçün yeni imkanlar — Task bölgüsü

> Status: **plan.** Heç biri başlanmayıb.
> Tarix: 2026-11-05
> Məqsəd: mövcud dilerlərə daha çox dəyər vermək və yeni dilerləri platformaya cəlb etmək.
> Bu sənəddəki hər fakt (cədvəl, sinif, endpoint) 2026-11-05 tarixli `dev` koduna qarşı yoxlanıb.

## Çərçivə

- **Platforma pulsuz qalır.** VIP, "Önə çıxan elan", Pro paket, ödənişli limitlər bu plana **daxil deyil**.
- **Şifrə ilə giriş olmayacaq** (sahibin qərarı, 2026-11-05). Dilerlər və komanda üzvləri yalnız telefon + OTP ilə daxil olur.
- Hər task öz branch-ında (`dev`-dən), testləri ilə birlikdə təhvil verilir; `dev`-ə merge yalnız sahibin OK-sı ilə.
- Hər task öz sənəd yeniləməsini daşıyır (əvvəl→sonra izahı ilə). Hər task-da "Sənəd" bəndi hansı faylın dəyişəcəyini göstərir.
- Dilerə görünən hər yeni imkan mobil tətbiqdə də olmalıdır (ayrı task kimi göstərilib).
- Media qaydalarına (foto/video validasiyası, foto standartı) heç bir task toxunmur.
- Bildirişlər mövcud qaydaya uyğun hələlik yalnız Azərbaycanca; UI mətnləri az/en/ru.
- Xəta səbəbi heç vaxt gizlədilmir: istifadəçiyə aydın mesaj, logda real səbəb.
- Miqrasiya nömrələri bu sənəddə yazılmır (`dev` hazırda `V114`-dədir). Hər task başlayanda `ls backend/src/main/resources/db/migration | sort -V | tail -1` ilə növbəti nömrə götürülür.

## Kodda tapılan və plana təsir edən faktlar

| Fakt | Təsiri |
|---|---|
| Telefon açılması (`ContactPhoneRevealService.reveal`) bazada **saxlanmır**, yalnız sürət limiti (`ContactRevealRateLimiter`) üçün sayılır | Analitika üçün yeni sayğac lazımdır (Task 1.1) |
| `Car.viewCount` yalnız ümumi saydır, gün üzrə bölgü yoxdur | Gündəlik cədvəl lazımdır (Task 1.1) |
| `DealerStatsResponse` yalnız 4 cəm rəqəmdir | Genişlənir (Task 1.2) |
| `docs/LIMITS.md`-dəki diler limitləri (Tier 1: 5 aktiv elan, Tier 2: 50) **kodda tətbiq olunmur** — `DealerTier` yalnız enum-dur, heç bir yoxlama yoxdur | İdxal üçün fayl başına sətir limiti qoyulur (Task 2.1). `LIMITS.md`-nin köhnəldiyi Task 0.2-də düzəldilir. **İcrada əlavə (2026-11-05):** `ListingAbuseGuard` hər satıcıya (dilerə də) saatda 5 / gündə 10 / gözləmədə 5 yeni elan qoyur — sahibin qərarı ilə aktiv salona 50 / 200 / 50 verildi, qaralamanın yayımı bu kvotaya sayılır |
| `CarStatus`-da qaralama (`DRAFT`) yoxdur: `PENDING_REVIEW, ACTIVE, SOLD, REJECTED, ARCHIVED, EXPIRED` | İdxal üçün yeni `DRAFT` statusu (Task 2.2) |
| Elan redaktəsi kontenti dəyişəndə elan `PENDING_REVIEW`-a qayıdır və yenidən moderasiyaya gedir (`CarService` ~482) | Toplu qiymət dəyişikliyi eyni qaydaya tabedir (Task 2.4) |
| Bildiriş ayarları (kateqoriya üzrə söndürmə) **yoxdur** | Həftəlik hesabat üçün ilk bildiriş ayarı yaradılır (Task 1.4) |
| Backend-də Excel kitabxanası yoxdur; public web-də qrafik kitabxanası yoxdur; mobildə `file_picker` var | Task 2.1 (`fastexcel-reader`), Task 1.3 (SVG qrafik, kitabxanasız) |
| `Dealer.user_id` 1:1-dir; diler `dealerRepository.findByUserId` ilə 8 yerdə tapılır (`AccountService`, `AuthService`×2, `CarService`, `BusinessApplicationService`×2, `DealerSalonService`, `DealerService`) + `Car.isOwnedBy` | Komanda modeli (Faza 4) bu yerlərin hamısını bir yeni resolver-ə keçirir |
| `dealerSchema` (`AutoDealer`) artıq var; qiymət qiymətləndirməsi yalnız elan **yaradılarkən** göstərilir | Faza 5 bunları genişləndirir, yenidən yazmır |

## Ardıcıllıq

| Faza | Mövzu | Task | Niyə bu sırada |
|---|---|---|---|
| 0 | Təmizlik | 2 | Şifrə qalıqları və köhnəlmiş limit sənədi çaşqınlıq yaradır; kiçik və risksiz |
| 1 | Elan üzrə analitika | 5 | "Platforma mənə müştəri gətirir" sübutu — ən güclü cəlbedici |
| 2 | Toplu idxal və toplu əməliyyatlar | 5 | Böyük salonların gəlmə maneəsi |
| 3 | Sorğuların idarəsi | 4 | Gələn müştərini satışa çevirir |
| 4 | Komanda | 4 | Böyük salonlar; ən böyük arxitektura dəyişikliyi, ona görə sonda |
| 5 | Salon səhifəsi SEO və bazar qiyməti | 3 | Pulsuz trafik, düzgün qiymət |

Cəmi: **23 task.**

---

## Faza 0 — Təmizlik

### Task 0.1 — Dilerin şifrə qalıqlarını silmək

**Niyə:** web-də giriş yalnız OTP ilədir (`DealerLoginForm` 2026-07-25-dən gizlidir), amma şifrə səhifələri birbaşa URL ilə açılır və dilerin hesabında "şifrəni dəyiş" forması var — bu şifrə heç yerdə işləmir. Sahib qərarı: şifrə ilə giriş olmayacaq.

**Silinir (public web):**
- `apps/public/src/app/(auth)/forgot-password/`, `apps/public/src/app/(auth)/reset-password/`
- `apps/public/src/modules/auth/views/ForgotPasswordView.tsx`, `ResetPasswordView.tsx`
- `apps/public/src/modules/auth/components/DealerLoginForm.tsx`
- `authApi.ts`: `forgotPassword`, `validateResetToken`, `resetPassword`, şifrə ilə `login`
- `dashboardApi.ts`: `changePassword`
- `DealerAccountView.tsx`: "şifrəni dəyiş" bölməsi (+ `DealerAccountView.test.tsx`-dəki uyğun testlər)
- `middleware.ts` və `robots.ts`-dəki `/forgot-password`, `/reset-password` sətirləri
- az/en/ru tərcümələrdən yalnız bu ekranlara aid açarlar (başqa yerdə istifadə olunmadığı `grep` ilə yoxlanır)

**Silinir (backend):**
- `DashboardController` `POST /api/dashboard/change-password` + `DashboardService.changePassword` + DTO.

**Qalır (admin paneli istifadə edir):** `POST /api/auth/login`, `/api/auth/forgot-password`, `/api/auth/reset-password[/validate]` — `apps/admin` `LoginView`/`ResetPasswordView` bunlardan istifadə edir. Bu endpoint-lərin yalnız `ADMIN` roluna işləməsi ayrıca yoxlanır: DEALER/BUYER şifrə ilə giriş etməyə çalışanda **403** + aydın səbəb (`auth.password_login_admin_only`). Bu yoxlama yoxdursa əlavə olunur (köhnə diler hesablarında şifrə qalıbsa, arxa qapı qalmasın).

**Testlər:** silinən marşrutlar 404; `DealerAccountView` testləri yenilənir; backend: DEALER şifrə ilə `/api/auth/login` → 403, ADMIN → 200; admin reset axını işləyir (mövcud testlər yaşıl).

**Sənəd:** `docs/AUTH.md`, `docs/PLATFORM_PARITY.md` ("Qalıqlar (qərar gözləyir)" bəndi → "Silindi, 2026-xx-xx"), `docs/ACCOUNT.md`.

**Qəbul:** web-də şifrə ilə bağlı heç bir ekran/forma/API çağırışı qalmır; admin girişi və şifrə bərpası dəyişmədən işləyir.

### Task 0.2 — `LIMITS.md`-ni real vəziyyətə uyğunlaşdırmaq

**Niyə:** sənəd Tier 1/Tier 2 elan limitlərini (5/50 aktiv, 3/10 gündəlik, 30/90 gün) işləyən qayda kimi təsvir edir, amma kodda heç biri tətbiq olunmur; elanlar hamı üçün 30 gün sonra `EXPIRED` olur (`CarService.expireStaleListings`), irəli çəkmə 24 saatda bir (`BUMP_COOLDOWN`).

**İş:** yalnız sənəd — `docs/LIMITS.md` §2 və §9 real koda uyğun yenidən yazılır: nə tətbiq olunur (sinif/sabit adı ilə), nə yalnız planlaşdırılıb. "Future Paid Tiers" bölməsi "pulsuz platforma — planda yoxdur" kimi qeyd olunur. Limit tətbiq etmək **bu task-ın işi deyil** (ayrıca məhsul qərarıdır).

**Qəbul:** `LIMITS.md`-də kodda olmayan heç bir qayda "işləyir" kimi yazılmayıb.

---

## Faza 1 — Elan üzrə analitika

### Task 1.1 — Gündəlik statistika cədvəli və sayğaclar

**DB (miqrasiya):**
```sql
CREATE TABLE listing_daily_stats (
    car_id        BIGINT  NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
    day           DATE    NOT NULL,          -- Asia/Baku günü
    views         INTEGER NOT NULL DEFAULT 0,
    phone_reveals INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (car_id, day)
);
CREATE INDEX idx_listing_daily_stats_day ON listing_daily_stats (day);
```
Sevimlilər və sorğular üçün sayğac **yazılmır** — hesabat `favorites.created_at` və `inquiries.created_at`-dan sayır (eyni məlumat iki yerdə saxlanmır).

**Backend:**
- Yeni `com.cars.analytics.ListingStatsRecorder` — `incrementView(carId)`, `incrementPhoneReveal(carId)`; native upsert (`INSERT … ON CONFLICT (car_id, day) DO UPDATE SET views = listing_daily_stats.views + 1`).
- `ListingViewRecorder.record`: mövcud `carService.recordView` çağırışından sonra `incrementView`. Dedup qaydası (`ViewCountRateLimiter`) **dəyişmir** — gündəlik say ümumi sayla eyni qaydaya tabedir.
- `ContactPhoneRevealService.reveal`: uğurlu açılışdan sonra `incrementPhoneReveal`, **yalnız** baxan elanın sahibi (`car.isOwnedBy`) və ya admin deyilsə. Bu üçün `CarService.revealContactPhone`-un qaytardığı nəticəyə "privileged" bayrağı əlavə olunur (və ya kiçik record qaytarılır) — eyni yoxlama iki dəfə yazılmır.
- Sayğac xətası əsas axını **bloklamır**: `try/catch`, `log.warn` real səbəblə (`carId`, exception), istifadəçi baxışı/nömrəni yenə alır.
- Gün `Asia/Baku` saat qurşağı ilə hesablanır (sabit `ZoneId`, testdə saat inject olunur).
- Köhnə məlumat: tarixçə yoxdur; cədvəl buraxılış günündən dolmağa başlayır. `Car.viewCount` toxunulmur.

**Testlər (backend):**
- baxış → həmin günün `views` +1; eyni IP pəncərə daxilində təkrar → artmır;
- ictimai olmayan elan (PENDING/REJECTED) → artmır;
- telefon açma → `phone_reveals` +1; sahib öz elanında → artmır; admin → artmır;
- gün sərhədi (Bakı 23:59 / 00:00);
- `ListingStatsRecorder` exception atanda baxış və nömrə cavabı yenə uğurlu, log yazılır;
- paralel 50 artım → itki yoxdur (upsert atomikliyi).

**Sənəd:** `docs/DATABASE.md` (yeni cədvəl), `docs/LISTINGS.md` (baxış/telefon sayma qaydası — əvvəl: yalnız ümumi baxış; sonra: gün üzrə baxış + telefon).

**Qəbul:** web və mobil baxışları, telefon açılmaları gün üzrə yazılır; əsas axında heç bir gecikmə/xəta yaranmır.

### Task 1.2 — Analitika API

**Endpoint-lər (`DashboardController`, `hasRole('DEALER')`; Faza 4-dən sonra operator icazəsi `analytics.read`):**

1. `GET /api/dashboard/stats?period=7d|30d` — mövcud cavab genişlənir (köhnə 4 sahə **qalır**, mobil köhnə versiyalar sınmasın):
   ```json
   {
     "activeListings": 12, "pendingListings": 1, "totalViews": 5400, "inquiriesThisMonth": 9,
     "period": "7d",
     "current":  { "views": 820, "phoneReveals": 64, "favorites": 31, "inquiries": 7 },
     "previous": { "views": 700, "phoneReveals": 50, "favorites": 35, "inquiries": 4 }
   }
   ```
   Faiz dəyişməni klient hesablayır (`previous` 0 olanda "yeni" göstərilir, sonsuz % yox).
2. `GET /api/dashboard/listings/{id}/stats?from=YYYY-MM-DD&to=YYYY-MM-DD` — gün üzrə sıra (boş günlər 0 ilə doldurulur):
   ```json
   { "carId": 1, "from": "...", "to": "...",
     "days": [ { "day": "2026-11-01", "views": 40, "phoneReveals": 3, "favorites": 1, "inquiries": 0 } ],
     "totals": { "views": 0, "phoneReveals": 0, "favorites": 0, "inquiries": 0 } }
   ```
   Aralıq maks 90 gün; `from > to` və ya > 90 gün → 400 (`analytics.range_invalid`). Elan dilerə məxsus deyilsə → 404 (varlığını sızdırmamaq üçün, mövcud `CAR_NOT_FOUND` qaydası).
3. `GET /api/dashboard/listings` — hər `CarResponse`-a `stats30d: { views, phoneReveals, favorites, inquiries }` əlavə olunur. N+1 olmaması üçün səhifədəki id-lər üzrə 3 toplu sorğu (daily_stats, favorites, inquiries).

**Mobil API:** `/api/mobile/v1/dashboard/*` analoqları eyni sahələrlə; `packages/shared/src/catalog/listings-api-contract.json` və OpenAPI (`apps/mobile` generated client) yenilənir — `CatalogApiParityTest` yaşıl qalmalıdır.

**Testlər:** hər endpoint üçün: sahib 200; başqa diler 404; BUYER 403; boş dövr (hamısı 0); 90 gün sərhədi; `previous` dövrün düzgün sürüşməsi; sevimli silinəndə say azalır (canlı say); N+1 yoxdur (sorğu sayı testi).

**Sənəd:** `docs/DEALERS.md` §8 API, `docs/MOBILE_API_CONTRACT.md`, `docs/openapi`.

### Task 1.3 — Web panel: analitika görünüşü

**Fayllar:** `DashboardView.tsx`, `StatCard.tsx`, `MyListingsView.tsx`, yeni `ListingStatsView.tsx` + marşrut `apps/public/src/app/(main)/dashboard/listings/[id]/stats/page.tsx`, `dashboardApi.ts`, `packages/types`.

**UI:**
- **Panel ana səhifəsi:** 4 kart (Baxış, Telefon açılışı, Sevimlilər, Sorğular) — üstündə "7 gün / 30 gün" seçimi; hər kartda əvvəlki dövrlə fərq (▲ yaşıl / ▼ qırmızı / "yeni"). Mövcud 4 kart (aktiv, gözləyən, ümumi baxış, aylıq sorğu) ayrıca sətir kimi qalır.
- **Elanlarım:** hər elan sətrində 30 günlük `👁 baxış · ☎ telefon · ✉ sorğu` (ikon + rəqəm, `title` ilə izah) və "Statistika" keçidi.
- **Elan statistikası səhifəsi:** dövr seçimi (7/30/90 gün), gün üzrə xətt qrafiki (baxış və telefon, iki seriya), altında cədvəl. Qrafik kitabxanasız SVG ilə — yeni asılılıq yox; ox etiketləri və legend token rəngləri ilə (açıq/qaranlıq tema).
- Hallar: yüklənir (skeleton), boş ("Hələ statistika yoxdur — elan yayımlandıqdan sonra burada görünəcək"), xəta (real səbəb mətni + "Yenidən cəhd et").
- Masaüstündə kartlar bir sırada (4 sütun), tək sütun yığılması yoxdur; mobil web-də 2×2.

**Testlər:** komponent testləri (kartlar, faiz hesabı, "yeni" halı, boş/xəta halları, dövr dəyişimi); e2e (stand): elana baxış + telefon açma → panel rəqəmləri artır → statistika səhifəsində həmin gün görünür; vizual skrinşotlar.

**Sənəd:** `docs/DEALERS.md` §10 frontend xəritəsi.

### Task 1.4 — Həftəlik hesabat bildirişi + bildiriş ayarı

**Backend:**
- `NotificationCategory.WEEKLY_REPORT` (+ `NotificationType` uyğun dəyər).
- Yeni `notification_preferences (user_id, category, enabled, PRIMARY KEY(user_id, category))` — yoxdursa default `enabled = true`. Bu, platformadakı ilk bildiriş ayarıdır; ümumi qurulur ki, sonra başqa kateqoriyalar da əlavə olunsun.
- `GET/PUT /api/notifications/preferences` (hər rol üçün, öz ayarları).
- `NotificationService.weeklyDealerReport(userId, views, phoneReveals, inquiries)` — mətn: *"Keçən həftə elanlarınız 820 baxış, 64 telefon açılışı və 7 sorğu topladı."* Keçid: `/dashboard`.
- `DealerWeeklyReportJob` (`OrphanedMediaCleanupJob` formatında): `@Scheduled(cron = "${app.dealer.weekly-report.cron:0 0 9 * * MON}", zone = "Asia/Baku")`, `app.dealer.weekly-report.enabled` (default `false`, prod-da açılır).
- Göndərilmir: aktiv dilerin keçən həftə 0 baxış + 0 sorğusu olanda; ayarı söndürülübsə; diler deaktivdirsə (`DEALER_DISABLED`).
- Bir dilerdə xəta olsa, digərləri davam edir (hər diler ayrıca `try/catch`, səbəb loglanır); sonda xülasə logu (göndərildi / ötürüldü / xəta sayı).
- İkiqat göndərmə qoruması: `(user_id, category, week)` üçün artıq bildiriş varsa ötürülür (bir neçə backend instansı eyni anda işləsə belə — DB-də unique açar və ya advisory lock).

**Web/mobil:** hesab ayarlarında "Bildirişlər" bölməsi — "Həftəlik hesabat" açar/söndür (yalnız dilerə görünür).

**Testlər:** hesablama (Bazar ertəsi–Bazar, Bakı vaxtı); söndürülmüş ayar; boş həftə; deaktiv diler; bir dilerdə exception → digərləri göndərilir; ikiqat run → bir bildiriş; ayar endpoint-i yalnız öz ayarını dəyişir.

**Sənəd:** `docs/NOTIFICATIONS.md` (yeni kateqoriya + ayarlar), `docs/DEALERS.md` §9.

### Task 1.5 — Mobil paritet: analitika

**Fayllar:** `features/dashboard/` (domain `dealer_stats.dart` genişlənir, `dashboard_screen.dart`), `features/listings/presentation/managed_listings_screen.dart` + `widgets/managed_listing_card.dart`, yeni `features/dashboard/presentation/listing_stats_screen.dart`, `features/settings/` (bildiriş ayarı), `app_az/en/ru.arb`.

**UI:** web Task 1.3 ilə eyni bölmələr və eyni mətnlər: 7/30 gün kartları (2×2), idarə olunan elan kartında 30 günlük rəqəmlər, elan statistikası ekranı (qrafik `CustomPainter` ilə, yeni paket yox), həftəlik hesabat ayarı.

**Testlər:** widget testləri (kartlar, faiz, boş/xəta, qrafik render); simulyatorda real render yoxlaması (skrinşot), toxunma avtomatlaşdırması olmadığı açıq qeyd olunur.

**Sənəd:** `docs/PLATFORM_PARITY.md`.

---

## Faza 2 — Toplu idxal və toplu əməliyyatlar

### Task 2.1 — İdxal şablonu və önizləmə API

**Şablon:** `GET /api/dashboard/import/template?format=csv|xlsx` — başlıq sətri + 1 nümunə sətir + (xlsx-də) ikinci vərəqdə sütun izahları və icazəli dəyərlər.

| Sütun | Məcburi | Dəyər |
|---|---|---|
| `marka` | bəli | Kataloqdakı ad (məs. `Kia`) |
| `model` | bəli | Kataloqdakı ad (məs. `Sportage`) |
| `il` | bəli | 1950 – cari il + 1 |
| `qiymet` | bəli | müsbət ədəd |
| `valyuta` | bəli | `AZN` / `USD` / `EUR` |
| `yurus` | bəli | km, ≥ 0 |
| `yanacaq` | bəli | `Benzin` / `Dizel` / `Hibrid` / `Plug-in hibrid` / `Elektrik` / `Qaz` (az, en, ru adları qəbul olunur) |
| `suretler_qutusu` | bəli | `Mexaniki` / `Avtomat` / `Robot` / `Variator` |
| `oturucu` | xeyr | `Ön` / `Arxa` / `Tam` |
| `ban` | xeyr | Kataloqdakı ban adı |
| `muherrik_hecmi` | xeyr | sm³ (elektrikdə boş) |
| `reng` | xeyr | Formdakı rəng siyahısından |
| `seher` | xeyr | Formdakı şəhər siyahısından; boşdursa salonun şəhəri |
| `vin` | xeyr | 17 simvol |
| `tesvir` | xeyr | maks. formdakı uzunluq |
| `sifarisle` | xeyr | `bəli` / `xeyr` (default `xeyr`; `bəli` yalnız sifarişlə icazəsi olan markalar üçün — mövcud `order-eligible-makes` qaydası) |

**Önizləmə:** `POST /api/dashboard/import/preview` (multipart, `file`):
- Format: `.csv` (UTF-8, BOM-lu və BOM-suz; ayırıcı `,` və ya `;` avtomatik) və `.xlsx` (ilk vərəq). Excel oxumaq üçün `org.dhatim:fastexcel-reader` (yüngül, streaming) əlavə olunur; CSV üçün `commons-csv`.
- Limitlər: fayl ≤ 2 MB, ≤ **200** sətir (açıq sual 2). Aşanda 400 + səbəb (`import.too_many_rows`, `import.file_too_large`).
- Fayl yalnız yaddaşda emal olunur, diskdə/S3-də saxlanmır.
- **Heç nə yaradılmır.** Cavab hər sətir üçün:
  ```json
  { "rows": [
      { "row": 2, "ok": true,  "summary": "Kia Sportage 2021 · 32 500 USD", "warnings": [] },
      { "row": 3, "ok": false, "errors": [ { "column": "model", "message": "Model kataloqda tapılmadı: \"Sportage X\"" } ] }
    ],
    "okCount": 1, "errorCount": 1, "previewToken": "…" }
  ```
- Marka/model/ban: `VehicleCatalogService`-ə yeni `resolveByName(make, model)` metodu — böyük/kiçik hərf və boşluq fərqinə dözümlü, kataloqdakı rəsmi ada çevirir; tapılmayan sətir **xəta** (yaxın ad təxmin edib yazılmır, yalnız "Bunu nəzərdə tutursunuz: Sportage?" ipucu verilir).
- Validasiya qaydaları `CreateCarRequest`-in mövcud Bean Validation-u ilə **eyni** sinifdən çağırılır (iki ayrı qayda dəsti yaranmasın).
- `previewToken`: yoxlanmış sətirlərin server tərəfdə 30 dəqiqəlik keşi (Redis / yerli), istifadəçiyə bağlı — təsdiq zamanı fayl yenidən göndərilmir və yoxlanmış nəticə dəyişdirilə bilməz.
- Sürət limiti: istifadəçi başına saatda 20 önizləmə.

**Testlər:** hər sütun üçün düzgün/səhv/boş dəyər; az/en/ru yanacaq adları; BOM, `;` ayırıcı, Windows sətir sonu; 201 sətir; 2 MB+; xlsx-də boş sətirlər və formul xanaları; zərərli fayl (yanlış uzantı, ZIP bomb — xlsx açılışında ölçü limiti); başqa istifadəçinin `previewToken`-i → 404; vaxtı keçmiş token → 410.

**Sənəd:** yeni `docs/flows/dealer-import/FLOW.md` + `CASES.md` (agentlərin axın sənədi qaydası), `docs/DEALERS.md`.

### Task 2.2 — Təsdiq və qaralama elanlar

**DB/model:** `CarStatus.DRAFT` əlavə olunur. Qaralama:
- ictimai deyil (`isPubliclyVisible` = false, axtarışda/sitemap-də yox — mövcud yoxlamalar status siyahısı ilə işlədiyi üçün hər birində `DRAFT`-ın düşmədiyi testlə təsdiqlənir);
- moderasiyaya göndərilmir;
- 30 günlük avtomatik `EXPIRED` qaydasına düşmür (yalnız `ACTIVE` sayılır — yoxlanır);
- 60 gün toxunulmayan qaralama avtomatik silinir (mövcud `expireStaleListings` job-una əlavə; dilerə 7 gün əvvəl bildiriş).

**Endpoint-lər:**
- `POST /api/dashboard/import/commit { previewToken }` → yalnız `ok` sətirləri `DRAFT` kimi yaradır; cavab: yaradılan elan id-ləri. Bir sətir DB-də uğursuz olsa, digərləri yaranır, uğursuz olan səbəbi ilə qaytarılır (hamısı-ya-heç-biri yox — 200 sətirdə biri üçün hamısını itirmək pis UX-dir).
- Eyni token iki dəfə təsdiqlənə bilməz (idempotent: ikinci çağırış eyni nəticəni qaytarır, dublikat yaratmır).
- ~~`POST /api/cars/{id}/publish`~~ → **icrada dəyişdi (2026-11-05):** ayrıca endpoint yoxdur; qaralama adi redaktə formu ilə (`PUT /api/cars/{id}`, mobil `PUT /api/mobile/v1/listings/{id}`) saxlananda yayımlanır — beləliklə foto və media qaydaları formun öz validasiyasıdır, iki ayrı yol yaranmır. `DRAFT` → `PENDING_REVIEW` keçidində `ListingAbuseGuard.assertCanPublishDraft` kvotanı yoxlayır.

**Testlər:** qaralama heç bir ictimai endpoint-də (siyahı, slug, sitemap, diler səhifəsi, mobil kataloq) görünmür; foto olmadan publish → mövcud media xətası; publish → moderasiya çağırılır; token təkrarı → dublikat yoxdur; 60 gün silmə + 7 gün əvvəl bildiriş; başqa dilerin qaralaması → 404.

**Sənəd:** `docs/LISTINGS.md` (status diaqramına `DRAFT` — əvvəl/sonra), `docs/flows/dealer-import/*`.

### Task 2.3 — Web: idxal ekranı və qaralamalar

**Fayllar:** yeni `ImportListingsView.tsx` + marşrut `/dashboard/import`, `DashboardSidebar.tsx` ("Toplu yüklə"), `MyListingsView.tsx` ("Qaralamalar" tab-ı), `EditListingView.tsx` (qaralama rejimi: "Yayımla" düyməsi).

**Axın:**
1. "Şablonu yüklə" (CSV / Excel).
2. Fayl seçimi (sürüklə-burax + düymə); yüklənərkən göstərici.
3. Önizləmə cədvəli: uğurlu sətirlər yaşıl ✓, xətalı sətirlər qırmızı — sütun adı və səbəb sətrin altında; yuxarıda "N elan hazırdır, M sətirdə xəta var".
4. "N qaralama yarat" → nəticə: "N qaralama yaradıldı. İndi hər birinə foto əlavə edib yayımlayın." + qaralamalar siyahısına keçid.
5. Qaralamalar tab-ında hər qaralama: "Foto əlavə et və yayımla" → mövcud redaktə formu, media bölməsi açıq.

Xətalı sətirləri düzəltmək üçün "Xətaları CSV kimi yüklə" (yalnız xətalı sətirlər + səbəb sütunu) — diler faylı düzəldib yenidən yükləyir.

**Testlər:** komponent testləri (cədvəl, xəta göstərimi, boş fayl, server xətası mətni); e2e (stand): şablonu yüklə → 3 düzgün + 1 səhv sətirli fayl → önizləmə → 3 qaralama → birinə foto → yayımla → moderasiya növbəsində görünür; skrinşotlar.

**Sənəd:** `docs/flows/dealer-import/*`, `docs/DEALERS.md` §10.

### Task 2.4 — Toplu əməliyyatlar

**Endpoint:** `POST /api/dashboard/listings/bulk`
```json
{ "action": "MARK_SOLD | BUMP | CHANGE_PRICE | DELETE",
  "ids": [1,2,3],
  "price": { "mode": "PERCENT | AMOUNT", "value": -5 } }
```
- **İcrada dəyişdi (2026-11-05):** `ARCHIVE` / `REACTIVATE` / `DELETE_DRAFT` yerinə `MARK_SOLD`, `BUMP`, `CHANGE_PRICE`, `DELETE` — sahibin arxivləmə əməliyyatı kodda heç vaxt olmayıb (yalnız admin), müddəti bitmiş elanı "irəli çək" (`BUMP`) qaytarır, `DELETE` hər statusa (qaralama daxil) işləyir.
- Maks 100 id bir sorğuda.
- Hər elan üçün **mövcud tək əməliyyat metodu** çağırılır (`bumpListing`, satıldı, arxiv və s.) — yeni qayda yazılmır, eyni yoxlamalar (sahiblik, status keçidi, 24 saatlıq irəli çəkmə qaydası).
- `CHANGE_PRICE`: yeni qiymət yuvarlaqlaşdırılır (AZN/USD/EUR üçün tam ədəd), ≤ 0 olarsa həmin elan üçün xəta. Qiymət dəyişikliyi elanı mövcud redaktə qaydası ilə `PENDING_REVIEW`-a qaytarır — UI bunu təsdiqdən **əvvəl** açıq deyir.
  - **Açıq sual 4:** yalnız qiymət dəyişəndə yenidən moderasiya lazımdırmı? Hazırkı qayda: bəli. Dəyişmək ayrıca qərardır və bu task-da dəyişmir.
- Cavab: `{ "results": [ { "id": 1, "ok": true }, { "id": 2, "ok": false, "error": "Elan 24 saat ərzində artıq irəli çəkilib (növbəti: 14:30)" } ] }`.
- Hər element ayrıca tranzaksiyada (qismən uğur mümkündür).

**Web (`MyListingsView.tsx`, `ListingActionsMenu.tsx`):** sətirlərdə checkbox, "hamısını seç" (cari səhifə), seçiləndə aşağıda yapışqan panel: əməliyyatlar + "N seçildi". Qiymət dəyişməsi üçün modal: faiz/məbləğ, önizləmə (köhnə → yeni qiymət hər elan üçün), moderasiya xəbərdarlığı. Nəticə: uğurlu/uğursuz siyahısı səbəbləri ilə.

**Testlər:** hər əməliyyat × hər status; başqa dilerin id-si qarışıq → yalnız o element xəta; 101 id → 400; faiz ilə mənfi qiymət; bump cooldown; yenidən moderasiyanın işə düşməsi; e2e: 3 elan seç → qiymət −5% → nəticə.

**Sənəd:** `docs/LISTINGS.md`, `docs/DEALERS.md`.

### Task 2.5 — Mobil paritet: toplu əməliyyatlar və qaralamalar

- `managed_listings_screen.dart`: uzun basma ilə seçim rejimi, alt paneldə Task 2.4 əməliyyatları (eyni mətnlər, eyni nəticə ekranı).
- "Qaralamalar" tab-ı: qaralamaya foto əlavə edib yayımlamaq (mövcud forma, media qaydaları dəyişmədən).
- **Fayl idxalı mobildə yoxdur** (masaüstü işidir); mobil ekranda "Toplu yükləmə kompüterdən: avtoline.az/dashboard/import" qeydi.

**Testlər:** widget testləri (seçim rejimi, nəticə siyahısı, qaralama yayımı); simulyatorda render.

**Sənəd:** `docs/PLATFORM_PARITY.md` (idxalın yalnız web-də olması — qəsdən fərq kimi).

---

## Faza 3 — Sorğuların idarəsi

### Task 3.1 — Sorğu statusu və dilerin qeydləri

**DB:**
```sql
ALTER TABLE inquiries
    ADD COLUMN dealer_status VARCHAR(20) NOT NULL DEFAULT 'NEW',
    ADD COLUMN dealer_note   VARCHAR(2000),
    ADD COLUMN dealer_status_changed_at TIMESTAMP;
-- mövcud sətirlər: dilerin cavabı varsa CONTACTED, yoxdursa NEW
```
Statuslar: `NEW` (Yeni), `CONTACTED` (Əlaqə saxlanıldı), `NEGOTIATING` (Danışıqda), `SOLD` (Satıldı), `CLOSED` (Bağlandı). Keçidlər sərbəstdir (diler istənilən statusa keçirə bilər).

**Backend:**
- `PATCH /api/dashboard/inquiries/{id}` `{ dealerStatus?, dealerNote? }` — yalnız elanın sahibi (Faza 4-dən sonra: `inquiries.manage` icazəli operator).
- Diler sorğuya ilk dəfə cavab yazanda status `NEW` → `CONTACTED` avtomatik (yalnız `NEW`-dən).
- `GET /api/dashboard/inquiries?status=` filtri.
- **Alıcıya heç vaxt görünmür:** alıcı tərəfli `InquiryResponse`-da bu sahələr yoxdur — ayrıca `DashboardInquiryResponse`-da olur. Test bunu açıq yoxlayır (JSON-da açar yoxdur).

**Testlər:** sahib/başqası/alıcı; avtomatik `CONTACTED`; alıcı cavabında sahələrin olmaması (web və mobil endpoint-lər); qeyd uzunluğu; filtr.

**Sənəd:** `docs/INQUIRY.md` (əvvəl: yalnız oxunub/oxunmayıb; sonra: diler statusu + qeyd).

### Task 3.2 — Tez cavab şablonları

**DB:** `dealer_reply_templates (id, dealer_id, title VARCHAR(60), body VARCHAR(1000), sort_order, created_at, updated_at)`; diler başına maks 20.

**Backend:** `GET/POST/PUT/DELETE /api/dashboard/reply-templates[/{id}]`; 21-ci → 409 (`reply_template.limit_reached`). Yeni diler üçün 3 hazır şablon yaradılmır — boş başlayır, UI nümunə təklif edir.

**Testlər:** CRUD, limit, başqa dilerin şablonu → 404, boş başlıq/mətn.

**Sənəd:** `docs/INQUIRY.md`.

### Task 3.3 — Web: sorğu paneli

**Fayllar:** `InquiriesView.tsx`, mesaj yazma komponenti, yeni `ReplyTemplatesView.tsx` (`/dashboard/inquiries/templates`).

- Siyahıda status rəngli etiket + filtr tab-ları (Hamısı / Yeni / Əlaqə saxlanıldı / Danışıqda / Satıldı / Bağlandı) sayları ilə.
- Söhbət ekranının yan panelində: status seçimi, qeyd sahəsi (avtomatik saxlanır, "Saxlanıldı" göstəricisi), "Yalnız siz görürsünüz" izahı.
- Mesaj sahəsinin yanında "Şablon" düyməsi → siyahı → seçiləndə mətn sahəyə daxil olur (göndərilmir, diler redaktə edə bilər).
- Status `SOLD` seçiləndə: "Elanı da 'Satıldı' kimi qeyd edək?" təklifi (avtomatik etmir).
- Şablonlar səhifəsi: siyahı, əlavə et, redaktə, sil, sıralama; boşdursa 3 nümunə ("Maşın hələ satışdadır…", "Ünvanımız…", "Kredit şərtləri…") bir kliklə əlavə olunur.

**Testlər:** komponent testləri; e2e: alıcı sorğu göndərir → diler cavab yazır (status avtomatik dəyişir) → qeyd əlavə edir → şablonla cavab → `SOLD` → elan satıldı; alıcı sessiyasında status/qeydin görünmədiyi yoxlanır.

**Sənəd:** `docs/INQUIRY.md`, `docs/DEALERS.md` §10.

### Task 3.4 — Mobil paritet: sorğu paneli

`inquiries_screen.dart` (status filtri, etiketlər), `inquiry_detail_screen.dart` (status/qeyd vərəqi, şablon seçici), yeni şablonlar ekranı. Eyni mətnlər, eyni qaydalar.

**Testlər:** widget testləri; simulyatorda render. **Sənəd:** `docs/PLATFORM_PARITY.md`.

---

## Faza 4 — Komanda (sahib, menecer, satıcı)

**Əvvəl oxunur:** `docs/research/multi-business-account-architecture-2026-09-28.md` (branch `research/account-architecture`) — ehtiyat hissələri planındakı `business_profile_operators` eyni məntiqdədir. Bu fazada **Dealer üçün ayrıca** `dealer_operators` qurulur (Dealer cədvəli canlıdır və ortaq `business_profiles`-ə köçürülmür — həmin sənədin qərarı); rol adları, icazə matrisi və dəvət qaydaları ikisində **eyni** saxlanılır ki, sonra ortaq kod çıxarmaq asan olsun.

### Task 4.1 — Operator modeli və icazə yoxlaması

> **İcrada dəyişdi (2026-11-05):** sahib `dealer_operators`-a köçürülmədi — `dealers.user_id` olaraq qalır,
> cədvəldə yalnız MANAGER/STAFF var (sahibin iki mənbəyi olmasın). 8 `findByUserId` çağırışı tək-tək
> dəyişdirilmədi: `DealerRepository.findByUserId`-in özü üzvlüyü də daxil edir, icazə isə ayrıca
> `DealerAccessService.require(userId, permission)` ilə yoxlanır. Dəvətin vaxtı ayrıca gündəlik job ilə
> deyil, oxunanda (`expires_at`) yoxlanır.

**DB:**
```sql
CREATE TABLE dealer_operators (
    id          BIGSERIAL PRIMARY KEY,
    dealer_id   BIGINT NOT NULL REFERENCES dealers(id) ON DELETE CASCADE,
    user_id     BIGINT NOT NULL REFERENCES users(id),
    role        VARCHAR(20) NOT NULL,   -- OWNER | MANAGER | STAFF
    status      VARCHAR(20) NOT NULL,   -- ACTIVE | REVOKED
    invited_by  BIGINT REFERENCES users(id),
    created_at  TIMESTAMP NOT NULL DEFAULT now(),
    revoked_at  TIMESTAMP
);
CREATE UNIQUE INDEX uq_dealer_operator_active ON dealer_operators (dealer_id, user_id) WHERE status = 'ACTIVE';
CREATE UNIQUE INDEX uq_user_one_dealer      ON dealer_operators (user_id)           WHERE status = 'ACTIVE';
-- miqrasiya: hər mövcud dealers(user_id) → OWNER, ACTIVE
```
- Bir istifadəçi eyni anda yalnız **bir** salonun üzvü ola bilər (sessiya/panel qarışmasın).
- `Dealer.user_id` **dəyişmir** (sahibi göstərir, köhnə kod/sənədlər sınmır).
- Komanda üzvünün `users.role` = `DEALER` olur (qoşulanda), çıxanda `BUYER`-ə qayıdır (öz elanları yoxdursa — varsa, alıcı elanları kimi qalır).

**Backend:**
- Yeni `DealerAccessService.requireDealer(userId, Permission)` → `Dealer` və ya 403. 8 `dealerRepository.findByUserId` çağırışı + `Car.isOwnedBy`-dan istifadə edən diler yolları bu servisə keçir (siyahı: yuxarıdakı "Kodda tapılan faktlar" cədvəli).
- İcazə matrisi:

| İcazə | OWNER | MANAGER | STAFF |
|---|:-:|:-:|:-:|
| Elan yarat / redaktə / irəli çək | ✓ | ✓ | ✓ |
| Elan sil / arxivlə / toplu əməliyyat / idxal | ✓ | ✓ | – |
| Sorğulara cavab, status, qeyd | ✓ | ✓ | ✓ |
| Şablonları idarə | ✓ | ✓ | – |
| Analitika | ✓ | ✓ | ✓ |
| Salon profilini redaktə | ✓ | ✓ | – |
| Komanda: STAFF dəvət/sil | ✓ | ✓ | – |
| Komanda: MANAGER dəvət/sil, rol dəyiş | ✓ | – | – |
| Salonu deaktiv etmək | ✓ | – | – |

- Elan və sorğu cavablarında kim etdi: `cars.created_by_user_id`, `inquiry_messages.sent_by_user_id` (yeni nullable sütunlar; köhnə sətirlər üçün null = sahib).
- JWT dəyişmir — icazə hər sorğuda DB-dən yoxlanır (rol dəyişəndə/silinəndə dərhal təsir edir; keş varsa 1 dəq).

**Testlər:** icazə matrisinin hər xanası üçün avtomatik test (rol × əməliyyat); silinmiş üzv növbəti sorğuda 403; köhnə dilerlərin miqrasiyadan sonra eyni işləməsi (mövcud bütün diler testləri yaşıl); ikinci salona qoşulma → 409.

**Sənəd:** `docs/DEALERS.md` (data modeli, icazə matrisi — əvvəl: 1 istifadəçi; sonra: komanda), `docs/AUTH.md`.

### Task 4.2 — Dəvət axını

**DB:** `dealer_invitations (id, dealer_id, phone, role, invited_by, status PENDING|ACCEPTED|REVOKED|EXPIRED, expires_at, created_at)`; `(dealer_id, phone) WHERE status='PENDING'` unique.

**Axın:**
1. OWNER/MANAGER telefon nömrəsi + rol daxil edir → `POST /api/dashboard/team/invitations`.
2. Dəvət olunana SMS: *"«Salon adı» sizi Avtoline-da komandaya dəvət edir. Qəbul etmək üçün: avtoline.az/devet"* (SMS mövcud OTP göndərmə xidməti ilə).
3. Dəvət olunan saytda/tətbiqdə həmin nömrə ilə **OTP ilə daxil olur** (yeni istifadəçidirsə, adi OTP qeydiyyatı) → "Dəvətlər" ekranında qəbul / imtina.
4. Qəbul → `dealer_operators` sətri, rol `DEALER`.

**Qaydalar:**
- Müddət 7 gün; vaxtı keçən `EXPIRED` (gündəlik job).
- Eyni nömrəyə təkrar dəvət köhnəni `REVOKED` edib yenisini yaradır.
- Artıq başqa salonun üzvüdürsə → dəvət yaradılır, amma qəbulda 409 + "Əvvəlcə «X» komandasından çıxmalısınız".
- Komanda limiti: OWNER + **10** (açıq sual 3); limitdə dəvət → 409.
- OWNER özünü silə bilməz; sonuncu OWNER silinə bilməz; sahiblik ötürülməsi bu planda **yoxdur** (lazım olarsa admin edir).
- Sürət limiti: salon başına gündə 20 dəvət SMS-i (SMS xərci və spam qoruması).

**Testlər:** bütün yuxarıdakı kənar hallar; SMS göndərmə xətasında dəvətin "göndərilmədi, yenidən cəhd et" statusu (səbəb loglanır); yanlış nömrə ilə qəbul cəhdi → 404.

**Sənəd:** `docs/DEALERS.md`, yeni `docs/flows/dealer-team/FLOW.md` + `CASES.md`.

### Task 4.3 — Web: komanda ekranı

`/dashboard/team`: üzvlər siyahısı (ad, telefon, rol, qoşulma tarixi), rol dəyişmə (yalnız OWNER), silmə (təsdiq modalı ilə), gözləyən dəvətlər (ləğv et, yenidən göndər), "Dəvət et" modalı. Dəvət olunan üçün `/devet` səhifəsi (qəbul/imtina). Elan siyahısında və sorğu söhbətində "Yaradan: Ad" / "Cavab verən: Ad" (yalnız komandası olan salonlarda). İcazəsi olmayan düymələr gizlənir (server yenə yoxlayır).

**Testlər:** komponent testləri hər rol üçün görünən düymələr; e2e: OWNER MANAGER dəvət edir → ikinci brauzer kontekstində OTP ilə qəbul → MANAGER STAFF dəvət edir → STAFF elan yaradır, silə bilmir → OWNER STAFF-ı silir → STAFF-ın sonrakı sorğusu 403.

**Sənəd:** `docs/DEALERS.md` §10.

### Task 4.4 — Mobil paritet: komanda

Komanda ekranı, dəvətin qəbulu (push bildiriş + "Dəvətlər" ekranı), rola görə düymələrin gizlənməsi, "Yaradan / Cavab verən". **Testlər:** widget testləri; simulyatorda render. **Sənəd:** `docs/PLATFORM_PARITY.md`.

---

## Faza 5 — Salon səhifəsi SEO və bazar qiyməti

### Task 5.1 — Salon səhifəsinin SEO-su

**Hazırkı:** `/avtosalonlar/[slug]` + `dealerSchema` (`AutoDealer`) var.

- **Marka səhifələri:** `/avtosalonlar/[slug]/[marka]` (məs. `/avtosalonlar/baku-motors/kia`) — salonun həmin markadakı elanları; öz `title`/`description` ("Baku Motors — Kia elanları"), kanonik URL, breadcrumb. Yalnız aktiv elan sayı ≥ 1 olan marka səhifələri mövcuddur (0 → 404) və sitemap-ə düşür. Salon səhifəsində marka çipləri bu səhifələrə link olur (daxili keçidlər).
- **Schema:** `dealerSchema`-ya mövcud sahələrdən `openingHours` (`workingHours`-dan), `address` (bütün `addresses`), `telephone`, `image` (loqo/örtük), `makesOffer` əvəzinə `hasOfferCatalog` (marka siyahısı); xidmətlər (`offersFinancing/TradeIn/Warranty/TestDrive`) `amenityFeature` kimi. Google Rich Results Test ilə yoxlanır.
- **Sürət:** salon səhifəsi və marka səhifələri üçün Lighthouse (mobil): LCP < 2.5 s, CLS < 0.1; örtük şəkli `priority`, aşağıdakı kartlar lazy. Ölçmələr əvvəl/sonra sənədə yazılır.

- **İcrada dəyişdi (2026-11-05):** `openingHours` əlavə edilmədi — `workingHours` sərbəst mətndir, schema.org formatı deyil, səhv dəyər yazılmır. `addresses` salonda var, amma ictimai cavabda yoxdur — schema hələlik tək `address` ilə (filiallar ayrıca iş). `hasOfferCatalog` əvəzinə `brand[]` (stokdakı markalar). Əlavə tapıntı: `robots.txt` salon yollarını şərtsiz bağlayırdı və backend sitemap-də salon siyahısı boş idi — hər ikisi düzəldildi. Lighthouse ölçüldü (2026-11-06, lokal production build, mobil): salon 87 / LCP 1,4 s, salon×marka 99 / LCP 1,4 s, CLS 0 — hədəf ödənir. Axın: [`flows/dealer-seo`](../flows/dealer-seo/FLOW.md).

**Testlər:** `structured-data` unit testləri (yeni sahələr, boş sahələrin buraxılması); marka səhifəsi 0 elanla 404; sitemap-də yalnız ≥1 elanlı marka; kanonik URL-lər.

**Sənəd:** `docs/SEO.md`, `docs/SEO_TODO.md`.

### Task 5.2 — Mövcud elanlarda bazar qiyməti göstəricisi

**Backend:** `GET /api/dashboard/listings` cavabına hər aktiv elan üçün `priceAssessment` — mövcud `PriceOutlierService.assess(Car)` (yeni alqoritm yox): `{ available, position: "BELOW | MARKET | ABOVE", median, comparableCount }`. `position` hədləri mövcud `lowerBound/upperBound`-dan. `available=false` (müqayisə elanı az) → UI heç nə göstərmir, təxmin uydurulmur. Səhifə başına hesablama keşlənir (elan qiyməti dəyişməyibsə 6 saat).

- **İcrada dəyişdi (2026-11-05):** `position` `lowerBound/upperBound`-dan **götürülmədi** — onlar fırıldaq hədləridir (median×0.35 / ×3), demək olar ki, hər elan "bazar qiymətində" çıxardı. Əvəzinə eyni median ±10%. Sahə adı `priceAssessment` deyil, `marketPrice` (yaratma formasının `/price-assessment` cavabı ilə qarışmasın). Keş yaddaşdadır (instans daxilində). Axın: [`flows/dealer-market-price`](../flows/dealer-market-price/FLOW.md).

**Web/mobil:** "Elanlarım"-da kiçik etiket: "Bazardan ucuz" / "Bazar qiymətində" / "Bazardan baha"; üzərinə gələndə/toxunanda: "Oxşar 34 elanın median qiyməti: 31 000 USD". **Yalnız dilerə** — ictimai elan səhifəsinə və alıcı API-sinə düşmür (testlə yoxlanır).

**Testlər:** üç mövqe + `available=false`; ictimai cavablarda sahənin olmaması; keşin qiymət dəyişəndə sıfırlanması; web komponent testi; mobil widget testi.

**Sənəd:** `docs/DEALERS.md`, `docs/AI.md` (qiymət qiymətləndirməsinin yeni istifadə yeri).

### Task 5.3 — Mobil paritet: bazar qiyməti

Task 5.2-nin mobil hissəsi ayrıca task kimi izlənir (`managed_listing_card.dart`). **Sənəd:** `docs/PLATFORM_PARITY.md`.

---

## Bu plana daxil olmayanlar

- VIP, "Önə çıxan elan", ödənişli paketlər, elan limitlərinin tətbiqi — platforma pulsuzdur.
- Şifrə ilə giriş — olmayacaq.
- Başqa saytlardan avtomatik elan köçürmə (scraping) — hüquqi/etik risk; idxal yalnız dilerin öz faylı ilə.
- Analitikanın CSV ixracı, sahiblik ötürülməsi, bir istifadəçinin bir neçə salonda üzvlüyü — sonra, ehtiyac yaranarsa.

## Açıq suallar (sahibin qərarı)

1. Həftəlik hesabat həm də e-poçtla getsinmi (dilerin e-poçtu varsa)? Defolt: yalnız in-app + push.
2. Toplu idxalda bir faylda maksimum sətir: defolt **200**.
3. Komanda limiti: defolt **OWNER + 10**.
4. Yalnız qiymət dəyişəndə elan yenidən moderasiyaya getsinmi? Hazırkı qayda: bəli; bu plan dəyişmir.

Hər sual üçün defolt seçilib — cavab gözlənilmədən icra başlaya bilər, sahib istənilən vaxt dəyişə bilər.
