# Inquiry — Alıcı-Satıcı Mesajlaşması

> Kodla doğrulanıb: `backend/src/main/java/com/cars/inquiry/`, Flyway `V1`, `V20`, `V21`, `V60`,
> `backend/src/test/java/com/cars/inquiry/InquiryServiceTest.java` (15 test), frontend
> `apps/public/src/modules/account/`, `apps/public/src/modules/dashboard/`,
> `apps/public/src/modules/cars/components/ContactSellerSection.tsx`.

---

## 1. Data modeli

**`inquiries`** (thread, bir `(car_id, buyer_id)` cütü üçün BİR sətir — `uq_inquiries_car_buyer`
unikal indeksi ilə məcburiləşdirilib):

| Sütun | Tip | Qeyd |
|---|---|---|
| `id` | BIGSERIAL PK | |
| `car_id` | BIGINT → `cars(id)` ON DELETE CASCADE | |
| `buyer_id` | BIGINT → `users(id)` ON DELETE SET NULL | |
| `contact_name`/`contact_email`/`contact_phone` | VARCHAR | Thread yaradılan anda buyer-in görünüşünün "snapshot"-u — **amma satıcıya göstərilən ad canlı profildən oxunur, snapshot-dan yox** (bax §4, test #13) |
| `read` | BOOLEAN | Satıcı üçün "oxunmayıb" bayrağı |
| `buyer_read` | BOOLEAN (V60) | Alıcı üçün "oxunmayıb" bayrağı |
| `last_message_at`, `last_sender` | (V21) | Siyahı sıralaması üçün |

**`inquiry_messages`** (V21): `id`, `inquiry_id` → `inquiries(id)` CASCADE, `sender` (`BUYER`/`SELLER`,
CHECK constraint), `body`, `created_at`.

**Tarixçə:** əvvəlcə (V1) tək `message`+`seller_reply` sütunu var idi (bir sual + bir cavab
modeli). V20 `seller_reply`/`seller_replied_at` əlavə etdi. V21 bunu tam söküb çox-mesajlı
`inquiry_messages` cədvəlinə keçirdi, köhnə dublikat `(car_id, buyer_id)` sətirlərini birləşdirdi
və unikal indeksi qoydu.

---

## 2. Thread məntiqi

`InquiryService.postAsBuyer(carId, body, buyer)`:

1. `car.isOwnedBy(buyer.getId())` → **satıcı öz elanına yaza bilməz** (`INQUIRY_OWN_LISTING`, 403).
2. `inquiryRepository.findByCarIdAndBuyerId(carId, buyer.getId())` — varsa mövcud thread-ə mesaj
   əlavə olunur (`appendMessage`), yoxdursa yeni thread (`createThread`) açılır.
3. Hər iki halda satıcıya bildiriş gedir (§5).

**Oxunmamış bayraqları** (`appendMessage`, `InquiryService.java:183-186`):
```java
thread.setRead(sender == SELLER);       // satıcı yazdısa öz tərəfini oxunmuş edir
thread.setBuyerRead(sender == BUYER);   // alıcı yazdısa öz tərəfini oxunmuş edir
```
Yəni **hər tərəf öz yazdığı mesajdan sonra öz bayrağını "oxunmuş" edir, digər tərəfin bayrağını
"oxunmamış" edir** — simmetrik. Ayrıca `PATCH /inquiries/{id}/read` çağırışı da var (yalnız
zəngin edən öz tərəfini oxunmuş edir).

**Səlahiyyət:** `resolveSenderRole()` — çağıran ya `thread.buyer`, ya `thread.car`-ın sahibidir,
əks halda `AUTH_FORBIDDEN` (403). Kənar şəxs nə oxuya, nə yaza bilməz.

---

## 3. REST API

| Metod | Path | Auth | Təyinat |
|---|---|---|---|
| POST | `/api/cars/{carId}/inquiries` | login | Alıcı thread başladır/davam etdirir |
| GET | `/api/cars/{carId}/inquiries/mine` | login | Cari alıcının bu elandakı thread-i (yoxdursa 204) |
| GET | `/api/inquiries/{id}` | login, iştirakçı | Tam thread (bütün mesajlarla) |
| POST | `/api/inquiries/{id}/messages` | login, iştirakçı | Hər iki tərəf cavab yaza bilər |
| GET | `/api/dealer/inquiries` | `DEALER` | Dealer inbox-u (paged, preview) |
| GET | `/api/buyer/inquiries` | login | Alıcı kimi göndərilən thread-lər |
| PATCH | `/api/inquiries/{id}/read` | login, iştirakçı | Öz tərəfini oxunmuş edir |
| GET | `/api/account/inquiries` | login | **Vahid "mənim inbox-um"** — göndərdiklərim + öz (qeyri-dealer) elanlarıma gələnlər |
| GET | `/api/account/inquiries/unread-count` | login | `{count}` — cavab gözləyən thread sayı (hər iki istiqamətdə) |

> Diqqət: son iki endpoint `InquiryController`-də deyil, **`AccountController`-dədir** — sənəd
> axtaranda asanlıqla gözdən qaça bilər.

---

## 4. Bildirişlər

`NotificationService`-də iki metod (bax `docs/NOTIFICATIONS.md`):

- **`inquiryReceived`** — hər yeni thread/mesajda satıcıya: *"Yeni sorğu"* / *"«{elan}» elanınıza
  yeni sorğu var."*, link dealer üçün `/dashboard/inquiries`, adi satıcı üçün `/account/inquiries`.
- **`inquiryReplied`** — yalnız satıcı cavab yazanda alıcıya: *"Sorğunuza cavab"* / *"«{elan}»
  elanı üçün satıcı cavab yazıb."*, link `/elanlar/{slug}`.

Dealer elanlarında alıcı **həmişə Salon email-ini görür, dilerin şəxsi login email-ini heç vaxt**
(bax `docs/DEALERS.md` §3) — `InquiryServiceTest`-in son 2 testi bunu təsdiqləyir.

---

## 5. Frontend

| Fayl | Rolu |
|---|---|
| `modules/cars/components/ContactSellerSection.tsx` | Elan səhifəsində əlaqə kartı + inline chat; hər 12 saniyədə + focus-da poll edir; sahiblərinə göstərilmir |
| `modules/cars/components/InquiryOtpModal.tsx` | Giriş etməmiş ziyarətçi yazmaq istəyəndə OTP modalı |
| `modules/account/contexts/InquiriesUnreadContext.tsx` | Hər 20 saniyədə unread-count poll edir |
| `modules/account/views/BuyerInquiriesView.tsx` | Şəxsi alıcı/satıcı vahid inbox-u |
| `modules/account/services/inquiriesApi.ts` | `/buyer/inquiries`, `/account/inquiries*`, `/inquiries/{id}*` wrapper-i |
| `modules/dashboard/views/InquiriesView.tsx` | Dealer inbox-u |
| `shared/components/InquiryChatThread.tsx`/`InquiryChatPanel.tsx`/`InquiryChatComposer.tsx` | Paylaşılan chat UI |

---

## 6. Test örtüyü

`InquiryServiceTest.java` — 15 test (`@SpringBootTest`): thread yaradılıb təkrar istifadə,
öz-elanına-yazma qadağası, boş mesaj rədd, oxunma bayraqlarının simmetriyası, kənar şəxsin
qadağan olunması, sahiblik üzrə süzülmə, vahid inbox-un hər iki istiqaməti birləşdirməsi,
`countAwaitingMyReply`-nin `markAsRead`-lə təmizlənməsi, canlı profil adının snapshot-u
üstələməsi, dealer salon-email/şəxsi-email ayrımı (2 test). Backend tərəfi **tam əhatə
olunub**. Frontend/e2e üçün ayrıca inquiry spec-i yoxdur (yalnız `create-listing.spec.ts`-in
`tests/public/inquiry.spec.ts`-i var — bax `TESTING.md`).

---

## 7. Bilinən "ölü kod" (qarışıqlıq yaratmasın deyə açıq qeyd)

- `InquiryResponse.canSend` sahəsi həmişə `true` hardcode edilib — heç bir real məhdudiyyət yoxdur.
- `ErrorCode.INQUIRY_AWAITING_REPLY` elan olunub, amma heç yerdə atılmır — köhnə tək-cavab (V20)
  modelinin qalığıdır, silinməyib.

---

## Salonun sorğu idarəsi (2026-11-05)

**Əvvəl:** sorğuda yalnız oxunub/oxunmayıb var idi. **İndi:** salonun öz mərhələsi (`dealer_status`:
NEW / CONTACTED / NEGOTIATING / SOLD / CLOSED), şəxsi qeydi (`dealer_note`) və tez cavab şablonları
(`dealer_reply_templates`). İlk salon cavabı NEW-i CONTACTED edir. Alıcı bunları heç vaxt görmür.
Ətraflı: [`flows/dealer-inquiries/FLOW.md`](./flows/dealer-inquiries/FLOW.md).

