# Diler qoşulması — test halları (CASES)

> Axın: [`FLOW.md`](FLOW.md). ✅ = keçir, ❌ = test yoxdur (açıq borc), 🚫 = tətbiq olunmur.

Qısaltmalar:
- `AUD` = `backend/src/test/java/com/cars/dealer/DealerFlowAuditIntegrationTest.java`
- `BAS` = `…/dealer/BusinessApplicationServiceTest.java`
- `DSR` = `…/dealer/dto/DealerSalonResponseTest.java`
- `ORD` = `…/car/CarServiceOrderListingIntegrationTest.java`
- `LRC` = `…/moderation/ListingRuleCheckerTest.java`
- `E2E-A` = `apps/e2e/tests/public/dealer-flow-audit.spec.ts`: kənar hallar, 2 real salon, A1–G2
- `E2E-R` = `apps/e2e/tests/public/real-dealers-onboarding.spec.ts`: 6 real salon (Geely, Mitsubishi,
  Kia — rəsmi; Salam Avto, Lider, Drive Train İmport — adi), addımlar 1–8
- `SVF` = `apps/public/src/modules/dashboard/views/SalonVerificationView.form.test.ts`
- `MSR` = `apps/mobile/test/features/salon/data/salon_repository_impl_test.dart` · `MSP` = `…/salon/domain/salon_profile_test.dart`

Real brauzer testlərini işə salmaq üçün:
```
bash scripts/e2e/stack.sh up
node scripts/prep-qa-real-dealers.mjs                        # E2E-R üçün bir dəfə
python3 scripts/prep-qa-real-photos.py                       # E2E-A üçün bir dəfə
npm run test:real-dealers --workspace=@cars/e2e
npm run test:dealer-audit --workspace=@cars/e2e
```

## Müraciət

| ID | Hal | Test | Status |
|---|---|---|---|
| DO-001 | Boş forma göndərilmir; «Bu sahə tələb olunur» | E2E-A A1 | ✅ |
| DO-002 | Rəsmi, amma marka yoxdur: forma saxlayır, server 400 `business_application.makes_required` | E2E-A A2, `BAS` | ✅ |
| DO-003 | Minimal müraciət (yalnız ad + şirkət) → admin səbəblə rədd edir → istifadəçi səbəbi görür | E2E-A A3, E2E-R 1 (Mitsubishi, Lider) | ✅ |
| DO-004 | Rəddən sonra yenidən müraciət: forma əvvəlki cavablarla açılır (Rəsmi + markalar seçili) → tam doldurulur → təsdiq | E2E-R 1 (Mitsubishi) | ✅ |
| DO-005 | Tam müraciət: real loqo, bütün real cover-lər, salon telefonu, WhatsApp, e-poçt, ünvan, iş saatları (gün aralığı + saat), haqqında, xidmətlər | E2E-A A4, E2E-R 1 (6 salon) | ✅ |
| DO-006 | Rəsmi müraciətdə «Qısa təsvir» sahəsi yoxdur, adi dilerdə var və dolur | E2E-R 1 | ✅ |
| DO-007 | `.jpg` adlı PNG loqo/cover qəbul olunur | E2E-A A4, C3; E2E-R 1 (Mitsubishi, Kia, Salam, Lider, Drive Train cover-ləri PNG-dir) | ✅ |
| DO-008 | Admin imtina səbəbi < 10 simvol göndərilə bilmir | E2E-A A3 | ✅ |
| DO-009 | Qərar verilmiş müraciətə təkrar təsdiq və ya imtina → 409 `business_application.not_pending` | E2E-A A4, `AUD#rejectedApplication_cannotBeApproved` | ✅ |
| DO-010 | Admin düzəlişi başqa salonun adını götürə bilmir | `AUD#adminCorrection_cannotTakeAnotherSalonsName` | ✅ |
| DO-011 | Ərizəçi gözlədiyi müddətdə başqa salona qoşulub → təsdiq 409 | `AUD#applicantWhoJoinedAnotherSalonsTeam_…` | ✅ |
| DO-012 | Tapılmayan müraciət → 404 `business_application.not_found` | `AUD#unknownApplication_…` | ✅ |
| DO-013 | Artıq salonu olan yenidən müraciət edir → 409 | `BAS` | ✅ |

## Admin təsdiqi və yayım

| ID | Hal | Test | Status |
|---|---|---|---|
| DO-020 | «Təsdiqlə və dərhal yayımla» → salon dərhal `ACTIVE` | E2E-A A6, E2E-R 1 (Geely, Salam) | ✅ |
| DO-021 | Adi təsdiq → `READY`; sahib «Aktiv et» → `ACTIVE`, müraciətdəki real loqo dərc olunur | E2E-A B1, E2E-R 2 (Mitsubishi, Kia, Lider, Drive Train) | ✅ |
| DO-022 | Loqosuz, cover-siz, salon telefonsuz salon yayımlanır (giriş telefonu göstərilir), `verified=false` | E2E-A A5, `AUD#loginPhone_isNotCopied…` | ✅ |
| DO-023 | İlk profil yoxlaması loqo+cover olmadan təsdiqlənir, amma etimad nişanı verilmir; tam profil nişan alır | `AUD#firstReview_*` | ✅ |
| DO-024 | `canEdit/canSubmit/canActivate/canDeactivate` baxanın roluna görə | `AUD#salonActionFlags_followTheViewersRole`, `DSR` | ✅ |
| DO-025 | İctimai `verified` = adminin bayrağı, «canlıdır» deyil | `AUD#publicVerified_…` | ✅ |

