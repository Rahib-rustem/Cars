# Dilerin sorğu idarəsi — axın (FLOW)

> Test halları: [`CASES.md`](CASES.md). Plan: [`docs/planning/dealer-growth-tasks.md`](../../planning/dealer-growth-tasks.md) Faza 3.
> Sahib: `dealer-agent` (mesajlaşmanın özü — [`docs/INQUIRY.md`](../../INQUIRY.md)). Yazılıb: 2026-11-05, budaq `feat/dealer-growth`.

**Əvvəl → indi (2026-11-05):** əvvəl salonun sorğusu yalnız oxunub/oxunmayıb bilirdi. İndi hər
sorğunun salona məxsus **mərhələsi** (Yeni → Əlaqə saxlanıldı → Danışıqda → Satıldı / Bağlandı) və
**şəxsi qeydi** var, siyahı mərhələ üzrə süzülür (saylarla), salonun **tez cavab şablonları** var.
Alıcı bunların heç birini görmür.

## 1. Sərhədlər

Bu axın: `inquiries.dealer_status/dealer_note`, `dealer_reply_templates`, onların endpoint-ləri və
UI-ı. Başqasınındır: mesaj göndərmə, oxunma, bildirişlər, real vaxt (`INQUIRY.md`, `REALTIME.md`).

## 2. Giriş nöqtələri

| Növ | Yol | Auth | Qeyd |
|---|---|---|---|
| BE | `PATCH /api/dashboard/inquiries/{id} {dealerStatus?, dealerNote?}` | DEALER | yalnız öz salonunun sorğusu (yad → 404); qeyd ≤ 2000, boş qeyd silir |
| BE | `GET /api/dashboard/inquiries?status=` | DEALER | mərhələ süzgəci (`read`-dən üstün) |
| BE | `GET /api/dashboard/inquiries/status-counts` | DEALER | hər mərhələ, sıfırlar daxil |
| BE | `GET/POST /api/dashboard/reply-templates`, `PUT/DELETE …/{id}` | DEALER | ≤ 20 (21-ci → 409) |
| BE | mobil: `/api/mobile/v1/dashboard/inquiries/{id}`, `…/status-counts`, `…/reply-templates`; `GET /api/mobile/v1/inquiries?dealerStatus=` | Bearer | eyni `DealerInquiryService` |
| WEB | `/dashboard/inquiries` → `InquiriesView` + `DealerInquiryBar` / `DealerTemplateBar` | | süzgəc tab-ları saylarla, siyahıda mərhələ nişanı; mərhələ/qeyd alıcı başlığının **altında**, "Şablon" mesaj sahəsinin üstündə (`InquiryChatPanel` `belowHeader` / `aboveComposer` slotları) |
| WEB | `/dashboard/inquiries/templates` → `ReplyTemplatesView` | | boşdursa 3 nümunə |
| WEB | Alt panel (`BottomNav`) "Mesajlar" | DEALER | salon üçün `/dashboard/inquiries`, qalanlar üçün `/account/inquiries` (2026-11-23) |
| MOB | `InquiriesScreen` (`_StageFilter`, yazılı "Şablonlar" düyməsi), `InquiryThreadTile` (`InquiryStageChip`), `InquiryDetailScreen` (`_DealerStageBar`: mərhələ + qeyd + "Dəyiş" → `DealerInquirySheet`; mesaj sahəsinin üstündə "Şablon"), `ReplyTemplatesRoute` `/reply-templates` | | yalnız `role == DEALER` sessiyası |

## 3. Axınlar

- **Avtomatik:** salon sorğuya ilk cavabı yazanda mərhələ `NEW` → `CONTACTED` (`InquiryService.appendMessage`). Yalnız `NEW`-dən — diler əllə qoyduğu mərhələni mesaj dəyişmir.
- **Əllə:** mərhələ seçimi dərhal saxlanır; "Satıldı" seçiləndə "Elanı da satıldı edək?" soruşulur — yalnız "bəli"-də elan satıldı olur (avtomatik deyil).
- **Qeyd:** web-də sahədən çıxanda (dəyişibsə) saxlanır, "Saxlanıldı" göstərir; mobil vərəqdə "Yadda saxla".
- **Şablon:** seçilən mətn mesaj sahəsinə **daxil olur** (mövcud mətnin sonuna), göndərilmir.

## 4. Məlumat modeli (V118)

