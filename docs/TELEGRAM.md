# Telegram OTP İnteqrasiyası

> **Yenidən açılıb (2026-11-09, müvəqqəti, owner).**
> - **Əvvəl (2026-10-24 → 2026-11-09):** kanal kodla söndürülü idi (`TELEGRAM_ENABLED` defolt `false`);
>   webhook 404, OTP / şifrə bərpası Telegram-a getmirdi, web keçidi gizli idi.
> - **İndi:** 2026-10-24-dən əvvəlki kimi — `app.telegram.enabled` defolt `true`, token varsa kanal işləyir,
>   mövcud konfiqurasiya (token, bot adı, webhook, `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME`) dəyişmədən
>   kifayətdir; mövcud bağlantılar saxlanılır. Web keçidi yenidən görünür (`PUBLIC_TELEGRAM_ENABLED=true`).
> - **Açıq qalan risk:** `TELEGRAM_WEBHOOK_SECRET` təyin olunmayıbsa webhook çağırışı yoxlamır — saxta
>   update ilə istənilən nömrəni başqa çata bağlamaq mümkündür (açılışda log xəbərdarlığı yazılır).
>   Bağlamaq üçün: EB-də `TELEGRAM_WEBHOOK_SECRET` (`openssl rand -hex 32`) + `setWebhook`-u eyni
>   `secret_token` ilə yenidən çağırın (§3) — bundan sonra açarsız / yanlış açarlı çağırış 401 alır
>   (sabit-zamanlı müqayisə, `TelegramService#isAuthenticWebhook`).
> - **Testlər:** `TelegramWebhookControllerTest` (açar təyin olunanda açarsız / yanlış açar → 401, heç nə
>   bağlanmır; söndürülü → 404), `TelegramServiceTest` (token ilə açıq; açar boşdursa hər çağırış keçir,
>   təyin olunanda dəqiq uyğun gəlməlidir), web `OtpAuthFlow.test.tsx`.

> **Tarixçə — söndürülmüşdü (2026-10-24).** Webhook (`POST /api/telegram/webhook`) Telegram-ın çağırışını
> yoxlamır (`X-Telegram-Bot-Api-Secret-Token` yoxdur) — saxta update ilə istənilən nömrəni
> hücumçunun çatına bağlamaq, sonra onun OTP / şifrə bərpa linklərini almaq mümkün idi.
> - **Əvvəl:** token təyin olunanda kanal aktiv idi; token boş olsa belə webhook kontaktı emal edib
>   nömrəni çata bağlayırdı (lazım gəlsə yeni istifadəçi yaradırdı).
> - **İndi:** `app.telegram.enabled` (`TELEGRAM_ENABLED`, defolt `false`) — söndürülü olanda webhook
>   heç nə oxumadan 404 qaytarır, heç nə bağlanmır, OTP və şifrə bərpası Telegram-a getmir (WhatsApp/SMS-ə
>   keçir), web-də "Telegram ilə əldə edin" keçidi (`PUBLIC_TELEGRAM_ENABLED=false`) və profildəki
>   "Telegram-ı qoş" kartı (`/account/telegram/status` → `enabled:false`) görünmür. Kod saxlanılır.
> - **Yenidən açmazdan əvvəl:** webhook-a gizli açar yoxlaması (`setWebhook` `secret_token` +
>   başlığın müqayisəsi) və mövcud `users.telegram_chat_id` bağlantılarının təmizlənməsi
>   (söndürülməzdən əvvəl saxta bağlanmış ola bilərlər).
> - **Testlər:** `TelegramWebhookControllerTest` (söndürülü → 404, heç nə bağlanmır),
>   `TelegramServiceTest` (defolt söndürülü; təkcə token açmır), web `OtpAuthFlow.test.tsx`.

