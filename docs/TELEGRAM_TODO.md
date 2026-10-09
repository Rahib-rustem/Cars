# Telegram OTP — Tapşırıq siyahısı

> Arxitektura/necə-işləyir üçün bax `docs/TELEGRAM.md`. Bu sənəd yalnız **nə edilməlidir**
> siyahısıdır, ardıcıllıqla.
>
> **Status (2026-08-04):** production-da deploy edilib və `+994708346669` ilə tam uçdan-uca
> yoxlanılıb — `/start` → nömrə paylaşma → hesab (yoxdursa avtomatik yaradılıb) bağlandı →
> real OTP kodu login zamanı Telegram-a çatdı. Funksional olaraq qalan iş yoxdur.
>
> **🔴 Açıq təhlükəsizlik boşluğu (2026-09-18 auditində tapıldı, həll edilməyib):**
> `TelegramWebhookController`-də webhook payload-unun Telegram-dan həqiqətən gəldiyini
> təsdiqləyən heç bir yoxlama (secret token/imza) yoxdur — saxta `contact.userId==from.id`
> payload-u ilə istənilən telefon nömrəsi hücumçunun öz chat ID-sinə bağlana bilər, bu da
> OTP oğurlanmasına/hesab ələ keçirməyə yol aça bilər. Silinmə cəhdi geri qaytarılıb, kök
> səbəb açıq qalır — bax `docs/FULLSTACK_AUDIT_2026-09-18.md` §5.1.

---

## ✅ İstifadəçidən lazım olan (tamamlandı)

- [x] Telegram botu yaradıldı (`@AvtolineOtpBot`)
- [x] Token `.env.local`-a əlavə edildi
- [x] Qərar: lokal test üçün polling (`getUpdates`) istifadə edildi, webhook production üçün saxlanılıb

## ✅ Backend (tamamlandı)

- [x] `V61__user_telegram_chat_id.sql` — `users.telegram_chat_id` sütunu
- [x] `User.java`-ya `telegramChatId` sahəsi
- [x] `TelegramService.java` — `sendMessage`, `sendContactRequest`, `linkChatToPhone`, `normalizePhone`
- [x] `linkChatToPhone` — nömrə ilə hesab yoxdursa, avtomatik `BUYER` hesabı yaradıb bağlayır
      (SMS işləməyən mühitlərdə tamam yeni istifadəçilər üçün yeganə qeydiyyat yoludur)
- [x] `TelegramWebhookController.java` — `POST /api/telegram/webhook` (`/start` + contact linking,
      forward-edilmiş kontakt kartlarına qarşı sender/contact uyğunluq yoxlaması daxil)
- [x] `AccountController`-ə `GET /api/account/telegram/status` (`enabled`/`linked`/`linkUrl`)
- [x] `OtpService.sendOtp()` — Telegram əvvəlcə sınanır (chat_id varsa), sonra SMS-ə keçir
- [x] Config: `application.properties`-ə `app.telegram.bot-token` / `app.telegram.bot-username`
- [x] Testlər: `TelegramServiceTest` (normalizasiya + linking), `TelegramWebhookControllerTest`
      (start/contact/forward-rejection/naməlum-update), tam backend suite yaşıldır

## ✅ Frontend (tamamlandı)

- [x] `/account/profile`-da Telegram kartı — bağlı deyilsə "Bağla" düyməsi, bağlıdırsa status
- [x] Digər tab-dan geri qayıdanda (`focus`) status avtomatik yenilənir
- [x] i18n: `account.telegram.title/hint/connected/connect` (az/en/ru)

## ⚪ Deploy (production-a çıxanda)

- [x] Real domen/HTTPS hazır olduqda `setWebhook` API çağırışı (`docs/TELEGRAM.md` bölmə 3)
- [x] `TELEGRAM_BOT_TOKEN`/`TELEGRAM_BOT_USERNAME` prod env-ə əlavə et
- [x] Prod-da webhook-un işlədiyini real hesabla yenidən yoxla — `+994708346669` ilə
      create-or-link düzəlişindən sonra təsdiqləndi ("✅ Hesabınız təsdiqləndi!")