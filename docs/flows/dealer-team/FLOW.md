# Diler komandası — axın (FLOW)

> Test halları: [`CASES.md`](CASES.md). Plan: [`docs/planning/dealer-growth-tasks.md`](../../planning/dealer-growth-tasks.md) Faza 4.
> Sahib: `dealer-agent` (+ `auth-agent`: diler müəyyənləşdirmə). Yazılıb: 2026-11-05, budaq `feat/dealer-growth`.

**Əvvəl → indi (2026-11-05):** əvvəl bir salonun bir istifadəçisi var idi (`dealers.user_id`); bütün
"hansı salon" sorğuları və elan sahibliyi yalnız ona baxırdı. İndi sahib telefon nömrəsi ilə
**menecer** və **satıcı** dəvət edir; onlar öz telefonları ilə OTP ilə daxil olub dəvəti qəbul edir və
salon adından işləyir. Sahib dəyişmir — yenə `dealers.user_id`dir (ayrıca sətir yoxdur; planda
"sahib də `dealer_operators`-a köçürülür" yazılmışdı — icrada sahib bir yerdə saxlanır ki, iki mənbə yaranmasın).


> **Düzəliş (2026-11-06, tam test qaçışı):** əvvəl mobil dəvət yolları (`/api/mobile/v1/team/invitations[/**]`) təhlükəsizlik qaydalarında yox idi — "hər mobil yol açıq qayda istəyir" prinsipi ilə bağlı qalırdı, tətbiqdə dəvəti qəbul/rədd etmək 403 verirdi. İndi daxil olmuş istənilən istifadəçi üçün açıqdır (dəvətli hələ BUYER-dir). Test: `TeamHttpIntegrationTest#mobile_acceptAndTeam`.

> **Düzəliş (2026-11-06, web 390 px):** əvvəl üzv və dəvət sətirlərində ad/telefon idarəetmə elementlərinin yanında sıxılırdı (telefon "+9945000…" kəsilirdi, seçim qutusu mətnin üstünə düşürdü). İndi telefonda məlumat yuxarıda, idarəetmə altda; masaüstündə bir sətir.

## 1. Sərhədlər

Bu axın: `dealer_operators`, `dealer_invitations`, icazə matrisi (`DealerPermission`), komanda API və UI,
"kim yaratdı / kim cavab verdi". Başqasınındır: OTP girişi (`flows/auth`), SMS kanalı (OTP ilə eyni SNS).

## 2. Giriş nöqtələri

| Növ | Yol | Kim | Qeyd |
|---|---|---|---|
| BE | `GET /api/dashboard/team` | hər üzv | `myRole` + üzvlər (sahib birinci) + açıq dəvətlər (STAFF-a göstərilmir) |
| BE | `POST /api/dashboard/team/invitations {phone, role}` | MANAGER rolunu yalnız sahib; STAFF-ı sahib/menecer | nömrə istənilən AZ yazılışı → `+994…` |
| BE | `POST …/invitations/{id}/resend`, `DELETE …/invitations/{id}` | eyni | |
| BE | `PATCH /api/dashboard/team/members/{userId} {role}` | sahib | |
| BE | `DELETE /api/dashboard/team/members/{userId}` | sahib → hamı; menecer → STAFF; öz id-si → komandadan çıxmaq | sahib çıxa bilməz |
| BE | `GET /api/team/invitations`, `POST …/{id}/accept`, `…/decline` | daxil olmuş istənilən istifadəçi | telefon nömrəsinə görə |
| BE | mobil: eyniləri `/api/mobile/v1/dashboard/team…`, `/api/mobile/v1/team/invitations…` | | `MobileTeamController` |
| WEB | `/dashboard/team` (`TeamView`), `/devet` (`TeamInvitationsView`, SMS keçidi; sessiya tələb edir) | | |
| MOB | `TeamRoute` `/team` (paneldən), `TeamInvitationsRoute` `/team-invitations` (Ayarlar, `TEAM_INVITATION` push) | | |

## 3. Axınlar

**Dəvət:** limit — sahibdən başqa ≤ 10 (aktiv üzvlər + açıq dəvətlər); eyni nömrəyə yeni dəvət köhnəni
ləğv edib əvəz edir; öz nömrəsi → 400; artıq üzv → 409; salon başına gündə ≤ 20 göndərmə. SMS:
`TeamInvitationSms` — "«Salon» sizi komandaya dəvət edir… /devet"; uğursuzluq dəvəti silmir,
`smsSent=false` olur (səbəb loglanır), UI "SMS göndərilmədi" + "Yenidən göndər" göstərir. Nömrənin
hesabı varsa həm də `TEAM_INVITATION` bildirişi. Dəvət 7 gün açıqdır (müddət oxunanda yoxlanır, ayrıca job yoxdur).

