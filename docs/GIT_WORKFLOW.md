# Git Workflow

## Branch-lər

| Branch | Məqsəd | Canlı mühit |
|---|---|---|
| `main` | Prod-a bağlıdır | Öz serverimiz (`docs/DEPLOY_OVH.md`); avtomatik deploy qurulandan sonra hər push canlı sayta gedir |
| `dev` | İnteqrasiya branch-ı — bir neçə feature-ı `main`-a köçürmədən əvvəl birləşdirmək üçün | **Hələ yoxdur** — sadəcə git-də integration branch-ıdır, ayrıca deploy olunmuş server yoxdur (gələcəkdə əlavə oluna bilər) |
| feature/`codex-*` və s. | Konkret bir iş üçün lokal/işçi branch | — |

## Axın

1. Hər iş öz feature branch-ında görülür (`main`-dan və ya `dev`-dən pull edilib başlanır).
2. Feature branch hazır olanda **`dev`-ə merge edilir — amma yalnız istifadəçidən soruşduqdan sonra**. Heç vaxt özbaşına merge edilmir.
3. `dev` prod-a çıxarılmağa hazır olanda, `dev` `main`-a merge edilir (bu da əvvəlcə soruşulur). `main`-a hər dəyişiklik faktiki olaraq prod-u təsir edir (indi başqa mühit yoxdur).

## Vacib qeydlər

- **`dev` və `main` branch-larında birbaşa kod və ya sənəd dəyişikliyi etmək qəti qadağandır.** Hər işə başlamazdan əvvəl aktiv branch yoxlanılmalı; aktiv branch `dev` və ya `main` olarsa, ilk dəyişiklikdən əvvəl həmin branch-dan ayrıca lokal feature branch açılmalıdır.
- **Heç bir merge (nə `dev`-ə, nə `main`-a) istifadəçinin təsdiqi olmadan edilmir** — bu, standing qaydadır, hər dəfə xatırlanmalıdır.
- Hazırda `dev` üçün ayrıca deploy olunmuş server/mühit YOXDUR — bu, yalnız git-səviyyəli inteqrasiya addımıdır. Əgər gələcəkdə real dev server qurulsa, bu sənəd yenilənməlidir.
- `main`-a push/merge edən zaman `.husky/pre-push` avtomatik tam monorepo type-check + backend test suite-i işə salır (Testcontainers ilə, bir neçə dəqiqə çəkə bilər) — bu, hook-u bypass etmədən gözlənilməlidir.
