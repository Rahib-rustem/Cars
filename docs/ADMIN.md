# Admin — İcazələr, Rollar, Moderasiya Növbəsi, İstifadəçi İdarəsi, Statistika

> Kodla doğrulanıb: `backend/src/main/java/com/cars/admin/`, `AdminPermissionServiceTest`,
> `AdminModerationServiceTest`, `AuthFlowIntegrationTest` (bootstrap), frontend
> `apps/admin/src/shared/components/PermissionGate.tsx`. Dealer/Salon/İdxalçı-spesifik admin
> səthləri (`/admin/dealers/*`) burada TƏKRARLANMIR — bax [`DEALERS.md`](./DEALERS.md) §7-8.
> Elan üzərindəki AI moderasiya pipeline-ının özü üçün bax [`LISTINGS.md`](./LISTINGS.md) §4 və
> [`AI.md`](./AI.md).

---

## 1. İcazə sistemi (Permission)

**Model:** `AdminPermission` (açar+təsvir) ↔ `AdminRole` — **çox-çoxa** (`admin_role_permissions`
join cədvəli, EAGER yüklənir). Rol sərbəst yaradıla/dəyişdirilə bilər (Super Admin rolu — id `1`
— istisnadır, bax §2).

**Yoxlama (`PermissionAspect`, AOP, `@RequirePermission("...")` annotasiyasında)**:
1. Cari `User` `SecurityContext`-dən oxunur, yoxdursa `401`.
2. `AdminPermissionService.isSuperAdmin(userId)` → **hər şeyə icazə**, digər yoxlamalar keçilir.
3. Əks halda `getPermissions(user)` (rolun icazə açarları) daxilində tələb olunan açar axtarılır —
   yoxdursa `403`.

**`hasPermissionKey` uyğunluq qaydaları**: (1) dəqiq uyğunluq və ya `"*"` → true; (2) **köhnə
uyğunluq**: `permissionKey`-in modulu (`.` -dən əvvəlki hissə) üçün `{module}.manage` varsa VƏ
əməliyyat `read/create/update/write/delete`-dən biridirsə → true. Bu, `V7` miqrasiyasının
yaratdığı, `V10`-un sonradan sıxışdırdığı köhnə `.manage` açarları üçün geriyə-uyğunluq saxlayır.

**Tam icazə kataloqu** (kodda `@RequirePermission` axtarışı ilə tapılıb):

`admin_users.manage` · `ai.manage`/`ai.read` · `cars.create/read/update/delete` ·
`content.manage`/`content.read` · `dealers.create/read/update/delete` ·
`moderation.read`/`moderation.update` · `roles.manage` · `settings.manage` ·
`users.create/read/update/delete` · `vehicle_catalog.create/read/update/delete` ·
(əl ilə yoxlanılan, annotasiyasız) `statistics.read` / `dashboard.read` — `/stats` üçün bu ikidən
biri kifayətdir.

**Frontend güzgüsü:** `apps/admin/src/shared/utils/hasPermissionKey.ts` — backend məntiqinin
sətir-sətir JS köçürməsi (şərhdə açıq yazılıb: "Match backend AdminPermissionService"). UI
`PermissionGate.tsx` superadmin-bypass + tək/massiv icazə uyğunluğunu təkrarlayır.
`selectPermissions` selector-u sabit `EMPTY_PERMISSIONS` massivi qaytarır (Redux memoizasiya
bug-ı — bax `TESTING.md` — **artıq düzəldilib**, hazırkı kodda təsdiqlənib).

---

## 2. Manual moderasiya növbəsi

*(Elan üzərindəki AI pipeline-ı üçün bax `LISTINGS.md` §4 — bura yalnız insan/admin əməliyyatları
daxildir.)*

| Əməliyyat | Endpoint | İcazə | Nəticə |
|---|---|---|---|
| Növbəni gör | `GET /api/admin/moderation/queue` | `moderation.read` | `PENDING_REVIEW` elanlar |
| Say | `GET /api/admin/moderation/count` | `moderation.read` | Gözləyən say |
| Təsdiqlə | `PATCH /api/admin/cars/{id}/approve` | `moderation.update` | → `ACTIVE`, rədd səbəbi silinir |
| Rədd et | `PATCH /api/admin/cars/{id}/reject` (`{reason}` **məcburi**) | `moderation.update` | → `REJECTED` |
| Arxivləşdir | `PATCH /api/admin/cars/{id}/archive` | `cars.update` | → `ARCHIVED` |
| Sil | `DELETE /api/admin/cars/{id}` | `cars.delete` | Hard delete |
| Toplu arxivləşdir | `POST /api/admin/cars/bulk/archive` | `cars.update` | ID siyahısı |
| Toplu sil | `POST /api/admin/cars/bulk/delete` | `cars.delete` | ID siyahısı |

