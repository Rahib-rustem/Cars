# Elan yaratma axını (FLOW)

> Sahib: `listing-agent` (`.claude/agents/listing-agent.md`). Format: [`docs/flows/README.md`](../README.md).
> Bütün hallar və testlər: [`CASES.md`](CASES.md). Media (şəkil/video yükləmə, draft, standart) ayrıca domendir:
> [`docs/flows/media/FLOW.md`](../media/FLOW.md) — burada yalnız elan yaratmanın ona toxunan yerləri var.
> **Son yoxlama: 2026-11-25**, budaq `docs/create-listing-flow` (= `dev` 4ad5e5ae). Sənəd koddan yazılıb;
> sətir nömrələri bu commit-dəki kod üçündür. Testlər **yazılıb, hələ işlədilməyib** (sahibin göstərişi, 2026-11-25).

Qısaltmalar:
`CLV` = `apps/public/src/modules/dashboard/views/CreateListingView.tsx` ·
`LFS` = `…/dashboard/components/create-listing/listingFormSchema.ts` ·
`LDF` = `…/create-listing/ListingDetailsForm.tsx` · `LPL` = `…/create-listing/ListingPriceLocationSection.tsx` ·
`LCF` = `…/create-listing/ListingContactFields.tsx` · `S3M` = `…/create-listing/Step3Media.tsx` ·
`ESC` = `…/create-listing/EngineSpecCascade.tsx` · `POM` = `…/create-listing/PublishOtpModal.tsx` ·
`LRM` = `…/create-listing/ListingResultModal.tsx` · `UPA` = `…/create-listing/usePriceAssessment.tsx` ·
`CC` = `backend/src/main/java/com/cars/car/CarController.java` · `CS` = `…/car/CarService.java` ·
`CCR` = `…/car/CreateCarRequest.java` · `LAG` = `…/car/ListingAbuseGuard.java` ·
`MUR` = `…/media/MediaUploadRegistry.java` · `MLC` = `…/mobile/MobileListingController.java` ·
`MLS` = `…/mobile/MobileListingSubmissionService.java` · `SC` = `…/config/SecurityConfig.java` ·
`LFSc` = `apps/mobile/lib/src/features/listings/presentation/listing_form_screen.dart` ·
`LSC` = `apps/mobile/lib/src/features/listings/presentation/listing_submit_controller.dart`.

---

## 1. Məqsəd və sərhədlər

Bu domen bir elanın **formadan bazaya** yoluna cavabdehdir: forma (web və mobil), klient validasiyası,
qonağın dərcdən əvvəl OTP ilə girişi, `POST /api/cars` və mobil ekvivalenti, server validasiyası,
sui-istifadə qoruyucuları (limit, təkrar), diler qaydaları (salon adı/nömrəsi, Salon/Rəsmi nişanı,
Sifarişlə), elanın `PENDING_REVIEW` statusunda saxlanması və nəticə pəncərəsi.

**Bu domenə aid deyil (sahibi):**

| Mövzu | Sahib | Bu axının payı |
|---|---|---|
| Kataloq məlumatı (marka/model/nəsil/modifikasiya, `/api/vehicle/**`) | `catalog-agent` | kaskadın hansı addımları göstərdiyi və nə tələb etdiyi (§3.2) |
| Şəkil/video yükləmə, draft, foto standartı | `media-agent` ([media FLOW](../media/FLOW.md)) | `CS.attachMedia` yükləməni elana bağlayır (`MUR.claimForListing`) |
| OTP, sessiya, CSRF | `auth-agent` ([auth FLOW](../auth/FLOW.md)) | qonaq dərcdə `OtpAuthFlow`-u açır (`POM`) |
| AI moderasiya, təsdiq/imtina | `moderation-agent` | yaradılandan sonra `scheduleAsyncModeration` (`CS:653`) çağırılır |
| Redaktə, satıldı, irəli çək, sil | `listing-agent` (ayrıca axın, hələ sənədləşməyib) | — |
| Toplu idxal (qaralama) | `dealer-agent` ([dealer-import](../dealer-import/FLOW.md)) | `CS.createImportDraft` (`CS:800`) eyni `saveNewCar`-ı `DRAFT` ilə çağırır |
| Admin elan yaratması (`POST /api/admin/cars`) | **bu axın** (2026-11-25-dən) | §3.7 — sahibin qərarı: admin elanı istifadəçi ilə **eyni axınla** yaradır |
| Admin moderasiyası (təsdiq / imtina) | `moderation-agent` | elan yaratma səyahətinin sonu — §3.8, hallar `LISTING-ADM-*` |

## 2. Giriş nöqtələri

### 2.1 Web marşrutları

| URL | Fayl | Kim | Uğurdan sonra |
|---|---|---|---|
| `/elanlar/yarat` (rewrite → `/cars/create`, `apps/public/next.config.ts:62`) | `app/(main)/cars/create/page.tsx` → `CLV` (`successPath` yoxdur) | qonaq, alıcı, diler | diler → `/dashboard/listings`, digərləri → `/account` (`CLV:296-300`) |
| `/cars/create` → 301 `/elanlar/yarat` (`next.config.ts:11`) | — | — | — |
| `/dashboard/create` | `app/(main)/dashboard/create/page.tsx` → `CLV successPath="/dashboard/listings"` | yalnız `DEALER` (`DashboardShell` → `AuthGuard roles={['DEALER']}`) | `/dashboard/listings` |
| Admin paneli `/cars` → "Yeni elan" | `apps/admin/src/modules/cars/views/CarsView.tsx:225` → `CarFormModal` (**ayrıca forma**, §3.7) | admin, `cars.create` icazəsi | modal bağlanır, cədvəl |

**Rol × giriş matrisi** (bu axının bütün hallarını tapmaq üçün — hər yeni hal bu cədvələ görə yoxlanır):

