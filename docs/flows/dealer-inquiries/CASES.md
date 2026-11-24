# Dilerin sorğu idarəsi — test halları (CASES)

> Axın: [`FLOW.md`](FLOW.md). ✅ = keçir (2026-11-06 tam qaçış: backend 1147, web 568 + shared 93 + admin 30, mobil 895). ❌ = hələ yazılmayıb.

`HTTP` = `backend/src/test/java/com/cars/dashboard/DealerInquiryHttpIntegrationTest.java` ·
`BAR` = `apps/public/src/modules/dashboard/components/DealerInquiryBar.test.tsx` · `TPL` = `…/views/ReplyTemplatesView.test.tsx` ·
`MOB` = `apps/mobile/test/features/inquiries/presentation/dealer_inquiry_test.dart` · `MREPO` = `…/inquiries/data/dealer_inquiry_repository_impl_test.dart`

| ID | Hal | Platforma | Test | Status |
|---|---|---|---|---|
| DQ-001 | İlk salon cavabı NEW → CONTACTED; əllə qoyulan mərhələni mesaj dəyişmir | BE | `HTTP#firstSalonReply_…` | ✅ |
| DQ-002 | Mərhələ və qeyd saxlanır; salon söhbətdə görür; alıcı (web detal, web siyahı, mobil) görmür; boş qeyd silir | BE | `HTTP#noteAndStatus_…` | ✅ |
| DQ-003 | Yad salon 404, alıcı 403, qeyd > 2000 → 400, naməlum mərhələ → 400 | BE | `HTTP#update_rules` | ✅ |
| DQ-004 | Mərhələ üzrə süzgəc və saylar (sıfırlar daxil) | BE | `HTTP#filterByStatus_…` | ✅ |
| DQ-005 | Şablon CRUD, 21-ci 409, yad 404, boş 400, başqa salon görmür | BE | `HTTP#templates_…` | ✅ |
| DQ-006 | Mobil endpoint-lər + `dealerStatus` süzgəci; alıcıya boş | BE | `HTTP#mobile_sameService` | ✅ |
| DQ-007 | Web: mərhələ dəyişir; "Satıldı" → təklif → yalnız "bəli"-də elan satıldı; qeyd çıxanda bir dəfə saxlanır; şablon daxil olur; rədd səbəbi görünür | WEB | `BAR` (5 test) | ✅ |
| DQ-008 | Web şablonlar: nümunə ilə yaratmaq, 20-də "əlavə et" bağlı, silmə təsdiq istəyir | WEB | `TPL` (3 test) | ✅ |
| DQ-009 | Mobil: mərhələ süzgəci, saylar; nişan yalnız salon söhbətində; vərəq saxlayır / səbəb göstərir | MOB | `MOB` (4 test) | ✅ |
| DQ-010 | Mobil repo: `dealerStatus` sorğuda, mərhələ kodu PATCH-də, saylar | MOB | `MREPO` (3 test) | ✅ |
| DQ-011 | Real brauzer: salon (menecer) sorğunu "Danışıqda" mərhələsinə keçirir → tab sayları dəyişir → qeyd saxlanır ("Saxlanıldı") → şablon mesaja daxil olur → göndərilir → yenidən yükləmədən sonra mərhələ və qeyd yerindədir | WEB e2e | `apps/e2e/tests/dealer/inquiries.spec.ts` | ✅ |
| DQ-012 | Brauzerdə: "Satıldı" → elanı satıldı etmək təklifi; alıcı sessiyasında mərhələ/qeyd görünmür | WEB e2e | — | ❌ (yazılmayıb; backend `DealerInquiry*` testləri alıcıdan gizlətməni yoxlayır) |
| MW-001 | Salonun alt paneldəki "Mesajlar" düyməsi `/dashboard/inquiries`-ə, alıcınınkı `/account/inquiries`-ə aparır | WEB | `BottomNav.test.tsx` (2 test) + `apps/e2e/tests/dealer/mobile-chrome.spec.ts` (390px) | ✅ |
| MW-002 | "Alıcı kimi yazdığınız mesajlar (N)" linki yalnız N > 0 olanda görünür; say sorğusu alınmasa, səbəb log-a yazılır, qutu işləyir | WEB | `InquiriesView.test.tsx` (3 test) | ✅ |
| MW-003 | Telefonda bildiriş paneli ekranın içindədir; `/account/profile`-də `<p>` içində `<p>` yoxdur, hydration xətası yoxdur | WEB | `Alert.test.tsx` (2 test) + `mobile-chrome.spec.ts` | ✅ |