`inquiries` + `dealer_status VARCHAR(20) NOT NULL DEFAULT 'NEW'`, `dealer_note VARCHAR(2000)`,
`dealer_status_changed_at`; mövcud sorğular: satıcı cavabı varsa `CONTACTED`. İndeks `dealer_status`.
`dealer_reply_templates (id, dealer_id FK dealers CASCADE, title ≤ 60, body ≤ 1000, sort_order, created_at, updated_at)`.

## 6. Xətalar

| Kod | HTTP | Nə vaxt |
|---|---|---|
| `inquiry.not_found` | 404 | yad və ya olmayan sorğu |
| `validation.*` | 400 | qeyd > 2000, naməlum mərhələ, boş şablon adı/mətni |
| `reply_template.limit_reached` | 409 | 21-ci şablon |
| `reply_template.not_found` | 404 | yad və ya olmayan şablon |

Web xəta mesajını toast/alert ilə, mobil "Saxlanılmadı: <kod>" ilə göstərir.

## 7. Web ↔ mobil

Hər şey ikisində də var: süzgəc + saylar, nişan, mərhələ/qeyd, "Satıldı"-da elanı satıldı etmək təklifi, şablon daxil etmək, şablonları idarə etmək.

### UI düzəlişi (2026-11-06, ekranda yoxlanaraq)

| Əvvəl | İndi |
|---|---|
| Web masaüstü: sorğu siyahısında sətirlər bir-birinin üstünə düşürdü — `Button`-un `sm:h-10` hündürlüyü `h-auto`-nu üstələyirdi (komponentin öz şərhində təsvir olunan tələ), 3–4 sətirlik məzmun 40px-ə sıxılırdı | Sətir düyməsi `size="auto"` — hündürlük məzmundan |
| Web: mərhələ/qeyd/şablon zolağı söhbətin **üstündə**, mobil webdə alıcı başlığından və "geri" düyməsindən də yuxarıda; qeyd sahəsi bir sətir, yer tutucu kəsilirdi | Mərhələ + qeyd alıcı başlığının altında (masaüstü yan-yana, qeyd 2 sətir); telefonda mərhələ + "Qeyd əlavə et" bir sətirdə, qeyd toxunanda açılır (qeyd varsa açıq); "Şablon" mesaj sahəsinin üstündə |
| Mobil tətbiq: mərhələ/qeyd və şablon yalnız AppBar-da **ikon + tooltip** idi (toxunma ekranında tapılmır), qeyd söhbətdə görünmürdü; siyahıda şablonlar ikonu | Söhbətdə başlığın altında mərhələ çipi + qeyd mətni (yoxdursa "Qeyd yoxdur") + yazılı "Dəyiş"; mesaj sahəsinin üstündə yazılı "Şablon"; siyahıda yazılı "Şablonlar" |

Yoxlama: web 1440 / 1024 / 390 px ekran görüntüləri (stend, test dileri), mobil — iOS simulyatorunda real render (preview giriş nöqtəsi ilə; toxunma avtomatlaşdırması yoxdur, yalnız görünüş yoxlanıb).

### Mobil veb: salon üçün bir mesaj qutusu (2026-11-23, mobil-veb auditi)

| Əvvəl | İndi |
|---|---|
| Salonun alt paneldəki "Mesajlar" düyməsi `/account/inquiries`-ə aparırdı: alıcı görünüşlü ikinci qutu, eyni söhbətlər, mərhələ və şablon yoxdur. Kabinetdə isə ayrıca "Sorğular" var idi, yəni iki qutu | "Mesajlar" salon üçün `/dashboard/inquiries`-ə aparır. Bildirişlər (`NotificationService.sellerInquiriesLink`) və mobil tətbiqin tək "Mesajlar" tabı da elə işləyir |
| Salonun özü alıcı kimi başqa satıcıya yazdığı söhbətlərə yalnız `/account/inquiries`-dən çatmaq olurdu, amma bu, heç yerdə göstərilmirdi | "Sorğular" başlığının altında **"Alıcı kimi yazdığınız mesajlar (N)"** linki var. O, yalnız N > 0 olanda görünür (`GET /api/buyer/inquiries?size=1`). Sayı almaq alınmasa, səbəb `console.warn`-a yazılır və qutu yenə işləyir |

## 8. Təhlükəsizlik

`InquiryResponse.dealerStatus/dealerNote` yalnız satıcı tərəfi **və** salonun elanı üçün doldurulur, `@JsonInclude(NON_NULL)` — alıcı cavablarında açar yoxdur (testlə yoxlanır). Şəxsi satıcıda da yoxdur.