## Salon profili dəyişikliyi

| ID | Hal | Test | Status |
|---|---|---|---|
| DO-030 | Sahib «Haqqında»nı qısaldır → admin səbəblə rədd edir → sahib səbəbi görür, yenidən yazır → admin təsdiqləyir → dərc olunur | E2E-R 3 (Kia), E2E-A F1 | ✅ |
| DO-031 | Sahəni təmizləmək (`""`) → təsdiqdən sonra ictimai səhifədə yoxdur; göndərilməyən sahə qalır | E2E-A F1, `AUD#clearedOptionalField_…`, `SVF` | ✅ |
| DO-032 | Menecer öz yüklədiyi loqonu göndərir → admin təsdiqləyir | E2E-A C3, `AUD#manager_canSetALogoTheyUploaded` | ✅ |
| DO-033 | Başqa salonun adına keçid (sahib və ya admin) rədd olunur | `AUD#salonRename_…`, `AUD#adminRename_…` | ✅ |
| DO-034 | Admin təsdiq dialoqu «salon profili» haqqında danışır, «elan» haqqında yox | E2E-A C3, F1 (`adminApproveSalon`) | ✅ |

## Rəsmi və nişanlar

| ID | Hal | Test | Status |
|---|---|---|---|
| DO-040 | Rəsmi yalnız müraciətdəki markada; digər markalar «Salon», sifarişlə elan «Sifarişlə» | E2E-A B2, E2E-R 4 (3 rəsmi salonun 8 elanı, Drive Train-in 3 sifarişlə elanı), `AUD#approvedOfficialApplication_…` | ✅ |
| DO-041 | Detal səhifəsində «Rəsmi nümayəndə» möhürü yalnız qrantlı markada | E2E-A B2, `AUD#detailPage_officialSeal_…` | ✅ |
| DO-042 | Admin qrantı ləğv edir → nişan gedir, yenidən yayımda qayıtmır | E2E-A B3, `AUD#adminGrant_…` | ✅ |
| DO-043 | Köhnə `ORDER_LISTING` ləğvi sifarişlə elanlara toxunmur | `AUD#revokingALegacyOrderGrant_…`, `ORD` | ✅ |

## Elanlar

| ID | Hal | Test | Status |
|---|---|---|---|
| DO-050 | Hər salon real elanlarını real şəkillərlə (6–8 foto) yerləşdirir → admin moderasiya növbəsindən təsdiqləyir | E2E-R 4 (17 elan), E2E-A B1 | ✅ |
| DO-051 | Sifarişlə elan şəhərsiz avtomatik rədd olunmur | `LRC`, E2E-R 4, E2E-A B1 | ✅ |
| DO-052 | Admin elanı səbəblə rədd edir (öz mesajı) → diler qiyməti düzəldir → elan yenidən `PENDING_REVIEW` → admin təsdiqləyir | E2E-R 4 (Salam Avto) | ✅ |
| DO-053 | Satıcı elan yaradır və redaktə edir, amma silə və toplu əməliyyat edə bilmir, salon profilinə toxuna bilmir | E2E-A C2 | ✅ |
| DO-054 | Salon eyni maşını (marka, model, il) ikinci dəfə yerləşdirə bilmir — «oxşar elan artıq mövcuddur» | `backend/src/test/java/com/cars/car/CarServiceIntegrationTest.java#createCar_sameCarTwice_duplicateGuardTrips` (`listing.duplicate`); real brauzerdə 2026-11-15 qaçışında da göründü | ✅ |

## Komanda, mesajlar, statistika

| ID | Hal | Test | Status |
|---|---|---|---|
| DO-060 | Sahib menecer və satıcı dəvət edir, onlar öz sessiyalarında qəbul edir; biri imtina edir | E2E-A C1, E2E-R 5 (Geely: menecer + satıcı, Lider: satıcı) | ✅ |
| DO-061 | Fərqli alıcılar müxtəlif salonlara yazır, salonun müxtəlif üzvləri cavab verir, alıcı cavabı öz qutusunda görür | E2E-A D1, E2E-R 6 (4 söhbət: Geely ×2, Mitsubishi sifarişlə, Drive Train) | ✅ |
| DO-062 | Menecer söhbətə mərhələ və qeyd qoyur | E2E-A D1 | ✅ |
| DO-063 | Sahib statistikada baxış, nömrə açılışı və mesaj saylarını görür | E2E-A E1, E2E-R 7 | ✅ |

