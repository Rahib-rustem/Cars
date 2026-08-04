# Telegram OTP — Tapşırıq siyahısı

> Arxitektura/necə-işləyir üçün bax `docs/TELEGRAM.md`. Bu sənəd yalnız **nə edilməlidir**
> siyahısıdır, ardıcıllıqla.
>
> **Status (2026-08-04):** lokal olaraq tam işləyir və real Telegram hesabı ilə uçdan-uca
> yoxlanılıb — bot yaradıldı, `/start` → nömrə paylaşma → hesab bağlandı → real OTP kodu
> Telegram-a çatdı. Qalan yeganə iş production deploy-udur (aşağıda ⚪).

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
- [ ] Prod-da webhook-un işlədiyini real hesabla yenidən yoxla (lokal polling testi prod
      webhook-un düzgün konfiqurasiya olunacağına zəmanət vermir — URL/HTTPS sertifikatı
      ayrıca yoxlanmalıdır) — create-or-link düzəlişi deploy edildikdən sonra
      `+994708346669` ilə yenidən yoxlanılmalıdır