**Rədd səbəbi məcburidir** (`@NotBlank @Size(max=500)`) — boş göndərilsə 400 ilə rədd olunur.

**Audit izi:** həm təsdiq, həm rədd `ai_moderation_events`-ə `stage=ADMIN` sətri yazır
(`provider="admin"`). **Strike qaydası:** admin rəddi yalnız o halda "sui-istifadə güc-vurğusu"
sayılır ki, ondan ƏVVƏLKİ AI hadisəsi eyni "abuse" kateqoriyalı kod təklif etmiş olsun
(`latestAiReasonCodes`) — sadə admin rəddi (AI heç nə deməyibsə) heç vaxt strike saymır. Toplu
əməliyyatlarda approve/reject üçün ayrıca bulk endpoint YOXDUR — yalnız archive/delete toplu
dəstəklənir.

**Axtarış/filtr** (`AdminSpecifications.cars`): status (dəqiq) + sərbəst mətn (make/model/yer/
VIN/dealer adı üzrə case-insensitive LIKE, OR-birləşmiş). Sıralama: `dealerName` açarı
`dealer.companyName`-a map olunur (`AdminPageUtils.remapSort`).

---

## 3. Rollar

`AdminRoleService` — hər metod `roles.manage` tələb edir. Rollar **sərbəst yaradılıb/silinə
bilər**, tək istisna — id `1` (**Super Admin**, sabit kod ilə qorunur, DB bayrağı yox):

- Yenidən adlandırıla bilməz (`ROLE_CANNOT_RENAME_SUPER`), icazələri dəyişdirilə bilməz
  (`ROLE_CANNOT_MODIFY_SUPER`), silinə bilməz (`ROLE_CANNOT_DELETE_SUPER`).
- Silinərkən rola bağlı adminlər varsa `reassignRoleId` məcburidir; yeni rol Super Admin ola
  bilməz, köçürülən adminlərdən biri özü super admin-dirsə əməliyyat tam bloklanır.

**Seed (V7):** `Super Admin` (id 1, hər şey), `Moderator` (id 2), `Viewer` (id 3, yalnız oxuma).

---

## 4. Admin/staff idarəsi

`AdminStaffService` — hər metod `admin_users.manage` tələb edir.

- **Yaratma** (`POST /admin-users/with-role`): email unikallığı yoxlanılır, **Super Admin rolu bu
  yolla təyin edilə bilməz** (yeni super admin yalnız bootstrap ilə yaranır, bax aşağı).
- **Yeniləmə/silmə**: hədəf super admin-dirsə rolu dəyişdirmək (`STAFF_CANNOT_CHANGE_SUPER`),
  söndürmək (`STAFF_CANNOT_DISABLE_SUPER`) və ya silmək (`STAFF_CANNOT_DELETE_SUPER`) — hamısı
  bloklanır.

### İlk admin bootstrap-ı (`AuthService.adminRegister`, `com.cars.auth`-da)

1. Postgres advisory lock (`pg_advisory_xact_lock`) — paralel bootstrap cəhdlərini sıralayır.
2. **Bir dənə belə `AdminProfile` sətri varsa qapı əbədilik bağlıdır**
   (`AUTH_ADMIN_BOOTSTRAP_CLOSED`) — kim yaratdığından asılı olmayaraq.
3. `prod` profilində əlavə olaraq `app.admin.bootstrap-secret` konfiqurasiya olunmalıdır.
4. İlk `AdminProfile` `superAdmin=true` və Super Admin roluna (sabit id 1) bağlı yaradılır.

`AuthFlowIntegrationTest.adminBootstrap_closedOnceAnAdminExists` bunu təsdiqləyir: bir dəfə
uğurlu bootstrap-dan sonra ikinci cəhd həmişə `AUTH_ADMIN_BOOTSTRAP_CLOSED` alır.