| Rol | Web `/elanlar/yarat` | Web `/dashboard/create` | Admin paneli | Mobil tətbiq | Birbaşa API |
|---|---|---|---|---|---|
| Qonaq | ✔ (OTP dərcdə) | — | — | ✔ (OTP dərcdə) | 401 |
| Alıcı (şəxsi satıcı) | ✔ | bloklanır | — | ✔ | ✔ |
| Diler sahibi / komanda | ✔ | ✔ | — | ✔ | ✔ |
| Admin | ✔ (rol icazəlidir, şəxsi satıcı kimi) | — | ✔ ayrıca forma | — | ✔ `/api/admin/cars` |

Hər iki səhifə `robots: noindex, nofollow`.

### 2.2 Backend endpoint-ləri

| Metod | Yol | Kod | Auth | CSRF | Limit |
|---|---|---|---|---|---|
| POST | `/api/cars` | `CC:143-150` | `@PreAuthorize DEALER/BUYER/ADMIN` | **tələb** (`SC:91` yalnız `/api/cars/*/view`-u azad edir) | `LAG` (§5) |
| POST | `/api/mobile/v1/listings` | `MLC:135` | Bearer (`SC:154`) | yox | `LAG` + `Idempotency-Key` başlığı **məcburi** (`^[A-Za-z0-9_-]{16,64}$`, əks halda 400 `validation.failed`) |
| POST | `/api/admin/cars` | `AdminController.java:58-61` → `CS.createCarAsAdmin` | admin, `@RequirePermission("cars.create")` | tələb | yoxdur (`LAG` çağırılmır) |
| PATCH | `/api/admin/cars/{id}/approve`, `/reject` | `AdminController.java:73-90` | admin, `moderation.update` | tələb | — |
| POST | `/api/cars/price-assessment` | `CC:128` | daxil olmuş | tələb | — (yalnız məsləhət, heç vaxt bloklamır) |
| GET | `/api/vehicle/meta`, `/api/vehicle/makes/**` | catalog | açıq | — | — |
| POST | `/api/media/photos`, `/api/media/draft`, … | media | [media FLOW §2.1](../media/FLOW.md) | | |
| POST | `/api/auth/otp/send`, `/otp/verify` | auth | [auth FLOW](../auth/FLOW.md) | | |

### 2.3 Mobil tətbiq

| Ekran | Fayl | Qeyd |
|---|---|---|
| Elan yarat (`/listings/create`) | `LFSc` (`apps/mobile/lib/src/app/router/app_router.dart:86,331`) | qonaq formanı doldura bilir; dərc düyməsində `InlineOtpSheet` (`LFSc:443-454`) |
| Göndərmə | `LSC` | eyni anda iki toxunuş bir göndərişi paylaşır (`_submission ??=`), uğurda lokal qaralama və fayllar silinir |
| Forma vəziyyəti | `listing_form_controller.dart` | hər yeni elana `submissionKey` verilir (`:425-426`) → `Idempotency-Key` |

## 3. Axınlar addım-addım

### 3.1 Web — daxil olmuş alıcı (`/elanlar/yarat`)

1. Səhifə açılır, `CLV` boş forma (`LFS.EMPTY_FORM`) ilə başlayır; `GET /api/vehicle/meta` bazar siyahısını
   yoxlayır — bazar varsa "Bazar" addımı məcburidir (`CLV:88-93`, `LFS:192`).
2. Əlaqə avtomatik doldurulur (bir dəfə, `CLV:96-146`): sessiyadakı ad və telefon →
   `GET /api/account/summary` (ad, telefon) → dilerdə `GET /api/dashboard/profile` (şirkət adı, telefon).
   Birləşmə qaydası (`LFS.mergeContactPrefill`, `LFS:413-423`): **əvvəlki dəyər qalır**, sonrakı mənbə yalnız boş
   sahəni doldurur. Hər xəta səssiz udulur (`catch {}`), forma sessiya dəyəri ilə qalır.
3. Avtomobil kaskadı (§3.2). Kaskad tamamlanana qədər (`LFS.isVehicleCoreReady`, `LFS:283-300`) qalan
   bölmələr **göstərilmir** (`CLV:368-480`) və dərc düyməsi yoxdur.
4. Açılan bölmələr, bu sıra ilə: **Media** (`S3M`) → **Qiymət və yer** (`LPL`: qiymət+valyuta, yürüş+vahid,
   şəhər, elan nişanları, Sifarişlə xərcləri) → **Təsvir** (`RichTextEditor`) → **Əlaqə** (`LCF`) →
   **Yoxlama** (`Step4Review`, yalnız hər şey düzgün olanda, `CLV:427`) → **Dərc**.
5. Qiymət daxil edildikcə 450 ms gecikmə ilə `POST /api/cars/price-assessment` (`UPA:20,46`) — kənar qiymət
   olarsa xəbərdarlıq, heç vaxt bloklamır. Yalnız `isSessionReady` olanda (qonaq üçün çağırılmır — MEDIA-X-001).
6. "Elan yayımla" (`CLV:217-256`): `validateDetails` + `validateStep3` → xəta varsa sahələr qırmızı, səhifə
   əlaqə / foto / qiymət bölməsinə sürüşür; **heç bir sorğu getmir**.
7. Xəta yoxdursa `publishListing` (`CLV:258-312`): hələ yüklənən (`blob:`) şəkillər çıxarılır; 0 qalarsa foto
   xətası; sonra `POST /api/cars` (`LFS.formToRequest`, `LFS:97-150`).
8. Uğur → `ListingResultModal` "Elan yaradıldı" (`LRM`), "Anladım" → `router.push('/account')`.
   Server elanı `PENDING_REVIEW` saxlayır, satıcıya bildiriş gedir, AI moderasiya fonda başlayır.
9. Xəta → forma yerində qalır, `Alert` real səbəbi göstərir: şəbəkə/timeout → `common.error.network`,
   server kodu → `getApiErrorMessage` (sahə xətası varsa birincisinin kodu, sonra ümumi `code`).

### 3.2 Avtomobil kaskadı (`LDF`)