## İctimai səhifələr

| ID | Hal | Test | Status |
|---|---|---|---|
| DO-070 | 6 salonun hamısı `/avtosalonlar`-da axtarışla tapılır (siyahı 12-li səhifələrdir); hər salon səhifəsi 200, hər elan kartında real şəkil yüklənir (`naturalWidth > 0`) | E2E-R 8 | ✅ |
| DO-071 | Siyahıda salonların elan sayı bir sorğu ilə; axtarışda `%`/`_` hərfi mətn kimi işlənir | `AUD#publicList_…` | ✅ |
| DO-073 | Salon yayımlanır, oflayn olur, bloklanır, silinir və ya profil dəyişikliyi təsdiqlənir → salonlar siyahısı və salon səhifəsi dərhal təzələnir (commit-dən sonra, bir dəfə; geri qaytarılan tranzaksiya heç nə göndərmir). Kia-nın təsdiqlənmiş «Haqqında»sı ziyarətçinin növbəti açılışında görünür | `DealerPublicPageListenerIntegrationTest` (3), `dealerPageCache.test.ts`, E2E-R 3 | ✅ |
| DO-074 | Elan formunda qrupdakı modelin öz adı (Mercedes «C 300 4MATIC», BMW «320») qrupu tapır, düymədə «… bu qrupdadır» | `VehicleCatalogServiceTest#pickerModelsForMake_searchFindsTheGroupThroughOneOfItsModels`, `ModelPickerPanel.test.tsx`, mobil `listing_option_grid_test.dart`, `listing_catalog_repository_impl_test.dart`, E2E-R 4 (Salam AMG GT, Cayenne; Lider GLS; Drive Train C-Class — mənbə adı ilə axtarılır) | ✅ |
| DO-077 | Marka seçilən kimi model axtarışı yazılır: markanın tam siyahısı axtarışdan sonra gəlsə də, axtarış nəticəsini əvəz etmir. Əvvəl (2026-11-16-ya qədər) — «Cayenne GTS Coupe» yazılıb, bütün Porsche siyahısı göstərilirdi (real brauzer qaçışında tapıldı); indi yalnız sonuncu sorğunun cavabı siyahını doldurur | `ModelPickerPanel.test.tsx` (mutasiya ilə yoxlanıb), E2E-R 4 | ✅ |
| DO-075 | Real salon fotoları (ağ divar/tavan/döşəmə) skrinşot kimi rədd olunmur, həqiqi video skrinşotu rədd olunur | `MediaImageQualityProbeTest` (4 yeni), `imageQuality.test.ts`, E2E-R 4 (Salam Avto: 6/6) | ✅ |
| DO-076 | Stenddə salonun açıq səhifəsi alıcının mesajını canlı alır (WS stendin backend-inə, 8080-ə yox) | E2E-R 6 | ✅ |
| DO-072 | Elan təsdiqlənəndə, dəyişəndə və ya silinəndə salon səhifəsinin kartları, marka çipləri, aktiv elan sayı və kataloqdakı salon kartı dərhal təzələnir (`cars` teqi). Əvvəl teqsiz idi — B2 keçmiş qaçışın BMW kartını gördü | `apps/public/src/modules/dealers/dealerPageCache.test.ts`, E2E-A B2 | ✅ |

## Bloklama və silmə

| ID | Hal | Test | Status |
|---|---|---|---|
| DO-080 | Admin Rəsmi salonu bloklayır → salon oflayn, menecer/satıcı 403 `dealer.disabled`, Rəsmi silinir | E2E-A G1 | ✅ |
| DO-081 | Admin adi salonu silir → elanlar 404, silinmiş elan səhifəsi HTTP 404 + `noindex`; komanda BUYER olur | E2E-A G2, `AUD#adminDelete_…` | ✅ |
| DO-082 | Admin giriş telefonu bir yazılışda saxlanır, iki hesab paylaşa bilmir | `AUD#adminPhone_…` | ✅ |

## Mobil

| ID | Hal | Test | Status |
|---|---|---|---|
| DO-090 | Salon formunda təmizlənmiş sahə `""` göndərilir | `MSR` | ✅ |
| DO-091 | Yayım qaydası serverlə eynidir (ad; telefon üçün giriş telefonu ehtiyatı) | `MSP` | ✅ |
| DO-092 | Elan detalında «Rəsmi nümayəndə» markaya görə: qrantlı markanın sifarişlə elanında var, rəsmi dilerin başqa markasında yoxdur | `apps/mobile/test/features/catalog/presentation/catalog_detail_screen_test.dart` («seal follows the listing's make», mutasiya ilə yoxlanıb) | ✅ |
| DO-093 | Mobil müraciət, rədd → yenidən müraciət, real cihazda toxunuşla | — | ❌ toxunuşu avtomatlaşdıran alət yoxdur (`idb` yoxdur); widget testləri ekranı yoxlayır, real toxunuş yox |