**Qəbul:** istifadəçi artıq bir salonun sahibi və ya üzvüdürsə → 409 `team.already_in_other_salon`;
əks halda `dealer_operators` sətri yaranır, `users.role` BUYER → DEALER. Web: sessiya yenilənir və
`/dashboard` açılır; mobil: `session.resume()` və panel.

**Çıxarma / çıxmaq:** sətir `REVOKED`; üzvün öz salonu yoxdursa rolu BUYER-ə qayıdır. İcazə hər sorğuda
DB-dən oxunur — növbəti sorğuda girişi bağlanır. Üzvün yaratdığı elanlar salonda qalır.

## 4. İcazə matrisi (`DealerPermission`, `DealerAccessService`)

| İcazə | Nə | OWNER | MANAGER | STAFF |
|---|---|:-:|:-:|:-:|
| `WORK` | elan yarat/redaktə/irəli çək/satıldı, sorğu cavabı, mərhələ, qeyd, analitika | ✓ | ✓ | ✓ |
| `MANAGE` | elan silmək, toplu əməliyyat, idxal, şablonları idarə, salon profili | ✓ | ✓ | – |
| `TEAM_STAFF` | satıcı dəvət/çıxarma | ✓ | ✓ | – |
| `TEAM_MANAGERS` | menecer dəvət/çıxarma, rol dəyişmə | ✓ | – | – |
| `OWN` | salonu deaktiv etmək | ✓ | – | – |

Tətbiq yerləri: `CarService.deleteCar`, `BulkListingService.apply`, `ListingImportService`,
`DealerInquiryService` (şablon yazıları), `DealerSalonService` (saveDraft/submit/activate = MANAGE,
deactivate = OWN), `TeamService`. Rədd: 403 `dealer.permission_denied`.

**Diler müəyyənləşdirmə (əvvəl → indi):** `DealerRepository.findByUserId` əvvəl yalnız `dealers.user_id`
ilə axtarırdı; indi aktiv üzvlüyü də daxil edir (sessiyadakı `dealerId`, panel, elan yaratma, mobil
gələnlər qutusu, salon kvotası). Yalnız sahibliyə baxan yer: `findOwnedByUserId` (biznes müraciətinin təsdiqi).
**Elan sahibliyi:** `Car.isOwnedBy` əvəzinə `DealerAccessService.canWorkOn` (sahib və ya salonun istənilən üzvü).

## 5. Məlumat modeli (V119)

- `dealer_operators (id, dealer_id FK CASCADE, user_id FK CASCADE, role MANAGER|STAFF, status ACTIVE|REVOKED, invited_by, created_at, revoked_at)`; unikal `(user_id) WHERE status='ACTIVE'`.
- `dealer_invitations (id, dealer_id, phone, role, status PENDING|ACCEPTED|DECLINED|REVOKED, invited_by, sms_sent, expires_at, created_at)`; unikal `(dealer_id, phone) WHERE status='PENDING'`.
- `cars.created_by_user_id`, `inquiry_messages.sent_by_user_id` (null = komandadan əvvəl, yəni sahib).

## 6. Xətalar

`dealer.permission_denied` 403 · `team.limit_reached` 409 · `team.already_member` 409 ·
`team.already_in_other_salon` 409 · `team.invitation_not_found` 404 (yad, olmayan, vaxtı keçmiş) ·
`team.invitation_rate_limit` 429 · `team.member_not_found` 404 · `team.cannot_invite_self` 400.

## 7. Web ↔ mobil

Eyni: komanda siyahısı, dəvət (rol seçimi role görə), rol dəyişmə, çıxarma, çıxmaq, dəvətin qəbulu,
STAFF-da silmə və toplu alətlərin gizlədilməsi, elanda "Yaradan", mesajda cavab verənin adı.

## 8. Təhlükəsizlik

- JWT yalnız şəxsiyyəti daşıyır; rol və üzvlük hər sorğuda DB-dən — çıxarılan üzv token bitməyini gözləmir.
- Dəvət yalnız həmin nömrə ilə OTP-dən keçmiş hesab tərəfindən qəbul edilir (nömrə uyğunluğu).
- Cavab verənin adı (`sentByName`) yalnız salon tərəfinə göndərilir, alıcıya yox.