Sıra (`LDF:91-118 resolveFirstIncompleteSection`): marka → model → il → ban → nəsil → yanacaq → ötürücü →
sürətlər qutusu → [modifikasiya, kataloqda varsa] → rəng → [bazar, meta-da varsa] → (qiymət, yürüş, şəhər).

- Hər addım `GET /api/vehicle/makes/{makeId}/models/{modelId}/profile?…` ilə növbəti seçimləri alır
  (`useVehicleCascadeProfile`).
- Tək seçim olan addım **480 ms** sonra avtomatik seçilir (`useAutoSelectSingleOption.ts:12`). Seçilmiş dəyər
  "çip" olur, çipin "Seçimi ləğv et" düyməsi həmin addımı və ondan sonrakıları sıfırlayır.
- Ləğvdən sonra avtomatik seçim və aşağı sürüşmə **dayanır** (`cascadePaused`, `CLV:65`, `LFS.classifyCascadePatch`),
  istifadəçi yeni seçim edənə qədər.
- Dəyişən sahə (rəng, Avadanlıq, VIN, vəziyyət çipləri: "Vuruğu var", "Rənglənib", "Ehtiyat hissələri üçün")
  kaskadla eyni kartdadır.

**Kataloqsuz model** (`profile.generations` boş, `hasCascade=false`): nəsil/ötürücü/modifikasiya addımları
yoxdur; əvəzinə `ESC` — yanacaq, mühərrik həcmi, at gücü, [batareya], sürətlər qutusu; sonra ötürücü, yer sayı,
qapı. Bu halda `validateStep1` mühərrik həcmi və at gücünü **məcburi** sayır (`LFS:185-188`).

### 3.3 Web — qonaq

1–5 alıcı ilə eynidir, fərqlər: əlaqə avtomatik doldurulmur; media bölməsində mavi qeyd
"Elanı yayımlamaq üçün mobil nömrəniz və SMS kodu tələb olunacaq." (`CLV:376-380`); qiymət yoxlaması yoxdur.
2. İlk şəkil seçimində `ensureDraftId` (`CLV:197-215`): `GET /api/auth/csrf` → `POST /api/media/draft`; bir
   səhifədə **bir** draft, paralel seçimlər eyni promise-i paylaşır, xətada keş sıfırlanır. Yükləmələr dərhal
   real gedir (`draft-{id}/photos/…`).
3. "Elan yayımla" → validasiya keçərsə `PublishOtpModal` ("Mobil nömrə ilə təsdiq") açılır, sorğu getmir.
4. OTP təsdiqi → `login(response)` → `publishListing(response.role)` (`CLV:314-317`). Server draft
   yükləmələrini yeni hesaba bağlayır (`MUR:175-181`: `guestDraft` → `ATTACHED`, sahibi = yeni istifadəçi).
5. Dərc gedərkən modal bağlana bilmir (`POM:20`); xəta olarsa modal bağlanır və xəta formada görünür
   (`CLV:307-310`).

### 3.4 Web — diler (`/dashboard/create` və ya `/elanlar/yarat`)

Alıcı ilə eynidir, fərqlər:
- Əlaqə sahələri **deaktivdir** (`LCF dealerLocked`), qeyd: "Salon adı elan üzrə dəyişdirilə bilmir."
- Server klientin göndərdiyi adı/nömrəni **nəzərə almır**: ad = `dealer.companyName`, nömrə = `dealers.phone`,
  boşdursa sahibin giriş nömrəsi (`CS:321-325`, `CS:626-632`).
- "Sifarişlə" nişanı yalnız dilerə görünür (`useOrderListingEligible`), il/yanacaq/mühərrik/qiymət dolana
  qədər kilidlidir (`useOrderLockReason`). Seçiləndə: şəhər soruşulmur və göndərilmir (`LFS:124`), "haradan
  gətirilir" (defolt `OTHER`), minimum **7** şəkil (`LFS:306`, server `CS:594-595`).
- Server nişanları özü qoyur: **Salon** = aktiv salon + sifarişlə deyil (`CS:550-552`); **Rəsmi** = rəsmi
  nümayəndə + aktiv salon + sifarişlə deyil + həmin marka üçün `ACTIVE` rəsmi icazə (`CS:559-566`).
  Klientin `isOfficial`/`hasShowroom`/`vinVerified` dəyərləri nəzərə alınmır.
- Komanda üzvü (menecer/satıcı) salon adından yaradır; `createdByUserId` = özü; bloklanmış salonun üzvü →
  403 `dealer.disabled` (`CS:279-282`).
- Uğurdan sonra `/dashboard/listings`.

### 3.5 Server — `POST /api/cars` (`CS:264-287`, `CS:303-407`)

1. `@Valid CreateCarRequest` (`CCR`) — §5.1; uğursuzluq → 400 `validation.failed` + `errors{sahə: kod}`.
2. `LAG.assertCanCreate` (`LAG:92`): hesab aktivdir → həcm limitləri (saat/gün/gözləmədə, §5.2) → eyni VIN
   (bu satıcıda) → oxşar elan (eyni satıcı, marka, model, il, yürüş fərqi ≤ max(500, 5%), `ACTIVE`/`PENDING_REVIEW`; `CarRepository:180-195`) → 409 `listing.duplicate`.
3. Diler varsa `dealerAccessService.require(WORK)`.
4. `saveNewCar`: `validateConditionFlags` (yeni + zədə → 400), `validateByOrderListing` (§3.4),
   diler əlaqəsi, şəxsi satıcıda `PersonNameGuard.assertClean(contactName)` → 400 `validation.name_profane`.
5. Saxlanır (`PENDING_REVIEW`), slug `"{id}-…"` yaradılır, təsvir `ListingHtmlSanitizer` ilə təmizlənir,
   VIN böyük hərfə çevrilir.