---

## 5. `AdminMeController` (`/api/admin/me`)

İcazə-annotasiyasız (yalnız `hasRole('ADMIN')`), hər admin öz məlumatını çəkə bilər:
`GET /is-admin`, `GET /is-super-admin`, `GET /permissions` (super admin üçün `["*"]` qaytarır).

---

## 6. Ümumi istifadəçi idarəsi (dealer-spesifik DEYİL)

`/api/admin/users/*` — `ADMIN` rollu istifadəçiləri **xaric edir** (onlar yalnız §4-dəki
`/admin-users` yolu ilə idarə olunur):

| Metod | Path | İcazə | Qeyd |
|---|---|---|---|
| GET | `/users` | `users.read` | |
| GET | `/users/{id}` | `users.read` | |
| POST | `/users` | `users.create` | `role=ADMIN` rədd edilir; `DEALER` seçilsə avtomatik `Dealer` sətri yaradılır |
| PUT | `/users/{id}` | `users.update` | Admin roluna keçid/çıxış bloklanır; DEALER↔BUYER keçidi `Dealer` profilini yaradır/silir |
| DELETE | `/users/{id}` | `users.delete` | `userDataDeletionService.purgeUserData` çağırır (bax `ACCOUNT.md`) |
| PATCH | `/users/{id}/enable` | `users.update` | Sui-istifadə `disabled` bayrağını da təmizləyir |
| PATCH | `/users/{id}/disable` | `users.update` | Bütün refresh token-ləri ləğv edir |

---

## 7. Statistika

`GET /api/admin/stats` — icazə annotasiya ilə yox, **əl ilə** yoxlanılır:
`statistics.read` VƏ YA `dashboard.read` kifayətdir. Qaytarır: `totalListings`,
`pendingModeration`, `activeListings`, `totalDealers`, `verifiedDealers`, `totalUsers`,
son 12 ay üzrə `monthlyListings`/`monthlyDealers`, `fuelTypeDistribution`.

Frontend: `apps/admin/src/modules/statistics/views/StatisticsView.tsx`.

---

## 8. REST API — tam cədvəl

`AdminController` (`/api/admin`), `AdminMeController` (`/api/admin/me`),
`AdminPermissionController` (`/api/admin/permissions`), `AdminRoleController`
(`/api/admin/roles`), `AdminStaffController` (`/api/admin/admin-users`) — hamısı sinif
səviyyəsində `hasRole('ADMIN')`.

| Sahə | Endpoint-lər | Bax |
|---|---|---|
| Elan CRUD + moderasiya | `/cars*`, `/moderation/*` | §2 yuxarıda |
| Dealer/Salon/İdxalçı | `/dealers*`, `/importer-applications*`, `/dealer-brand-authorizations*`, `/verification-requests*`, `/salon-reviews*` | `DEALERS.md` §8 |
| İstifadəçilər | `/users*` | §6 yuxarıda |
| Statistika | `/stats` | §7 yuxarıda |
| Öz profili | `/me/*` | §5 yuxarıda |
| İcazə kataloqu | `GET /permissions`, `POST /permissions/batch` | §1 yuxarıda |
| Rollar | `/roles*` | §3 yuxarıda |
| Admin/staff | `/admin-users*` | §4 yuxarıda |

---

## 9. Test örtüyü

| Test | Nəyi sübut edir |
|---|---|
| `AdminModerationServiceTest` | Approve/reject/archive/delete keçidləri, məcburi rədd səbəbi, audit sətri, AI-təsdiqli strike qaydası, re-enable-in `disabled` bayrağını təmizləməsi |
| `AdminPermissionServiceTest` | `hasPermissionKey`: dəqiq uyğunluq, `.manage`→CRUD, wildcard `*`, əlaqəsiz icazənin rədd edilməsi |
| `AuthFlowIntegrationTest` (bootstrap hissəsi) | İlk admin bootstrap qapısının bir dəfədən sonra bağlanması |
| `PermissionGate.test.tsx` (frontend) | Superadmin bypass, tək/massiv icazə uyğunluğu, giriş olmadıqda rədd |

**Test olunmayan:** `AdminRoleService`, `AdminStaffService`, `AdminMeController`, `/stats`
endpoint-i üçün ayrıca backend test tapılmadı.
