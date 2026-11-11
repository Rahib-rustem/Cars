# Diler toplu idxalı və toplu əməliyyatlar — axın (FLOW)

> Test halları: [`CASES.md`](CASES.md). Plan: [`docs/planning/dealer-growth-tasks.md`](../../planning/dealer-growth-tasks.md) Faza 2.
> Sahib: `dealer-agent` (qaralama statusu `listing-agent` ilə ortaq). Yazılıb: 2026-11-05, budaq `feat/dealer-growth`.

**Əvvəl → indi (2026-11-05):** əvvəl diler elanları yalnız bir-bir, formla yaradırdı; toplu
əməliyyat yox idi; aktiv salonun da limiti adi satıcı kimi saatda 5 / gündə 10 / gözləmədə 5 idi.
İndi: Excel/CSV faylı → hər sətrin yoxlanması → **qaralama** (`DRAFT`) elanlar → foto əlavə edib
yayımlamaq; "Elanlarım"-da çoxlu seçim ilə satıldı / irəli çək / qiyməti dəyiş / sil; aktiv salonun
limiti 50 / 200 / 50.


> **Düzəliş (2026-11-06):** əvvəl gecəlik qaralama təmizləmə işi (`purgeStaleDrafts`) tranzaksiyadan kənarda diler → istifadəçini tənbəl oxuyurdu və `LazyInitializationException` ilə dayanırdı — nə xəbərdarlıq gedirdi, nə köhnə qaralama silinirdi. İndi satıcı id-ləri sorğunun özündə alınır, hər qaralama öz tranzaksiyasında silinir. Test: `DraftLifecycleIntegrationTest`.

## 1. Məqsəd və sərhədlər

- Bu axın: idxal şablonu, faylın yoxlanması, qaralamaların yaradılması, qaralamanın yayımı və
  60 günlük təmizlənməsi, toplu əməliyyatlar, aktiv salon kvotası.
- Başqasınındır: elanın öz validasiyası (`CreateCarRequest`, `listing-agent`), media qaydaları və
  foto standartı (`media-agent` — **dəyişmir**), moderasiya (`moderation-agent`).

## 2. Giriş nöqtələri

| Növ | Yol | Auth | Qeyd |
|---|---|---|---|
| BE | `GET /api/dashboard/import/template?format=xlsx\|csv` | DEALER | başlıq + 1 nümunə sətir (+ xlsx-də "İzah" vərəqi) |
| BE | `POST /api/dashboard/import/preview` (multipart `file`) | DEALER, CSRF | heç nə yaratmır; `previewToken` 30 dəq |
| BE | `POST /api/dashboard/import/commit {previewToken}` | DEALER, CSRF | idempotent |
| BE | `PUT /api/cars/{id}` (mobil: `PUT /api/mobile/v1/listings/{id}`) | sahib | qaralamanı **yayımlayır** |
| BE | `POST /api/dashboard/listings/bulk`, mobil `POST /api/mobile/v1/listings/bulk` | DEALER | ≤ 100 id |
| WEB | `/dashboard/import` → `ImportListingsView` | | yalnız web (masaüstü işi) |
| WEB | `/dashboard/listings` → `MyListingsView` | | "Qaralama" tab-ı (`?status=DRAFT`), seçim, toplu panel, `BulkPriceModal` |
| WEB | `/dashboard/listings/[id]/edit` → `EditListingView` | | qaralamada banner + "Yayımla" |
| MOB | `ManagedListingsScreen` | | uzun basma → seçim, `_BulkBar`, `BulkPriceSheet`; qaralama kartı |
| MOB | `EditListingRoute(publish: true)` → `ListingFormScreen(publishDraft)` | | banner + "Yayımla" |

## 3. Axınlar

**Şablon → yoxlama.** Sütunlar (`ImportColumn`, sıra ilə): `marka*`, `model*`, `il*`, `qiymet*`,
`valyuta*`, `yurus*`, `yanacaq*`, `suretler_qutusu*`, `reng*`, `ban`, `oturucu`, `muherrik_hecmi`,
`seher`, `vin`, `tesvir`, `sifarisle` (* məcburi). Başlıqlar böyük/kiçik hərf və Azərbaycan hərfindən
asılı olmadan tanınır; tanınmayan sütun nəzərə alınmır. `ImportFileReader`: CSV (UTF-8, BOM ilə və ya
BOM-suz, `,` və ya `;` avtomatik), XLSX (birinci vərəq, axın kimi oxunur, 201-ci sətirdən sonra
dayanır). Boş sətirlər atılır; sətir nömrəsi cədvəldəki kimidir (başlıq = 1).