6. `attachMedia` (`CS:1002-1068`): URL-lər təkrarsız edilir; hər biri `MUR.claimForListing` — yalnız
   `CONFIRMED` + (sahibin öz yükləməsi və ya qonaq draft-ı); başqa elanda olan / başqasının / təsdiqlənməmiş →
   403 `media.not_authorized` və **bütün tranzaksiya geri qaytarılır**. İlk şəkil əsas şəkildir.
7. Şəxsi satıcıda əlaqə adı hesabın ad/soyadına yazılır (`syncSellerContactName`, `CS:410-426`) — növbəti
   formada avtomatik dolsun deyə.
8. Commit-dən sonra: satıcıya "yoxlamaya göndərildi" bildirişi, AI moderasiya; sifarişlədə gömrük hesabı.
9. `LAG.recordCreate` saat/gün sayğaclarını artırır (yalnız uğurda).

### 3.6 Mobil

Web ilə eyni server qaydaları; fərqlər: `Idempotency-Key` (təkrar göndəriş eyni elanı qaytarır,
`CS:265-273`, `MLS`); forma lokal qaralama kimi saxlanır və uğurda silinir; qonaq OTP-ni alt vərəqdə keçir.
Mobil ekranlar bu sənədin e2e testlərinə daxil deyil — **bu mühitdə simulyatora toxunuş aləti yoxdur**
(`idb` quraşdırılmayıb); mobil hallar widget/unit testləri ilə əhatə olunur (CASES `LISTING-MOB-*`).

### 3.7 Admin elan yaradır — indiki vəziyyət və qərar

**Sahibin qərarı (2026-11-25):** admin elanı **istifadəçi necə yaradırsa elə** yaradır — eyni kaskad, eyni media
yükləmə, eyni validatorlar; ayrıca, təkrar yazılmış forma olmamalıdır. Admin-ə xas olan yalnız əlavələrdir: elanı
diler/istifadəçiyə bağlamaq, moderasiyasız dərhal dərc.

**İndi (koddan):** admin paneli öz formasını işlədir — `apps/admin/src/modules/cars/components/CarFormModal.tsx`
(463 sətir), server `POST /api/admin/cars` → `CS.createCarAsAdmin` (`CS:241-256`) → `saveNewCar(…, ACTIVE, false)`.
Fərqlər:

