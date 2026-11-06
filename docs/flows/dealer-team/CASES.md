# Diler komandası — test halları (CASES)

> Axın: [`FLOW.md`](FLOW.md). ✅ = keçir (2026-11-06 tam qaçış: backend 1147, web 568 + shared 93 + admin 30, mobil 895). ❌ = hələ yazılmayıb.

`HTTP` = `backend/src/test/java/com/cars/dealer/team/TeamHttpIntegrationTest.java` ·
`TV` = `apps/public/src/modules/dashboard/views/TeamView.test.tsx` · `TIV` = `…/views/TeamInvitationsView.test.tsx` ·
`MLB` = `…/views/MyListingsView.bulk.test.tsx` · `MT` = `apps/mobile/test/features/team/team_test.dart` ·
`MROUTE` = `apps/mobile/test/features/notifications/domain/notification_route_resolver_test.dart`

| ID | Hal | Platforma | Test | Status |
|---|---|---|---|---|
| DT-001 | Dəvət (yerli nömrə yazılışı → +994), SMS, mövcud hesaba bildiriş, qəbul → DEALER, salon adından işləyir | BE | `HTTP#invite_accept_memberActsForTheSalon` | ✅ |
| DT-002 | STAFF: cavab, mərhələ, analitika ✓; silmə, toplu, şablon, salon profili, dəvət ✗ 403 | BE | `HTTP#permissionMatrix_staffWorks…` | ✅ |
| DT-003 | MANAGER: silir, STAFF dəvət edir; MANAGER dəvəti, rol dəyişmə, deaktiv ✗; sahib rol dəyişir; menecer meneceri çıxara bilmir | BE | `HTTP#permissionMatrix_managerManagesStaff…` | ✅ |
| DT-004 | Üzvün elanı salonundur, `created_by` yazılır, "Yaradan" görünür; çıxarılan dərhal 403, BUYER olur, elan qalır | BE | `HTTP#removal_…` | ✅ |
| DT-005 | Kənar hallar: öz nömrəsi, artıq üzv, təkrar dəvət əvəz edir, 10 limiti, başqa salonun sahibi qəbul edə bilmir, 7 gün keçib, sahib çıxa bilmir, üzv çıxa bilir | BE | `HTTP#edgeCases` | ✅ |
| DT-006 | Salon cavab verəni görür, alıcı görmür; üzvün mobil gələnlər qutusunda salonun sorğuları | BE | `HTTP#salonSeesWhoAnswered…` | ✅ |
| DT-007 | Mobil qəbul və komanda | BE | `HTTP#mobile_acceptAndTeam` | ✅ |
| DT-008 | Web: sahib/menecer/satıcı üçün düymələr, SMS uğursuz görünür, silmə təsdiq istəyir | WEB | `TV` (4 test) | ✅ |
| DT-009 | Web `/devet`: qəbul → sessiya → panel; səbəbli rədd; boş | WEB | `TIV` (3 test) | ✅ |
| DT-010 | Web: STAFF-da toplu seçim yoxdur; "Yaradan" | WEB | `MLB#STAFF gets no bulk selection…` | ✅ |
| DT-011 | Mobil: rol hüquqları, dəvət, sahib menecer dəvət edir, menecer yalnız satıcı, satıcıda dəvət yoxdur; repo xəritələmə | MOB | `MT` (5 test) | ✅ |
| DT-012 | `TEAM_INVITATION` push → dəvətlər ekranı | MOB | `MROUTE#a team invitation…` | ✅ |
| DT-013 | Real brauzer: sahib satıcı dəvət edir → ikinci (boş) sessiyada OTP + `/devet` qəbul → panelə yönləndirmə → satıcıda toplu seçim yoxdur → sahibin siyahısında üzv, dəvət yox | WEB e2e | `apps/e2e/tests/dealer/team.spec.ts` | ✅ |
| DT-014 | Brauzerdə: satıcı elan yaradır, silə bilmir; sahib onu çıxarır → sonrakı sorğusu 403 | WEB e2e | — | ❌ (yazılmayıb; backend `TeamHttpIntegrationTest` icazələri yoxlayır) |