**Sətir → `CreateCarRequest`** (`ListingImportService.toRequest`), formun öz qaydaları ilə:
- marka/model — `VehicleCatalogService.matchMakeModel`: kataloqdakı yazılışa çevrilir; tapılmasa
  **xəta** (təxmin edilib yazılmır), yalnız ≤ 2 hərf fərqli ən yaxın ad ipucu kimi qaytarılır;
- il 1900 … gələn il; qiymət > 0 ("21 500", "21500,50" qəbul olunur); valyuta AZN/USD/EUR (₼ $ €);
  yürüş ≥ 0; 0 km → `NEW`, əks halda `USED` (web formu ilə eyni);
- yanacaq / sürətlər qutusu — az/en/ru adları və enum adları; rəng / ban / ötürücü — kataloq
  `meta`-sındakı adlar (`colors`, `categories`, `gears`);
- mühərrik litrlə (0.1–10) → sm³; elektrikdə nəzərə alınmır;
- `sifarisle` bəli/xeyr; "bəli" yalnız `CarService.assertMayListByOrder` icazə verəndə;
- şəhər boşdursa salonun şəhəri; əlaqə adı/telefonu həmişə salonun (`CarService` də belə edir);
- sonda `CreateCarRequest` Bean Validation-dan keçir (`imageUrls` istisna — qaralamanın hələ fotosu yoxdur);
- eyni faylda eyni maşın (marka+model+il+yürüş+VIN) ikinci dəfə → `import.duplicate_in_file`.

Uğurlu sətirlər `listing_import_previews.rows_json`-a yazılır (`token`, 30 dəq) — təsdiqdə fayl
yenidən oxunmur, diler gördüyü sətirləri təsdiqləyir.

**Təsdiq.** `commit`: token bu istifadəçinindirmi (yoxdursa 404), vaxtı (410), `result_json` varsa →
eyni nəticə (ikinci təsdiq heç nə yaratmır), `committed_at` atomik qoyulur (paralel ikinci → 409).
Hər sətir öz tranzaksiyasında `CarService.createImportDraft` → `DRAFT` (bildiriş və moderasiya yox,
by-order foto minimumu yayıma qədər tətbiq olunmur); uğursuz sətir səbəb kodu ilə qayıdır, digərləri qalır.

**Yayım.** Qaralama adi redaktə formunda açılır (web banner, mobil `publish=true`), fotolar əlavə
olunur, saxlanır → `CarService.applyCarUpdate`: əvvəl `ListingAbuseGuard.assertCanPublishDraft`
(kvota), sonra hər redaktə kimi `PENDING_REVIEW` + moderasiya + "yoxlamaya göndərildi" bildirişi,
`recordCreate`. Fotosuz saxlamaq → 400 `validation.photos_required`, qaralama qalır.
Web redaktə səhifəsində maşın bölməsi (marka … bazar) yalnız oxunur, ona görə forma oradan cavab
tələb etmir (`validateListingEdit`). 2026-11-10-a qədər tələb edirdi: idxal qaralamasında nəsil,
modifikasiya və bazar boş olduğu üçün "Dərc et" görünən sahəsiz ümumi "Xəta baş verdi" verirdi, web-də
qaralama yayımlanmırdı (mobildə bazar seçilə bildiyi üçün işləyirdi). Server öz yoxlamasını saxlayır.

**Təmizləmə.** `CarService.purgeStaleDrafts` (cron `app.listing.draft-cleanup-cron`, defolt 03:30):
`updated_at` 53 gün əvvəlki günə düşən qaralamaların sahibinə bir `LISTING_DRAFT_EXPIRING`
bildirişi (sayı ilə, keçid `/dashboard/listings?status=DRAFT`); 60 gündən köhnə qaralamalar
`purgeListing` ilə silinir (media da). Yalnız `DRAFT` — digər statuslara toxunulmur.