| Mövzu | İstifadəçi axını (`CLV`) | Admin forması (`CarFormModal`) |
|---|---|---|
| Marka / model / il | kataloq kaskadı (id ilə) | **sərbəst mətn** (`Input`, `:346-348`) — kataloqda olmayan ad yazmaq olur |
| Nəsil, modifikasiya, bazar, ban id | məcburi (kaskada görə) | **yoxdur** — elanda `generationId`/`modificationId`/`marketId` boş qalır |
| Rəng | kataloq siyahısı | sərbəst mətn |
| Vəziyyət | yürüşdən hesablanır | əl ilə seçilir (`:354`) |
| Zədə/rəng/hissə bayraqları | var | **yoxdur** |
| Valyuta, yürüş vahidi | var | **yoxdur** (həmişə AZN, km) |
| Əlaqə adı / nömrəsi | məcburi | **forma göndərmir**, server isə `@NotBlank` tələb edir (`CCR:72-79`) → koda görə paneldən yaratma həmişə 400 `validation.failed` (§9 #13 — 2026-11-27 ortaq forma ilə düzəldi) |
| Şəkil yükləmə | `POST /api/media/photos` (xam fayl, bir sorğu), eyni şəkil iki dəfə bloku, sıra/örtük | `uploadFileViaPresign` presign → PUT → confirm (`apps/admin/src/shared/media/upload.ts`), təkrar bloku yoxdur |
| Validasiya | `LFS` (§5.1) | öz `toRequest` (`:140-176`): yalnız yanacaq/qutu/vəziyyət və şəkil sayı |
| Sifarişlə | dilerə, 7 şəkil, mənşə | `customsIncluded` seçimi (2026-11-04-də istifadəçidən çıxarılıb) |
| Nişanlar | server hesablayır | forma `isOfficial`/`hasShowroom`/`vinVerified` göndərir; server Rəsmi/Salonu yenə özü hesablayır (`CS:361-363`) |
| Dərc | `PENDING_REVIEW` + AI moderasiya | dərhal `ACTIVE`, su nişanı, keş təmizlənir (`CS:400-405`) |
| Testlər | e2e + unit | **heç biri** (`createCarAsAdmin` üçün backend testi də yoxdur) |

**Hədəf (qərar üzrə):** admin "Yeni elan" düyməsi istifadəçinin eyni formasını açır; forma kodu bir yerdə yaşayır
(paylaşılan paket və ya admin-in public formaya keçidi — yanaşma sahibin təsdiqini gözləyir, çünki donmuş yaratma
axınına və media yükləməsinə — qlobal proseslərə — toxunur). Hallar `LISTING-ADM-*` hədəf davranışı təsvir edir.

### 3.8 Yaradılan elan admin moderasiyasında

İstifadəçinin elanı `PENDING_REVIEW` yaranır → admin paneli `/moderation` (`ModerationView`) →
`PATCH /api/admin/cars/{id}/approve` → `ACTIVE` (su nişanı, bildiriş, axtarışda görünür) və ya
`PATCH /api/admin/cars/{id}/reject {reason}` → `REJECTED` (satıcı səbəbi görür). Detallar `moderation-agent`-dədir;
bu axın yalnız səyahətin sonunu yoxlayır (`LISTING-ADM-006…009`). Test stendində AI moderasiya söndürülüb — qərarı
admin verir.

## 4. Məlumat və vəziyyət modeli

| Yer | Nə | Qeyd |
|---|---|---|
| `cars` | elan sətri | `status=PENDING_REVIEW`, `condition` = yürüş 0 → `NEW`, əks halda `USED` (`LFS.deriveConditionFromMileage`); `engine_size` **cc** (forma litr × 1000, `LFS:112`); `mileage` həmişə km |
| `cars.mobile_submission_user_id/key` | mobil idempotentlik | unikal; web üçün boş |
| `cars.created_by_user_id` | kim yaradıb | diler komandası üçün |
| `car_media` | şəkillər + video | `display_order` göndərilən sıra, `is_primary` = 0-cı şəkil; ölçülər klientdən (`imageDimensions`) və ya probe |
| `media_uploads` | yükləmə qeydiyyatı | `CONFIRMED` → `ATTACHED` (`car_id`, sahib) |
| `users.first_name/last_name` | şəxsi satıcının adı | elanın əlaqə adından yenilənir |
| Redis/yaddaş `rl:listing-create-h:{userId}`, `rl:listing-create-d:{userId}` | saat/gün sayğacları | `LAG:149` |
| Web | forma vəziyyəti yalnız React state-də | səhifə yenilənəndə **itir** (lokal qaralama yoxdur — mobil isə saxlayır) |

## 5. Qaydalar və limitlər

### 5.1 Validasiya — klient (`LFS`) ↔ server (`CCR`, `CS`)

| Sahə | Klient | Server | Fərq |
|---|---|---|---|
| Marka, model | seçilməlidir | `@NotBlank` | kataloqa uyğunluğu server yoxlamır |
| İl | 1900 … **cari il + 1** | 1900 … **2030** (`CCR:19-20`) | server daha geniş |
| Ban, nəsil, yanacaq, ötürücü, qutu, modifikasiya, rəng, bazar | kaskada görə məcburi (`LFS:165-194`) | yalnız `fuelType`, `transmission`, `color` `@NotNull/@NotBlank` | server nəsil/modifikasiya/bazar tələb etmir |
| Kataloqsuz: mühərrik, at gücü | məcburi | məcburi deyil | |
| Qiymət | > 0 | `@DecimalMin 0.01` | |
| Yürüş | ≥ 0, boş olmaz | `@Min 0` | |
| Şəhər | məcburi, sifarişlədə yox | **yoxlanmır** | API ilə şəhərsiz elan yaratmaq olur |
| Yeni + zədə/rəng/hissə | blok (`condition`) | 400 `listing.new_condition_conflict` | eyni |
| VIN | boş və ya 17 simvol, I/O/Q yox; boşluq/tire silinir, böyük hərf | `^$\|^[A-HJ-NPR-Z0-9]{17}$` — kiçik hərf **rədd** | web normallaşdırır, API klienti etməlidir |
| Əlaqə adı | boş deyil, təhqir yox | `@NotBlank`, ≤120, `PersonNameGuard` | dilerdə nəzərə alınmır |
| Əlaqə nömrəsi | `normalizeAzPhone` | `^\+994\d{9}$` | dilerdə nəzərə alınmır, amma **format yenə tələb olunur** |
| Təsvir | limit yoxdur | `@Size(max=4000)` (HTML ilə birlikdə) | §9 |
| Şəkillər | 3…25, sifarişlədə 7…25 | `@Size(3, 25)`; sifarişlə < 7 → `listing.order_min_photos` | |
| Video | ≤1 | 1 URL | |
| Kredit faizi | göndərilmir | 0…100 | |

### 5.2 Konfiqurasiya

| Xassə | Env | Defolt | Təsir |
|---|---|---|---|
| `app.listing.create.max-per-hour` | `LISTING_CREATE_MAX_PER_HOUR` | 5 | şəxsi satıcı, saatda yeni elan |
| `app.listing.create.max-per-day` | `LISTING_CREATE_MAX_PER_DAY` | 10 | gündə |
| `app.listing.create.max-pending` | `LISTING_CREATE_MAX_PENDING` | 5 | eyni anda gözləmədə |
| `app.listing.create.salon.max-per-hour/-day/-pending` | `LISTING_CREATE_SALON_MAX_*` | 50 / 200 / 50 | aktiv salon (sahib və ya komanda üzvü) |
| `app.listing.abuse.max-strikes`, `strike-window-hours` | — | 3 / 48 | moderasiya imtinası ilə hesab bloku (moderation-agent) |
| `app.product.order-listings-enabled` | `ORDER_LISTINGS_ENABLED` | **false** | false olanda sifarişlə → 400 `listing.order_disabled` |
| `PUBLIC_ORDER_LISTINGS_ENABLED` (web, `packages/shared/src/product`) | — | **true** (sabit) | dilerə "Sifarişlə" göstərilir |
| `AUTO_SELECT_DELAY_MS` | — | 480 ms | tək seçimin avtomatik seçilməsi |
| `PRICE_ASSESSMENT_DEBOUNCE_MS` | — | 450 ms | qiymət yoxlaması |

## 6. Xətalar

| `ErrorCode` | HTTP | Nə vaxt | Web-də görünən (az) |
|---|---|---|---|
| `validation.failed` (+`errors`) | 400 | DTO validasiyası | sahə kodunun mətni (məs. `validation.photos_required` → "Minimum 3 şəkil tələb olunur"), sahə adı göstərilmir |
| `auth.forbidden` | 403 | CSRF yoxdur | ümumi xəta |
| `auth.unauthorized` | 401 | sessiya yoxdur | apiClient refresh → `/login` |
| `auth.account_disabled` | 403 | hesab bloklanıb | "Hesab deaktiv edilib" |
| `listing.create_rate_limit` | 429 | saat/gün limiti | "Elan yaratma limitinə çatdınız (saatlıq və ya gündəlik)…" — rəqəmsiz (2026-11-28, §9 #5) |
| `listing.pending_limit` | 429 | gözləmədə limit | "Gözləmədə olan elan limitinə çatdınız…" — rəqəmsiz (2026-11-28, §9 #5) |
| `listing.duplicate` | 409 | eyni VIN / oxşar elan | "Bu avtomobil üçün oxşar elan artıq mövcuddur." |
| `listing.new_condition_conflict` | 400 | yeni + zədə | klient əvvəl tutur |
| `listing.order_disabled` | 400 | bayraq söndürülüb | |
| `listing.order_not_authorized` | 400 | şəxsi satıcı / aktiv olmayan salon | "Bu marka üçün…" — **mətn səbəbə uyğun deyil** (§9) |
| `listing.order_min_photos` | 400 | sifarişlə, < 7 şəkil | "…ən azı 7 şəkil…" |
| `validation.name_profane` | 400 | təhqiramiz əlaqə adı | klient əvvəl tutur |
| `media.not_authorized` | 403 | şəkil başqasının / təsdiqlənməyib / başqa elanda | media mətni |
| `dealer.disabled` | 403 | bloklanmış salonun üzvü | "Bu salonun hesabı admin tərəfindən bloklanıb…" |
| `user.not_found` | 404 | silinmiş hesab | ümumi |
| şəbəkə / timeout | — | cavab yoxdur | "Sorğu vaxtı bitdi və ya internet bağlantısı kəsildi. Yenidən cəhd edin." |

## 7. Web ↔ mobil uyğunluğu

| Funksiya | Web | Mobil |
|---|---|---|
| Qonaq formanı doldurur, OTP dərcdə | ✅ `POM` | ✅ `InlineOtpSheet` |
| Qonaq yükləmələri draft ilə | ✅ | ✅ (`/api/mobile/v1/media/draft`) |
| Təkrar göndərişdən qorunma | yalnız düymə `isLoading` (idempotentlik açarı yoxdur) | `Idempotency-Key` + `_submission ??=` |
| Yarımçıq forma saxlanır | ❌ yeniləmədə itir | ✅ lokal qaralama |
| Sifarişlə: minimum şəkil | 7 (`LFS:306`) | `policy.minimumImages(availableByOrder)` |
| Qiymət məsləhəti | ✅ | ✅ `/api/mobile/v1/listings/price-assessment` |
| Diler əlaqəsi kilidli | ✅ (amma §9 🐞) | yoxlanmayıb |

## 8. Təhlükəsizlik

| Təhdid | Müdafiə | Harada |
|---|---|---|
| Anonim elan | `@PreAuthorize` + Spring Security | `CC:144` |
| CSRF | cookie + `X-XSRF-TOKEN` | `SC:91` |
| Başqasının şəklini öz elanına qoşmaq | `claimForListing`: sahib/draft + `CONFIRMED` + başqa elanda deyil | `MUR:163-183` |
| Diler adı/nömrəsini saxtalaşdırmaq | server klient dəyərini atır | `CS:321-325` |
| Rəsmi/Salon/VIN-yoxlanılıb nişanını özünə vermək | server hesablayır, `vinVerified` həmişə false | `CS:361-363` |
| XSS təsvirdə | `ListingHtmlSanitizer` | `CS:351` |
| Spam / kütləvi elan | saat/gün/gözləmə limitləri, təkrar elan | `LAG` |
| Bloklanmış salonun üzvü | `dealerAccessService.require(WORK)` | `CS:279-282` |

**Açıq risklər:**
- Qonaq draft yükləməsi (`ownerUserId=null`) **istənilən** dərc edən hesab tərəfindən qoşula bilər — draftId
  yoxlanmır (`MUR:175`). URL təxmin edilə bilmir (UUID), amma sızan URL başqasının elanına qoşula bilər.
  **Qərar 2026-11-28: qalsın.** "draftId-ni yaratma sorğusunda göndər, uyğun gəlsin" qorumur — draftId foto
  URL-inin özündədir (`draft-<id>/photos/…`), URL-i bilən onu da bilir. Real düzəliş qonağa ayrıca gizli açar
  (DB sütunu + server + web + mobil, ümumi yükləmə prosesi) tələb edir; risk aşağı, həcm böyükdür.
- Şəxsi satıcı əlaqə nömrəsinə **istənilən** nömrəni yaza bilər (təsdiqlənmiş nömrə ilə eyni olmaq tələb
  olunmur) — başqasının nömrəsi ilə elan mümkündür. Forma yalnız uyğun gələndə ✓ göstərir (`LCF`).

## 9. Məlum boşluqlar və qərarlar

Bu bölmədəki 🐞 hallar **kod oxunuşu ilə tapılıb**, testi yazılıb (`test.fail`), amma hələ işlədilməyib.

| # | Tapıntı | Dəlil | Vəziyyət |
|---|---|---|---|
| 1 | ✅ **Düzəldi 2026-11-27.** Əvvəl: diler formasında deaktiv "Adınız" sahəsi **şəxsi adı** göstərirdi (`mergeContactPrefill` birinci dəyəri saxlayırdı — sessiya adı salon adını üstələyirdi), server isə **salon adını** saxlayırdı. İndi: diler üçün salonun adı/nömrəsi sessiya və hesab məlumatını əvəz edir | `apps/public/…/CreateListingView.tsx` `loadSiteContactPrefill` | LISTING-DLR-002 |
| 2 | ✅ **Düzəldi 2026-11-27.** Əvvəl: sifarişlə elanda 3–6 şəkil ilə dərc → mesaj "Minimum 3, maksimum 25 şəkil", halbuki 7 lazımdır. İndi: sifarişlə elanda sarı qeyd "minimum 7", xəta "Sifarişlə elan üçün 7–25 şəkil əlavə edin."; 7 rəqəmi bir yerdə — web `LISTING_MEDIA.minImagesByOrder`, server `ListingMediaLimits.MIN_IMAGES_BY_ORDER` (əvvəl `CarService`-də `< 7` literalı) | `Step3Media.tsx`, `listingFormSchema.ts validateStep3`, `CarService` | LISTING-ORD-004 |
| 3 | ✅ **Düzəldi 2026-11-27.** Əvvəl: foto xətası **iki dəfə** göstərilirdi (forma və `Step3Media` eyni qırmızı bloku çəkirdi; şəkil yüklənərkən dərc də aşağıda üçüncüsünü). İndi: yalnız `Step3Media`, şəkillərin yanında, bir dəfə; xəta görünəndə sarı qeyd gizlənir | `CreateListingForm.tsx`, `Step3Media.tsx` | LISTING-VAL-012 |
| 4 | ✅ **Düzəldi 2026-11-27.** Əvvəl: kataloqsuz modeldə yanacaq + qutu seçilən an mühərrik/at gücü bloku çiplərə yığılırdı — boş qalsalar da; validasiya onları tələb edirdi, xəta mətninin yeri yox idi. İndi: blok yalnız dörd cavabın hamısı (yanacaq, həcm, at gücü, qutu) dolanda yığılır; mətn sahəsində yazarkən açıq qalır (son rəqəmdə qapanmır) | `ListingDetailsForm.tsx` `engineSpecsOpen` | LISTING-NOCAT-002 |
| 5 | ✅ **Düzəldi 2026-11-28.** Əvvəl: limit mətnləri hamıya 5/10/5 deyirdi, aktiv salonun real limiti isə 50/200/50-dir (`LAG` salon kvotaları) — həm ⓘ qeydində, həm 429 xətalarında. İndi: ⓘ qeydi diler üçün `listing.create.limitsNoteDealer` ("Aktiv salon: saatda 50, gündə 200…; salon hələ aktiv deyilsə: 5/10/5"), web və mobil (`listingLimitsNoteDealer`); 429 mesajlarından rəqəm çıxarıldı ("limitinə çatdınız (saatlıq və ya gündəlik)") — həmişə doğrudur, idxal draft-ının dərcində də. Server xətaya rəqəm qoşmur: server və sayt ayrı yayımlanır, köhnə serverlə yeni sayt `{{perHour}}` göstərərdi | `az/en/ru.ts`, `errorMessages.ts`, `CreateListingForm.tsx`, mobil `listing_form_screen.dart` + arb | LISTING-API-015, LISTING-DLR-009 |
| 6 | `listing.order_not_authorized` mətni "Bu marka üçün səlahiyyətiniz yoxdur" deyir, amma kod markaya baxmır — səbəb "şəxsi satıcı və ya aktiv olmayan salon"dur | `CS:591-593`, `errorMessages.ts:87` | açıq |
| 7 | ✅ **Düzəldi 2026-11-28.** Əvvəl: təsvirdə klient limiti yox idi; 4000 simvoldan (HTML daxil) uzun mətn serverdə 400 verirdi, mesaj sahəni demirdi. İndi: `ListingDescriptionField` (yaratma + redaktə) redaktorun altında "N / 4000 simvol (format daxil)" sayğacı; aşanda qırmızı və "Təsvir çox uzundur: ən çox 4000 simvol…"; `validateStep2` `description` xətası ilə dərci dayandırır, forma təsvirə sürüşür. Limit bir yerdə: `LISTING_DESCRIPTION_MAX` (server `CCR` `@Size(max = 4000)`). Mobil sahədə `maxLength: 4000` əvvəldən var | `ListingDescriptionField.tsx`, `listingFormSchema.ts`, `CreateListingForm.tsx`, `EditListingForm.tsx` | LISTING-VAL-017 |
| 8 | Web forması yeniləmədə itir (mobil saxlayır) | §4 | açıq, sahibin qərarı gözlənilir |
| 9 | Elektrik avtomobil kataloqsuz yolda mühərrik həcmi tələb edir | `LFS:186` (yanacağa baxmır) | yoxlanmalı (mənbə formasına görə) |
| 10 | Prod backend-də `ORDER_LISTINGS_ENABLED` təyin olunmayıbsa, web "Sifarişlə" göstərir, server 400 qaytarır | §5.2 | prod env yoxlanmayıb (credential yoxdur) |
| 11 | Server şəhəri tələb etmir (web edir) | §5.1 | qərar lazımdır |
| 13 | ✅ **Düzəldi 2026-11-27.** Əvvəl: admin paneli forması (`CarFormModal`) əlaqə adı/nömrəsi göndərmirdi, server tələb edir → paneldən yaratma həmişə 400. İndi: admin ortaq formadan (`@cars/listing-form`) istifadə edir, kontakt göndərilir; server qaydası (kontaktsız gövdə → 400) `LISTING-ADM-002` ilə yoxlanılır | `packages/listing-form`, `apps/admin/src/modules/cars/views/AdminCreateListingView.tsx` | düzəldi |
| 14 | ✅ **Düzəldi 2026-11-27.** Əvvəl: admin forması istifadəçi axınının təkrarı idi (sərbəst mətnli marka/model, ayrı yükləmə, ayrı validasiya). İndi: tək axın — `/cars/new` və `/cars/:id/edit` saytın eyni formasıdır (kataloq kaskadı, eyni yükləmə, eyni yoxlamalar) | `packages/listing-form`, `LISTING-ADM-001`, `REAL-CRT-004` | düzəldi |
| 12 | Web-də idempotentlik açarı yoxdur; şəbəkə timeout-u sonrası "yenidən cəhd" ikinci elan yarada bilər (server birincini saxlayıbsa) — təkrar-elan qoruyucusu (409) bunu adətən tutur | `CLV:282`, `LAG:110-118` | açıq |
| 15 | ✅ **Düzəldi 2026-11-27.** Əvvəl: admin panelində (`/cars/new`, `/cars/:id/edit`) modifikasiyadan sonra bütün panel 600–900 px yuxarı qaçırdı — sidebar və üst panel ekrandan çıxır, aşağısı boş qalırdı (1440/1366/1280/1024/768/390 eninin hamısında). Səbəb: foto addımının gizli fayl seçiciləri (`sr-only`, absolute) yerləşdirilmiş valideynsiz idi, səhifəni 768 → 2621 px uzadırdı; formanın avtomatik sürüşməsi isə `window`-u sürüşdürürdü (admin-də sürüşən `<main>`-dir). Həmçinin yapışqan irəliləyiş paneli `<main>`-in daxili boşluğu qədər (16–24 px) aşağıda dayanırdı. İndi: `ListingMediaGallery` və `FileUpload` kökü `relative`; `scrollToSection` ən yaxın sürüşən valideyni (`scrollContainerOf`) sürüşdürür, sayt üçün əvvəlki kimi `window`; panel `--listing-form-sticky-top` ilə `<main>`-in üst kənarına yapışır | `scrollToListingSection.ts`, `ListingMediaGallery.tsx`, `FileUpload.tsx`, `CreateListingProgress.tsx`, admin `MainLayout.tsx` | LISTING-ADM-016 |
| 16 | ✅ **Düzəldi 2026-11-28.** Əvvəl: mobil tətbiqdə diler əlaqə sahələri kilidli deyildi və salon adı ilə doldurulmurdu — diler istənilən ad/nömrə yazırdı, server isə səssizcə salonunkunu saxlayırdı. İndi: diler girişində forma salonu yükləyir (`getSalon` → `published.companyName`, salon nömrəsi, yoxdursa giriş nömrəsi — serverin `resolveDealerContactPhone` qaydası), ad və nömrə draft-a yazılır və kilidlənir, altında "Salon adı və nömrəsi elan üzrə dəyişdirilə bilmir."; salon yüklənməsə sahələr açıq qalır (web kimi), səbəb loga yazılır | `listing_form_screen.dart` `_loadSalonContact`, `listing_contact_section.dart` `salonContact` | LISTING-MOB-007 |
| 17 | ✅ **Qərar 2026-11-28.** Admin yaratmasında limit yoxdur (qəsdən — sahibin qərarı). Server tərəfi onsuz da belə idi (`createCarAsAdmin` `LAG`-ı çağırmır); dəyişən: formanın məlumat qeydi adminə "Limitlər: saatda 5, gündə 10…" göstərmirdi kimi göstərirdi → indi adminə gizlədilir, sayt satıcısına əvvəlki kimi | `CreateListingForm.tsx` | LISTING-ADM-009, LISTING-ADM-017 |
| 18 | ✅ **Düzəldi 2026-11-28 (yalnız stend).** Əvvəl: e2e stendində satıcıya canlı bildiriş gəlmirdi (REAL-REJ-009 45 s gözləyirdi) — stendin production yığımında `NEXT_PUBLIC_WS_HOST` yox idi, olandan sonra isə CSP yalnız `wss://` icazə verirdi, http stend `ws://` açırdı. Real sayt https → `wss://`, təsirlənmir. İndi: `stack.sh` `NEXT_PUBLIC_WS_HOST` verir; `next.config.ts` `ws://` yalnız `localhost`/`127.0.0.1` host üçün əlavə edir | `scripts/e2e/stack.sh`, `apps/public/next.config.ts` | REAL-REJ-009 |
| 19 | ✅ **Düzəldi 2026-11-28.** Əvvəl: mobil tətbiq elan göndərilməyəndə **hər xəta üçün** eyni mesajı göstərirdi: "Elan göndərilmədi. Məlumatları və internet bağlantısını yoxlayıb…" — limit (429), təkrar elan, bloklanmış hesab da daxil. İndi: `listingSubmitFailureText` serverin kodunu web-in sözləri ilə göstərir (limitlər, təkrar, deaktiv hesab, bloklanmış salon, rol icazəsi, sifarişlə qaydaları, yeni+zədə, təhqiredici ad, sahib deyil, şəkil qoşulmur, validasiya, internet yoxdur, sessiya bitib); naməlum kodda ümumi mətn qalır, kod loga yazılır | `listing_submit_failure_text.dart`, `listing_form_screen.dart`, arb (az/en/ru) | LISTING-MOB-008 |

## 10. Dəyişiklik tarixçəsi

| Tarix | Əvvəl → indi | Commit |
|---|---|---|
| 2026-11-25 | Əvvəl: elan yaratmanın axın sənədi və hal kataloqu yox idi; 10 e2e testi yalnız alıcının uğurlu yolunu və 6 validasiya halını "uğur pəncərəsi görünmür" ilə yoxlayırdı (hansı xətanın göstərildiyini və sorğunun getmədiyini yox). İndi: `FLOW.md` + `CASES.md` koddan yazıldı; diler, qonaq OTP, kataloqsuz model, API qaydaları, UI vəziyyətləri, telefon eni üçün e2e testləri əlavə olundu (işlədilməyib). | bu budaq |
| 2026-11-25 | Əvvəl: admin tərəfi sənəddən kənarda idi ("sərhəd"). İndi: §2 rol × giriş matrisi, §3.7 admin formasının istifadəçi axını ilə fərqləri və sahibin "tək axın" qərarı, §3.8 moderasiya sonu, §9 #13–14; hallar `LISTING-ADM-*`. | bu budaq |
| 2026-11-27 | Əvvəl: §9 #1–4 açıq xəta idi (testləri `test.fail`), admin panelində forma bütün paneli sürüşdürürdü. İndi: #1–4 və #15 düzəldi (`test.fail` markerləri silindi, `LISTING-ADM-016` 3 endə real brauzerdə: köhnə kodda qırmızı — səhifə 659 px sürüşür, yenidə yaşıl); #16 (mobil diler kontaktı) tapıldı, açıq. | `fix/create-listing-known-bugs` |
| 2026-11-28 | Əvvəl: #16 açıq, admin limiti və §8 qonaq draft riski qərarsız, stenddə canlı bildiriş işləmirdi. İndi: #16 düzəldi (mobil diler kontaktı kilidli, widget testi); #17 admin limiti yoxdur — qərar, limit mətni adminə gizlədildi (`LISTING-ADM-017`); §8 qonaq draft — qərar "qalsın" (səbəbi §8-də); #18 stend WebSocket düzəldi. Sonra: #5 (salon limit mətnləri) və #7 (təsvir 4000 sayğacı) düzəldi; #19 (mobil ümumi göndərmə xətası) tapıldı və düzəldi. | `fix/create-listing-known-bugs` |
