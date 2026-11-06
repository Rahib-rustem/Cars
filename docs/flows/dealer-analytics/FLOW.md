# Diler analitikası — axın (FLOW)

> Test halları: [`CASES.md`](CASES.md). Plan: [`docs/planning/dealer-growth-tasks.md`](../../planning/dealer-growth-tasks.md) Faza 1.
> Sahib: `dealer-agent`. Yazılıb: 2026-11-05, budaq `feat/dealer-growth`.

**Əvvəl → indi (2026-11-05):** əvvəl dilerin paneli yalnız 4 cəm rəqəm göstərirdi (aktiv, gözləyən,
bütün dövr ərzində baxış, bu ay sorğu); telefon açılması heç yerdə saxlanmırdı, baxış yalnız ümumi
sayğac idi (`cars.view_count`). İndi hər elan üçün **gün üzrə** baxış və telefon açılışı saxlanır,
panel son 7/30 günü əvvəlki eyni uzunluqlu dövrlə müqayisə edir, hər elanın öz statistika səhifəsi
var, dilerə bazar ertəsi həftəlik hesabat gedir (söndürülə bilir).


> **Düzəliş (2026-11-06):** mobil elan statistikası ekranında (1) ümumi göstəricilər sabit nisbətli şəbəkədə idi — dar ekranda "Telefon açılışı" iki sətrə keçəndə kart daşırdı; indi kartlar məzmuna görə hündürlük alır, iki-iki; (2) gün cədvəli `ListTile` + sağ hissə idi — başlığın üç etiketi bütün eni tuturdu; indi əsl cədvəl (gün | baxış | telefon | sorğu).

> **Düzəliş (2026-11-06, ekranda yoxlanaraq — web 390 px):** əvvəl elan statistikası cədvəli telefonda sığmırdı ("Sevimlilərə əlavə", "Sorğu" sütunları kəsilirdi), qrafikin son tarixi sağda kəsilirdi, paneldə "↑ 42% əvvəlki dövrə görə" faiz və mətn iki sütuna bölünürdü, "Baxış sayı" kartı ayırıcısız (16414) idi. İndi telefonda qısa başlıqlar (Baxış / Telefon / Sevimli / Sorğu) və ilsiz tarix, kənar tarixlər içəri hizalı, fərq mətni bir cümlə kimi axır, kart rəqəmi `formatGroupedDigits` ilə.

## 1. Məqsəd və sərhədlər

- Bu axın: sayğaclar (baxış, telefon açılışı), dilerin analitika endpoint-ləri, panel kartları,
  elan statistika səhifəsi, həftəlik hesabat və onun bildiriş ayarı.
- Başqasınındır: baxışın özünün dedup qaydası (`ViewCountRateLimiter`, `listing-agent`), telefon
  açmanın sürət limiti (`ContactRevealRateLimiter`), bildiriş çatdırılması (WebSocket/push).

## 2. Giriş nöqtələri

| Növ | Yol | Auth | Qeyd |
|---|---|---|---|
| BE | `GET /api/dashboard/stats?period=7d\|30d` | DEALER (cookie) | köhnə 4 sahə + `period`, `current`, `previous`; defolt `7d`; başqa dəyər → 400 |
| BE | `GET /api/dashboard/listings/{id}/stats?days=N` və ya `?from&to` | DEALER | `days` 1–90 (son N Bakı günü) `from/to`-dan üstündür; heç biri → son 30 gün; aralıq > 90 gün və ya `from > to` → 400; başqasının elanı → 404 |
| BE | `GET /api/dashboard/listings` | DEALER | hər elanda `stats30d` |
| BE | `GET /api/mobile/v1/dashboard/stats`, `/listings/{id}/stats` | Bearer | eyni servis |
| BE | `GET /api/mobile/v1/listings` | Bearer | diler üçün `stats30d` ilə (`DashboardService.getMyListings`) |
| BE | `GET/PUT /api/notifications/preferences[/{category}]` | istənilən rol | yalnız `CONFIGURABLE` kateqoriyalar; mobil: `/api/mobile/v1/notifications/preferences` |
| WEB | `/dashboard` → `ActivityStats` | | 7/30 gün kartları |
| WEB | `/dashboard/listings` → `MyListingsView` | | elan sətrində 30 günlük rəqəmlər + "Statistika" |
| WEB | `/dashboard/listings/[id]/stats` → `ListingStatsView` | | 7/30/90 gün, SVG qrafik (`DailyStatsChart`), cədvəl |
| MOB | `DashboardScreen` `_ActivitySection` | | eyni kartlar, `SegmentedButton` |
| MOB | `ManagedListingCard` `_Stats30d` | | eyni sətir |
| MOB | `ListingStatsRoute` `/listings/:id/stats` → `ListingStatsScreen` | | `CustomPainter` qrafik |
| MOB | Ayarlar → "Həftəlik hesabat" (`_WeeklyReportCard`) | DEALER | |

## 3. Axınlar

**Baxış.** Web beacon `POST /api/cars/{id}/view` və mobil detal → `ListingViewRecorder.record` →
(dedup keçərsə) `CarService.recordView` → `cars.view_count + 1` **və** `ListingStatsRecorder.view`.
Detal `GET /api/cars/{id}` (`CarService.getCarById`) imtiyazsız baxanda da eyni ikisini artırır.
Ümumi və gündəlik say eyni qaydaya tabedir.

