# Prod Readiness — Açıq Tapşırıqlar

> Bu sənəd 2026-07-30 tarixli audit zamanı üzə çıxan, hələ sizin tərəfdən edilməli olan işləri
> qeyd edir. Kod tərəfi (bu repoda edilə bilən hər şey) artıq commit edilib — qalanlar AWS
> konsolu / real mühit tərəfindən sizin əlinizlə ediləcək addımlardır.

---

## 🔴 Təcili — növbəti deploy-dan əvvəl/zamanı

- [ ] **Production secrets-i əvəzləyin** (AWS Console → Elastic Beanstalk → environment →
  Configuration → Software → Environment properties):
  - `JWT_SECRET`
  - `ADMIN_BOOTSTRAP_SECRET`
  - `REVALIDATE_SECRET`
  - Güclü, təsadüfi dəyərlər lazımdırsa: `openssl rand -base64 48` (JWT) / `openssl rand -base64 32` (digərləri).
    Bu sessiyada artıq nümunə dəyərlər generasiya edilib (chat tarixçəsində) — istəsəniz onları
    istifadə edin, YALNIZ bu üçü üçün, başqa heç yerdə istifadə olunmayıblar.
  - Dəyişiklikdən sonra environment-i restart edin ki, tətbiq olunsun.

- [ ] **Bu sessiyanın commit-lərini production-a deploy edin.** Xüsusilə vacib olan:
  `V55__fix_deprecated_gemini_model_default.sql` — bu, real Gemini API-də təsdiqlənmiş bir bug-ı
  düzəldir (`gemini-2.5-flash` artıq mövcud deyil, elanlar AI-dan keçmədən birbaşa manual review-a
  düşürdü). Deploy olunmayınca bu düzəliş production-da tətbiq olunmayacaq.

- [ ] **Local `.env.local`-də `JWT_SECRET`-i əvəzləyin** — hazırkı dəyər 18 simvoldur, HS256 üçün
  tövsiyə olunan minimumdan (32+ bayt) qısadır. Yalnız local mühitə aiddir, amma asanlıqla düzəlir.

---

## 🟡 Qərar tələb edir (kod hazırdır, sadəcə sizin seçiminiz lazımdır)

- [ ] **Frontend error monitoring (Sentry və ya bənzəri).** Backend artıq bütün gözlənilməz
  xətaları log-a yazır; frontend-də heç nə yoxdur. Servis seçib hesab yaradın, DSN-i verin —
  inteqrasiyanı kodda edərəm.

- [ ] **Backend-i 2+ instance-a genişləndirməzdən əvvəl:** `REDIS_ENABLED=true` edin və real Redis
  (məsələn AWS ElastiCache) qoşun. Rate-limiting və WebSocket bildiriş fan-out kodu artıq tam
  hazırdır (`RedisNotificationRelayTest` ilə real Redis-lə təsdiqlənib) — sadəcə flag açılmalı və
  Redis instance-ı olmalıdır. Tək instance-da qalırsınızsa, bu maddəyə hələ ehtiyac yoxdur.

---

## 🟢 AWS infrastruktur — icra statusu bilinmir

`docs/AWS.md` planlaşdırma sənədidir, icra checklist-i deyil (bütün item-lər `[ ]` işarəlidir).
Mən AWS konsolunuza çatışım yoxdur, ona görə bunların hansının artıq edildiyini bilmirəm:

- [ ] RDS (avtomatik backup, 7 gün retention) qurulub və işləyirmi?
- [ ] S3 + CloudFront media üçün qurulub və işləyirmi?
- [ ] Route 53 + ACM (domen + SSL) qurulub və işləyirmi?
- [ ] CloudWatch log/alarm-lar qurulub, ən azından "5XX Errors" alarmı?
- [ ] Secrets Manager istifadə olunurmu, yoxsa açıq env variable kimidir?

Konkret suallara cavab versəniz, hansının hələ lazım olduğunu dəqiqləşdirə bilərik.

---

## ⚪ Aşağı prioritet / indi lazım deyil (razılaşdıq, xatırlatma üçün)

- [ ] `ORDER_LISTINGS_ENABLED=false` — sifarişlə elan axını test edilməyib, açmazdan əvvəl
  yoxlanmalıdır. Hazırda deaktivdir, problem yoxdur.
- [ ] Dealer-spesifik axınların (biznes müraciəti, salon setup, brend icazələri) avtomatik test
  örtüyü yoxdur — proses hələ aktiv olmadığı üçün indi lazım deyil.

---

## ✅ Bu sessiyada edilib (arayış üçün)

- `/actuator/health` endpoint (EB health check üçün)
- WebSocket bildirişləri — Redis ilə cross-instance fan-out
- `GET /api/account/summary` 500 bug-ı (2 zəncirlənmiş backend bug)
- Gemini AI moderasiya bug-ı (V55 migration, real API ilə təsdiqlənib)
- Error boundary səhifələri (404, 500 — dev/prod fərqli davranış)
- CarIcon, header sürüşməsi, filter UX düzəlişləri
