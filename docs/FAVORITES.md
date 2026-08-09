# Favorites — Sevimlilər

> Kodla doğrulanıb: `backend/src/main/java/com/cars/favorite/`, Flyway `V14__favorites.sql`,
> frontend `apps/public/src/shared/contexts/FavoritesContext.tsx`,
> `apps/public/src/modules/favorites/`, e2e `apps/e2e/tests/public/favorites.spec.ts`.

---

## 1. Data modeli

**`favorites`** (`V14__favorites.sql`): `id`, `user_id` → `users(id)` CASCADE, `car_id` →
`cars(id)` CASCADE, `created_at`. Unikal `(user_id, car_id)` — eyni elanı iki dəfə əlavə etmək
mümkün deyil.

`FavoriteService.MAX_FAVORITES = 50` — server-side limit. Aşılsa `FAVORITES_LIMIT_REACHED` (409).
Mövcud olmayanı silmək cəhdi `FAVORITE_NOT_FOUND` (404).

---

## 2. REST API

Bütün endpoint-lər **yalnız login olmuş istifadəçi üçündür** — backend-də anonim favorite YOXDUR:

| Metod | Path | Təyinat |
|---|---|---|
| GET | `/api/account/favorites` | Sevimli elanların səhifələnmiş siyahısı (telefon maskalanmış) |
| GET | `/api/account/favorites/ids` | Yalnız ID-lər |
| GET | `/api/cars/{carId}/favorites/status` | `{favorited: bool}` |
| POST | `/api/cars/{carId}/favorites` | Əlavə et (idempotent — artıq varsa xəta vermir) |
| DELETE | `/api/cars/{carId}/favorites` | Sil |

---

## 3. Anonim (giriş olmadan) rejim — vacib fərq

**Anonim istifadəçi üçün heç bir backend çağırışı olmur.** `FavoritesContext.tsx`-də iki rejim var:

- **`mode='local'`** (giriş yoxdursa): `localFavoritesStorage` (`localStorage`, açar
  `cars_favorites_local`, limit 50) — tam client-side, backend-siz.
- **`mode='server'`** (giriş varsa): real backend çağırışları.

**Giriş edən kimi sinxronizasiya:** `FavoritesContext` istifadəçinin `justLoggedIn` olduğunu aşkarlayır
(əvvəllər `false`, indi `true`), `mergeLocalFavoritesToServer()` çağırır — local saxlanılan hər
ID-ni bir-bir `POST`-la göndərir, limit dolarsa dayanır, sonra `localStorage`-ı təmizləyir (neçəsi
sinxronlaşsa da). Uğurlu say varsa toast göstərilir (`favorites.synced`).

Bu, `docs/TESTING.md`-də qeyd olunan "FavoritesContext-in local rejimi" faktının tam təsdiqidir.

---

## 4. Test örtüyü

- **E2E** (`tests/public/favorites.spec.ts`): anonim ziyarətçi elanı sevimliyə əlavə edir, **səhifəni
  yeniləyir**, vəziyyətin qorunduğunu təsdiqləyir — yəni `localStorage` persistensiyasını sınayır,
  sadəcə React state-ini yox.
- **Backend: SIFIR test.** `FavoriteService`/`FavoriteController`/`FavoriteRepository` üçün heç bir
  unit/integration test yoxdur (`find backend/src/test -iname "*favorite*"` → boş). Bu, "hər flow
  dərin test olunmalıdır" standing qaydasına görə açıq boşluqdur (bax `docs/MASTER.md` §15.4-ə
  əlavə olunub).