**Telefon açılışı.** `GET /api/cars/{id}/contact-phone` → `ContactPhoneRevealService` (IP limiti) →
`CarService.revealContactPhone`: nömrə varsa və baxan sahib/admin deyilsə `ListingStatsRecorder.phoneReveal`.

**Sayğacın etibarlılığı.** `ListingStatsRecorder` upsert-i öz tranzaksiyasında
(`PROPAGATION_REQUIRES_NEW`) işləyir — Postgres-də uğursuz ifadə çağıranın tranzaksiyasını
pozmasın deyə; istisna loglanır (`car`, gün, səbəb) və udulur — alıcı səhifəni/nömrəni yenə alır.

**Sevimlilər və sorğular** ayrıca sayılmır: hesabat `favorites.created_at` və `inquiries.created_at`-dan
canlı sayır (sevimlidən çıxarılan artıq sayılmır).

**Həftəlik hesabat.** `DealerWeeklyReportJob.run` — cron `app.dealer.weekly-report.cron`
(defolt `0 0 9 * * MON`, `zone = Asia/Baku`), keçən həftə (B.e.–Bazar). Hər aktiv diler üçün:
ayar söndürülübsə → ötür; baxış + telefon + sorğu = 0 → ötür; `dealer_weekly_reports`-a
`(dealer_id, week_start)` `ON CONFLICT DO NOTHING` — sətir yaranmadısa (başqa instans artıq
göndərib) → ötür; `NotificationService.weeklyDealerReport` (in-app + push, link `/dashboard`).
Göndərmə uğursuz olsa sətir silinir (növbəti run təkrarlayır) və digər dilerlər davam edir.
Mobil push `WEEKLY_REPORT` → `DashboardNotificationDestination` → panel.

## 4. Məlumat modeli

- `listing_daily_stats (car_id FK cars ON DELETE CASCADE, day DATE, views INT, phone_reveals INT, PK(car_id, day))`, indeks `day` — `V115`.
- `notification_preferences (user_id, category, enabled, updated_at, PK(user_id, category))` — sətir yoxdursa "açıq" — `V116`.
- `dealer_weekly_reports (dealer_id, week_start, sent_at, PK(dealer_id, week_start))` — `V116`.
- **Gün** = Asia/Baku təqvim günü (`AnalyticsDays.BAKU`). `favorites/inquiries.created_at` JVM-in yerli
  vaxtıdır — sorğuya gedən sərhədlər həmin zonaya çevrilir (`AnalyticsDays.startOf`), gün üzrə bölgüdə
  geri Bakı gününə (`bakuDayOf`).
- Tarixçə yoxdur: cədvəl buraxılış günündən dolur. `cars.view_count` toxunulmur.

## 5. Qaydalar və konfiqurasiya

| Xassə | Env | Defolt | Təsir |
|---|---|---|---|
| `app.dealer.weekly-report.enabled` | `DEALER_WEEKLY_REPORT_ENABLED` | `false` (prod: `true`) | job işləyirmi |
| `app.dealer.weekly-report.cron` | `DEALER_WEEKLY_REPORT_CRON` | `0 0 9 * * MON` | Bakı vaxtı |
| `DashboardService.MAX_RANGE_DAYS` | — | 90 | gündəlik statistika aralığı |
| `NotificationPreferenceService.CONFIGURABLE` | — | `WEEKLY_REPORT` → DEALER | söndürülə bilən kateqoriyalar |

## 6. Xətalar

| `ErrorCode` | HTTP | Nə vaxt | Web | Mobil |
|---|---|---|---|---|
| `ANALYTICS_RANGE_INVALID` (`analytics.range_invalid`) | 400 | naməlum `period`, `days` ∉ 1–90, `from > to`, > 90 gün | xəta mesajı + kartlar qalır / "Yenidən cəhd et" | "Statistika yüklənmədi: analytics.range_invalid" |
| `CAR_NOT_FOUND` | 404 | başqa dilerin və ya olmayan elan | xəta + yenidən cəhd | eyni, kod ilə |
| `NOTIFICATION_PREFERENCE_NOT_CONFIGURABLE` | 400 | söndürülə bilməyən kateqoriya və ya rolu uyğun deyil | — | snackbar "Ayar yadda saxlanılmadı: …", açar geri qayıdır |

## 7. Web ↔ mobil

Eyni: kartlar və faiz qaydası (`statsDelta` / `StatsDelta.of`: bərabər → "dəyişməyib", əvvəl 0 → "yeni"),
siyahıdakı 30 günlük sətir, statistika ekranı (7/30/90, qrafik, ən yeni gün yuxarıda), həftəlik hesabat açarı.
Qrafikin şkalası eyni (`niceMax`). Fərq yoxdur.

## 8. Təhlükəsizlik

- Analitika yalnız sahibə: `/api/dashboard/**` `hasRole('DEALER')`; elan sahibliyi `DashboardService.getListingStats`-da yoxlanır, yad elan 404 (mövcudluq açılmır).
- `stats30d` `@JsonInclude(NON_NULL)` — ictimai `CarResponse`-larda açar ümumiyyətlə yoxdur.
- Sayğacları şişirtmək: baxış mövcud IP dedup-una, telefon açma IP limitinə tabedir; sahibin/adminin öz açması sayılmır.
