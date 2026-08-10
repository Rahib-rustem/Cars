# Prod Readiness — Açıq Tapşırıqlar

> 2026-07-30 audit-dən bəri davam edən sənəd. Kod tərəfi (bu repoda edilə bilən hər şey) commit
> edilib — qalanlar AWS konsolu / real mühit tərəfindən sizin əlinizlə ediləcək addımlar, yoxsa
> hələ bitməmiş qərar/kod işləridir (aşağıda hansı olduğu qeyd edilib).

---

## 🔴 Açıq — sizin qərarınız/əlinizlə

- [ ] **SMS provider seçimi.** Status: seçilməyib (bax `docs/NOTIFICATIONS.md` §5). AWS SNS
  hazırda OTP üçün işlədilir, amma AZ üçün rəsmi dəstəyi sənədləşməyib — **prod-a əsl trafik
  buraxmadan əvvəl real nömrələrə test göndərişi lazımdır**. Namizədlər: Messaggio (ən ucuz,
  Bakcell/Nar ~€0.12), Vonage, D7 Networks, EasySendSMS.

- [ ] **ZeptoMail domeni doğrulanmayıb.** Kod tərəfi tamamlandı (SES-dən ZeptoMail-ə keçid,
  bax `docs/NOTIFICATIONS.md` §6) — `ZEPTOMAIL_TOKEN` boş qaldığı müddətcə email göndərilmir,
  dev-dəki kimi log-a yazılır, sistem sınmır. ZeptoMail hesabı/domeni doğrulanıb token EB-yə
  qoyulanda faktiki göndəriş başlayacaq.

- [ ] **Email verifikasiya axını yoxdur.** `User.emailVerified` DB-də var, amma onu `true`
  edən heç bir axın (göndər+təsdiqlə) tikilməyib — bax `docs/NOTIFICATIONS.md` §4.1 üçün tam
  dizayn (6 rəqəmli kod, mövcud OTP pattern-i ilə eyni).

- [ ] **Local `.env.local`-də `JWT_SECRET`-i əvəzləyin** — hazırkı dəyər qısadır (HS256 üçün
  tövsiyə olunan minimumdan az). Yalnız local mühitə aiddir.

---

## 🟡 Qərar tələb edir (kod hazırdır, sadəcə sizin seçiminiz lazımdır)

- [ ] **Frontend error monitoring (Sentry və ya bənzəri).** Backend bütün gözlənilməz xətaları
  log-a yazır; frontend-də heç nə yoxdur. Servis seçib hesab yaradın, DSN-i verin.

- [ ] **Backend-i 2+ instance-a genişləndirməzdən əvvəl:** `REDIS_ENABLED=true` edin və real
  Redis (AWS ElastiCache) qoşun. Rate-limiting və WebSocket fan-out kodu artıq hazırdır
  (`RedisNotificationRelayTest` ilə təsdiqlənib) — tək instance-da qalırsınızsa, lazım deyil.

- [ ] **S3 bucket adının dəyişdirilməsi** (`cars-media-dev` → `cars-media-prod`) — razılaşdıq,
  təxirə salınıb. İstənilən vaxt, sakit vaxtda: yeni bucket, `aws s3 sync` ilə köçürmə,
  CloudFront origin-i yeniləmək, sonra `AWS_S3_BUCKET` env dəyişəni.

- [ ] **EB deploy gözləyir — backend audit düzəlişləri.** Kod commit + push edilib
  (`5601c12` MediaService error-kod bölünməsi, `8e5e0b9` vehicle catalog cache Redis fan-out),
  228→234 test yaşıl, amma EB-yə hələ deploy edilməyib. `mvn clean package -DskipTests` +
  EB Console → "Upload and deploy". Təxirə salınıb, siz hazır olanda.

---

## 🟢 AWS infrastruktur — icra statusu

- [x] ~~Route 53 + ACM (domen + SSL)~~ — `avtoline.az` Route53-dədir, `media.avtoline.az` üçün
  ACM sertifikatı + CloudFront alternate domain qurulub, işləyir.
- [x] ~~S3 + CloudFront media üçün~~ — CloudFront (`d3tw27p17am0kc.cloudfront.net`) S3-ün
  qabağındadır, `media.avtoline.az` ilə tam işləkdir. Mövcud data (car_media, dealers) V56
  migration ilə köçürülüb.
- [x] ~~Amplify domain (public + admin)~~ — `avtoline.az`/`www` public app-a bağlanıb.
- [ ] Admin app üçün `admin.avtoline.az` bağlanıbmı? (addımlar verilmişdi, təsdiq gözlənilir)
- [ ] Admin panel məhdudlaşdırılması (Access control / WAF) — tövsiyə edilmişdi, statusu bilinmir
- [ ] RDS avtomatik backup (7 gün retention) aktivdirmi?
- [ ] CloudWatch log/alarm-lar qurulub, ən azından "5XX Errors" alarmı?
- [ ] Secrets Manager istifadə olunurmu, yoxsa açıq env variable kimidir?

---

## ⚪ Aşağı prioritet / indi lazım deyil (razılaşdıq, xatırlatma üçün)

- [x] ~~`ORDER_LISTINGS_ENABLED=false`~~ — biznes qərarı ilə aktivləşdirilir (2026-08-10).
  Avtosalon İDXALÇI ilə tam simmetrikdir: biznes müraciətində (istəyə bağlı, İdxalçı üçün isə
  məcburi) marka seçir, admin müraciəti təsdiqləyəndə seçilmiş markalar üçün avtomatik
  `ORDER_LISTING` icazəsi yaranır. Elan yaradarkən "Sifarişlə" checkbox-u YALNIZ təsdiqlənmiş
  markalar üçün görünür (marka səviyyəsində, model səviyyəsində yox — geniş müzakirədən sonra
  qərar). Backend env-də `ORDER_LISTINGS_ENABLED=true` qoyulmalıdır (`PUBLIC_ORDER_LISTINGS_ENABLED`
  frontend flag-ı artıq `true`-dur, 2026-08-09-dan).
- [ ] Dealer-spesifik axınların avtomatik test örtüyü yoxdur — proses hələ aktiv olmadığı üçün
  indi lazım deyil.
- [ ] `NotificationService.carApproved()`/`carRejected()`-ə email trigger əlavə et (yalnız
  `emailVerified=true` olanlara) — email verifikasiya axını bitəndən sonra mənalıdır.
- [ ] `EmailService`-i tək `sendPasswordResetEmail`-dən generic `send(templateKey, to, vars)`
  formasına keçir.

---

## ✅ Edilib (arayış üçün)

- `/actuator/health` + `/actuator/info` (EB health check + "canlıda hansı commit var" sualı)
- WebSocket bildirişləri — Redis ilə cross-instance fan-out
- `GET /api/account/summary` 500 bug-ı (2 zəncirlənmiş backend bug)
- Gemini AI moderasiya bug-ı (V55 migration, real API ilə təsdiqlənib)
- Error boundary səhifələri (404, 500 — dev/prod fərqli davranış)
- Media CDN: `media.avtoline.az` (Route53 + ACM + CloudFront), backend + frontend CSP
  düzəlişi, mövcud data-nın köçürülməsi (V56)
- Mobil: 2 sütunlu elan grid-i, kart ikonlarının ölçüsü
- Email: SES → Zoho ZeptoMail keçidi (kod tərəfi — bax yuxarı, token hələ qoyulmayıb)
- Admin login: email xatırlama + şifrə göstər/gizlət