**Toplu əməliyyatlar** (`BulkListingService`): təkrarlanan id-lər bir dəfə; hər elan tək-elan
metodundan keçir, öz tranzaksiyasında:
- `MARK_SOLD` — yalnız `ACTIVE`/`EXPIRED` (tək menyu ilə eyni), əks halda `listing.bulk_not_applicable`;
- `BUMP` — yalnız `ACTIVE`/`EXPIRED` (əvvəlcədən yoxlanır, çünki `bumpListing` səhv statusda "sizin deyil" deyir), 24 saat qaydası → `listing.bump_not_eligible` + `nextEligibleAt`;
- `CHANGE_PRICE` — `PERCENT`/`AMOUNT`, tam vahidə yuvarlaq (half-up), ≤ 0 → `listing.bulk_price_invalid`; qaralama qalır, digərləri `CarService.changePrice` ilə yenidən yoxlamaya (redaktə kimi);
- `DELETE` — `CarService.deleteCar`.
Cavab: hər id üçün `ok` / `errorCode` / `params` / `newPrice`. Mobil endpoint yalnız dilerə (alıcıya 403).

## 4. Məlumat modeli

- `CarStatus.DRAFT` (V117-dən əvvəl kod, `cars.status` VARCHAR — miqrasiya lazım deyil).
- `listing_import_previews (token UUID PK, user_id FK users CASCADE, rows_json JSONB, created_at, committed_at, result_json JSONB)` — V117.

## 5. Qaydalar və konfiqurasiya

| Xassə | Defolt | Təsir |
|---|---|---|
| `ListingImportService.MAX_ROWS` | 200 | faylda sətir |
| `ListingImportService.MAX_FILE_BYTES` | 2 MB | fayl ölçüsü |
| `ListingImportService.PREVIEW_LIFETIME` | 30 dəq | təsdiq müddəti |
| `ListingImportService.PREVIEWS_PER_HOUR` | 20 | istifadəçi başına fayl yoxlaması |
| `BulkListingService.MAX_IDS` | 100 | bir sorğuda elan |
| `app.listing.create.salon.max-per-hour` / `max-per-day` / `max-pending` | 50 / 200 / 50 | aktiv salonun kvotası |
| `CarService.DRAFT_LIFETIME` / `DRAFT_WARNING_BEFORE` | 60 gün / 7 gün | qaralama təmizlənməsi |

## 6. Xətalar

Fayl səviyyəsi (`ApiException`, web-də `Alert` mesajı, səbəb ilə): `import.file_empty` 400,
`import.file_type` 400, `import.file_unreadable` 400 (`reason`), `import.file_too_large` 400 (`maxMb`),
`import.header_missing` 400 (`columns`), `import.too_many_rows` 400 (`max`), `import.preview_not_found` 404,
`import.preview_expired` 410, `import.preview_in_progress` 409, `import.rate_limit` 429,
`listing.bulk_too_many` 400. Sətir səviyyəsi (`ImportRowError.code`, web `dash.import.err.*`):
`required`, `make_not_found`, `model_not_found`, `number_invalid`, `year_range`, `currency_invalid`,
`fuel_invalid`, `transmission_invalid`, `color_invalid`, `body_invalid`, `drivetrain_invalid`,
`engine_invalid`, `yes_no_invalid`, `order_not_allowed`, `duplicate_in_file`, `field_invalid` (validator mesajı ilə).
Naməlum kod web-də kodun özü ilə göstərilir, gizlədilmir.

## 7. Web ↔ mobil

| Funksiya | Web | Mobil |
|---|---|---|
| Fayl idxalı | ✅ | ❌ **qəsdən** — masaüstü işi; mobil "Elanlarım" yuxarısında "kompüterdən: Panel → Toplu yüklə" qeydi |
| Qaralamanın görünməsi, "Foto əlavə et və yayımla" | ✅ | ✅ |
| Qaralamanı yayımlamaq (banner + "Yayımla") | ✅ | ✅ |
| Toplu seçim + satıldı / irəli çək / qiymət / sil | ✅ | ✅ (uzun basma) |
| Xəta siyahısı adı və səbəbi ilə | ✅ | ✅ |

## 8. Təhlükəsizlik

- Fayl yaddaşda oxunur, diskə/S3-ə yazılmır; 2 MB limiti və 201 sətirdən sonra oxumanın dayanması böyük XLSX-in tam açılmasının qarşısını alır.
- `previewToken` istifadəçiyə bağlıdır (başqasının tokeni 404), vaxtı bitir, ikinci təsdiq dublikat yaratmır.
- Qaralama heç bir ictimai endpoint-də görünmür (`ACTIVE`/`SOLD` süzgəci); sahiblik hər toplu elan üçün ayrıca yoxlanır.
- Kvota: aktiv salona yüksək, digərlərinə dəyişməz; spam qoruması (dublikat, strike) hamıya eyni.