OTP çatdırılması üçün ikinci kanal: Telegram Bot. Məqsəd — SMS-in (AWS SNS) əvəzinə,
Telegram-ı bağlamış istifadəçilərə OTP-ni pulsuz və sürətli Telegram vasitəsilə göndərmək.
**Müvəqqəti** həll kimi düşünülüb (istifadəçi request-i: "temporarily we will use Send OTP
via a Telegram Bot instead SMS OTP").

Hazırkı vəziyyət üçün bax `docs/AUTH.md` bölmə 8 — yeganə real çatdırılma kanalı AWS SNS SMS-dir,
hazırda lokal mühitdə də deaktivdir (`SMS_ENABLED=false`). *(Köhnəlib, 2026-10-24: artıq
`WhatsAppService` var və konfiqurasiya olunarsa SMS-dən əvvəl OTP göndərir — bax
`docs/flows/auth/FLOW.md` §3.11.)* Əvvəlki qeyd: kodda WhatsApp inteqrasiyası
**yoxdur** — `Dealer`/`SalonProfile` modellərində olan "whatsapp" sahələri sadəcə dilerin əlaqə
məlumatı kimi WhatsApp nömrəsidir, OTP çatdırılması ilə əlaqəsi yoxdur.

---

## 1. Əsas məhdudiyyət: Telegram bot ixtiyari nömrəyə mesaj göndərə bilməz

SMS/SNS-dən fərqli olaraq, Telegram Bot API **istifadəçinin əvvəlcə botla söhbətə başlamasını**
tələb edir (məxfilik siyasəti) — bot heç bir API çağırışı ilə "bu nömrəyə mesaj göndər" edə
bilməz, yalnız artıq `chat_id`-i bilinən istifadəçiyə.

**Seçilmiş həll (istifadəçi ilə qərarlaşdırılıb):** əlaqə-paylaşma (contact-share) axını +
SMS-ə fallback:

```
1. İstifadəçi hesabında "Telegram-ı bağla" düyməsini basır
   → t.me/<BOT_USERNAME>?start=link açılır
2. Bot salamlaşır və "Nömrəni paylaş" düyməsini göstərir (Telegram-ın native
   request_contact düyməsi — yazmaq lazım deyil, bir kliklə)
3. İstifadəçi kliklədikdə Telegram bizim webhook-a normal mesaj kimi göndərir:
   { message: { chat: { id }, contact: { phone_number } } }
4. Backend phone_number-i normallaşdırır (+994...) və users.telegram_chat_id-ni yeniləyir
5. Bundan sonra: OTP göndəriləndə — əgər user.telegramChatId varsa, əvvəlcə Telegram
   Bot API (sendMessage) sınanılır; uğursuz olarsa VƏ ya chat_id yoxdursa, SMS-ə fallback
```

Heç bir user kilidlənmir — Telegram bağlamayan istifadəçilər eynən indiki kimi SMS alır
(SMS_ENABLED aktiv olduğu mühitlərdə).

**Qeyd — hesab avtomatik yaradılır:** 4-cü addımda, əgər paylaşılan nömrə ilə heç bir hesab
yoxdursa, `TelegramService#linkChatToPhone` `OtpService#verifyOtp`-un "ilk təsdiqlənmiş əlaqə
hesabı yaradır" konvensiyasını təkrarlayaraq yeni `BUYER` hesabı yaradır (`phoneVerified=true`)
və ona bağlanır — yalnız MÖVCUD hesabı bağlamaqla məhdudlaşmır. Bu, production-da SMS
işləmədiyi müddətdə tamam yeni istifadəçilərin də qeydiyyatdan keçə bilməsi üçün vacibdir.

---

## 2. Data modeli

```sql
-- V61__user_telegram_chat_id.sql
ALTER TABLE users ADD COLUMN telegram_chat_id VARCHAR(64) NULL;
CREATE UNIQUE INDEX uq_users_telegram_chat_id ON users (telegram_chat_id) WHERE telegram_chat_id IS NOT NULL;
```

`telegram_chat_id` — Telegram-ın verdiyi ədədi chat ID (string kimi saxlanılır, Telegram
API-də həm ədəd, həm sətir kimi qəbul edilir). Unikal, çünki bir Telegram chat yalnız bir
istifadəçiyə bağlana bilər (əks halda kimin OTP-si hara gedəcəyi qarışar).

---

## 3. Backend komponentləri

| Fayl | Rolu |
|---|---|
| `TelegramService.java` | Bot API-yə `sendMessage` çağırışı (sadə `HttpClient`, əlavə kitabxana lazım deyil) |
| `TelegramWebhookController.java` | `POST /api/telegram/webhook` — Telegram-dan gələn update-ləri qəbul edir (`/start`, contact paylaşımı) |
| `OtpService.sendSms()` → `sendOtp()` | Əvvəlcə Telegram (chat_id varsa) sınanılır, sonra SMS-ə fallback |
| `User.telegramChatId` | Yeni sahə |
| `AccountController` | `POST /api/account/telegram/link-token` — "Telegram-ı bağla" düyməsi üçün deep-link URL-i qaytarır |

### Konfiqurasiya (`.env.local` / `application.properties`)

```
TELEGRAM_BOT_TOKEN=<BotFather-dan alınan token>
TELEGRAM_BOT_USERNAME=<bot-un @username-i, "@" olmadan>
app.telegram.enabled=${TELEGRAM_BOT_TOKEN:+true}
```

### Webhook qeydiyyatı (bir dəfəlik, hər mühit üçün)

Telegram bota "update-ləri bura göndər" deyilməlidir — bu API çağırışı ilə edilir, kodda deyil:

```bash
curl -X POST "https://api.telegram.org/bot<TOKEN>/setWebhook" \
  -d "url=https://<sizin-domain>/api/telegram/webhook" \
  -d "secret_token=<TELEGRAM_WEBHOOK_SECRET ilə eyni dəyər>"
```

`secret_token` tövsiyə olunur (2026-11-09-dan dəstəklənir): `TELEGRAM_WEBHOOK_SECRET` təyin olunanda
Telegram onu hər çağırışda `X-Telegram-Bot-Api-Secret-Token` başlığında qaytarır, backend bu başlıq
olmayan / uyğun gəlməyən çağırışı 401 ilə rədd edir. Əvvəl EB-də dəyişəni, sonra `setWebhook`-u eyni
dəyərlə çağırın (tərs ardıcıllıqda, ya da açar dəyişəndə yenidən çağırılmasa, update-lər 401 alır).

Lokal dev-də webhook mümkün deyil (Telegram sizin `localhost`-a çata bilməz) — ya `ngrok`
kimi tunel lazımdır, ya da lokal test zamanı polling (`getUpdates`) rejimi.

---

## 4. Frontend

- Hesab / şəxsi məlumatlar səhifəsində "Telegram-ı bağla" düyməsi (bağlı deyilsə) və ya
  "Telegram bağlıdır ✓" statusu.
- Düymə backend-dən `t.me/<bot>?start=<token>` linkini alır və yeni tab-da açır.
- OTP göndərmə axınının özü **dəyişmir** — istifadəçi hələ də telefon nömrəsi daxil edir,
  hansı kanaldan getdiyini bilməsinə ehtiyac yoxdur (arxa planda avtomatik seçilir).

---

## 5. Test strategiyası

- `OtpServiceTest`: `telegramChatId` mövcud olan user üçün Telegram cəhd edildiyini,
  uğursuz olduqda SMS-ə fallback etdiyini yoxlayan test.
- `TelegramWebhookControllerTest`: contact paylaşımı update-i göndərilib, düzgün user-in
  `telegram_chat_id`-nin yeniləndiyini yoxlayan test (telefon formatı normallaşdırma daxil).
- Real Telegram API çağırışı test-lərdə edilmir — `TelegramService` mock/stub edilir.

---

## 6. Geriyə uyğunluq / geri qaytarma

Bu tam əlavə bir kanaldır, mövcud SMS axınını dəyişmir — `app.telegram.enabled=false`
(və ya `TELEGRAM_BOT_TOKEN` boş) olduqda sistem tam əvvəlki kimi işləyir, heç bir kod
dəyişikliyi lazım deyil. Söndürmək = env variable-ı silmək.
