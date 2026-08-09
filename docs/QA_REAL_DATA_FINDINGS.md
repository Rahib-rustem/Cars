# Real-Data QA — Dealer (Salon) + İmporter Axınları (2026-08-09)

> **Metodologiya:** Bu, admin-shortcut YOX, real applicant axını ilə (`POST
> /api/dealers/me/importer-application` → admin review → real profil qurma) lokal dev backend-ə
> (port 8080) qarşı aparılan tam end-to-end sınaqdır. Real şirkət adları/təsvirləri/loqo/cover
> şəkilləri və elanlar **turbo.az/avtosalonlar**-dan götürülüb (mövcud `scripts/fetch-*`/
> `import-external-listings.py` alətləri ilə eyni, artıq sənədləşdirilmiş metodologiya —
> bax `VEHICLE_CATALOG.md`). Test telefon nömrələri `+994123...` prefiksi ilədir (real operator
> prefiksi deyil) — real SMS heç vaxt getməyib (`SMS_ENABLED=false`, `OTP_EXPOSE_CODE=true`
> lokal mühitdə). **Təkrar işlətmək üçün:** `npm run qa:dealer-importer -- --phase all` (bax
> [`scripts/qa-dealer-importer-e2e.py`](../scripts/qa-dealer-importer-e2e.py)).

---

## 1. Nəticə xülasəsi

**Test edilən hər iki əsas biznes axını (Salon və İdxalçı) uçdan-uca, real datayla işlədi,
heç bir kritik bug tapılmadı.** §4-də 2 kiçik nüans qeyd olunub (telefon validasiyası, dormant
`DealerTier` sahəsi) — üçüncü ehtimal edilən tapıntı (loqo ölçü limiti) yoxlanılanda mənim test
skriptimin səhvi olduğu üzə çıxdı, sistem özü düzgündür (bax §4.1).

| Axın | Nəticə |
|---|---|
| Salon ərizəsi → admin təsdiq/rədd | ✅ İkisi də düzgün işlədi |
| Salon profili (real loqo/cover) → admin review → aktivləşdirmə | ✅ Tam işlədi, canlı səhifə çıxdı |
| Real elan idxalı + salona bağlama | ✅ 5 real elan (3+2), real qiymət/şəkil/spesifikasiya |
| Çox-alıcılı mesajlaşma (eyni elana 3 fərqli alıcı) | ✅ Thread-lər düzgün ayrıldı |
| Dealer/İmporter cavabları | ✅ Düzgün thread-ə düşdü |
| Bildirişlər (8 fərqli kateqoriya) | ✅ Hamısı düzgün, düzgün mətnlə, düzgün istifadəçiyə |
| İdxalçı ərizəsi → admin təsdiq/rədd | ✅ İkisi də düzgün işlədi |
| "Sifarişlə" nişanı (flag söndürülü ikən) | ✅ Admin daxil HEÇ KİM aça bilmir (`LISTING_ORDER_DISABLED`) |
| Salon + Sifarişlə eyni elanda | ✅ Kod-səviyyəsində qəti cavab tapıldı (§3) |

---

## 2. Real test məlumatları (bu sessiyada yaradılıb, lokal DB-də qalır)

| Sahə | Dəyər |
|---|---|
| Salon (təsdiqlənib) | **111 Xəzər** — dealer #121, real loqo+cover, `http://localhost:3000/avtosalonlar/111-xezer-121` |
| Salon (rədd edilib) | Otokoç Azerbaijan — real rədd səbəbi ilə |
| İdxalçı (təsdiqlənib) | **Autonova Car** — dealer #122, `businessType=IMPORTER` |
| İdxalçı (rədd edilib) | Seres Azərbaycan — real rədd səbəbi ilə |
| Real elanlar | 111 Xəzərə 3 (Toyota Land Cruiser Prado, Mercedes E 300, Kia Sportage — turbo.az-da bu salonun HƏQİQİ inventarından), Autonova Car-a 2 (Kia Sorento, Changan CS 75) — bax car id 4176-4180 |
| Test alıcıları | 3 real OTP hesabı (`+994123000201-203`) |
| Mesaj thread-ləri | 6 (id 604-609), 8 bildiriş |

---

## 3. Deep-dive: Avtosalon + Sifarişlə eyni elanda görünə bilərmi?

**Qəti cavab: XEYR — bu, kod səviyyəsində, qəsdən, hər iki dəfə eyni şərhlə tətbiq edilib.**

`CarService.java`-da HƏM yaratma (`saveNewCar`), HƏM redaktə (`applyCarUpdate`) yolunda:

```java
// Salon and Sifarişlə are mutually exclusive labels   [yaratmada]
// Salon label never coexists with Sifarişlə            [redaktədə]
boolean salonBadge = !byOrder && (hasShowroom_request || (dealer != null && dealer.isSalonActive()));
```

`availableByOrder=true` olan HƏR HANSI elanda `hasShowroom` **məcburi `false`** qoyulur —
dealer-in salonu nə qədər aktiv/doğrulanmış olsa da fərq etmir. Bu, HƏM adi dealer yolunda, HƏM
admin-create/update yolunda eynidir (paylaşılan metod) — heç bir bypass yoxdur.

**Amma eligibility tərəfi simmetrikdir:** `isEligibleOrderBusiness(dealer)` =
`businessType==IMPORTER **VƏ YA** dealer.isSalonActive()`. Yəni admin aktiv Salon dealer-inə də
konkret marka üçün `ORDER_LISTING` tipli `DealerBrandAuthorization` verə bilər — Salon dealer-i
İdxalçı ilə EYNİ hüquqla "Sifarişlə" elan yarada bilər. Sadəcə **o KONKRET elanda** Salon
nişanı avtomatik gizlənir; dealer-in DİGƏR elanlarında Salon nişanı qalır.

**Canlı təsdiq** (admin, flag söndürülü ikən): `PUT /api/admin/cars/4179` ilə
`availableByOrder=true` göndərildi → `400 listing.order_disabled` — admin daxil heç kim bu
flag söndürülü ikən Sifarişlə elan yarada bilmir.

**Bu fakt indiyə qədər `LISTINGS.md`/`DEALERS.md`-də açıq yazılmamışdı — bu sessiyada hər ikisinə
əlavə edildi (bax §5).**

---

## 4. Tapıntılar (kiçik, amma diqqətəlayiq)

### 4.1 Salon loqosu — İLK CƏHDİM SƏHV İDİ, sistem əslində düzgündür

İlk cəhddə `POST /api/media/import-url`-ə `mediaType: "PHOTO"` göndərdim (səhv dəyər) və
turbo.az-ın 352×352 loqosu `400 media.image_dimensions` (min 640px) ilə rədd olundu. Bunu "real
friksiya" kimi qeyd etməzdən əvvəl yenidən yoxladım: **`mediaType: "LOGO"`** göndərəndə (doğru
dəyər, `DEALERS.md` §5.3-də artıq sənədləşdirilmiş `MIN_LOGO_EDGE_PX=120` həddi ilə) **eyni
352×352 şəkil problemsiz qəbul olundu** (təsdiqlənib, canlı test). Yəni bu, **mənim test
skriptimin bugu idi, real məhsul boşluğu deyil** — sistem artıq düzgün dizayn edilib. Bu
sənəddə düzəldilib ki, səhv tapıntı `MASTER.md`-ə keçməsin.

### 4.2 `DealerTier` (TIER_1/TIER_2) — demək olar tam passiv sahə

Admin salon-review təsdiqləyəndə dealer avtomatik `TIER_2`-yə keçir (`DealerSalonService.java:230`).
Amma `tier` sahəsi frontend-də və ya backend-in digər yerlərində **heç bir davranış fərqi
yaratmır** — sadəcə API cavablarında görünür, `DealerRepository.findByTier()` istifadə edilmir.
`dealer_overrides`-ə bənzər, kiçik miqyaslı, dormant bir sahə (bax `MASTER.md` TODO-14).

### 4.3 Telefon format validasiyası — istifadəçi qeydi (TODO, bax §5)

Sınaq zamanı OTP endpoint-i `^\+?[0-9]{7,15}$` kimi çox geniş bir pattern qəbul edir —
Azərbaycan mobil operator prefikslərini (050/051/055/070/077/099) yoxlamır. Bu, kod-səviyyəli
tapıntı deyil (istifadəçi özü qeyd etdi), amma real bir TODO-dur — bax §5.

---

## 5. turbo.az ilə müqayisə

- **turbo.az-ın öz salon səhifəsində (məs. "importer-autonova-car" URL-i) İdxalçı/Avtosalon
  arasında HEÇ BİR görünən fərq yoxdur** — eyni "shop" şablonu, eyni loqo+elan grid-i. Bizim
  SHOWROOM/IMPORTER ayrımı (fərqli tələb olunan sahələr, fərqli təsdiq axını, fərqli bildiriş
  mətni, fərqli "Sifarişlə" uyğunluğu) turbo.az-da olmayan, Avtoline-ə məxsus, daha
  differensasiya olunmuş bir modeldir — bu, boşluq deyil, məhsul qərarıdır.
- turbo.az-ın loqo asset-i 352×352 (bax §4.1) — bizim min-ölçü tələbimizdən kiçikdir.
- turbo.az-da "Sifarişlə"/pre-order konsepsiyasına bənzər açıq bir UI elementi tapılmadı —
  müqayisə üçün uyğun səhifə/nümunə yoxdur, bu, Avtoline-ə məxsus bir xüsusiyyətdir.

---

## 6. Sənəd/kod yenilənmələri bu sessiyadan

- `docs/LISTINGS.md` — Salon+Sifarişlə mütləq-qarşılıqlı-istisna qaydası əlavə edildi (§3-ün
  qaynağı).
- `docs/MASTER.md` §16 TODO tracker — TODO-22 (telefon operator-prefiks validasiyası), TODO-23
  (`DealerTier` dormant sahə) əlavə edildi.
- `scripts/qa-dealer-importer-e2e.py` (YENİ, saxlanılan, təkrar-istifadə oluna bilən) +
  `npm run qa:dealer-importer` əmri — bax sənədin başlığı.

---

*Bu sənəd bir dəfəlik QA sessiyasının nəticəsidir (2026-08-09). Gələcək dəyişikliklərdən sonra
təkrar doğrulama üçün `npm run qa:dealer-importer -- --phase all` işlədin (təzə telefon
suffiks-ləri ilə, `scripts/qa-dealer-importer-e2e.py`-nin başındakı sabitləri artırın ki OTP
rate-limit-ə (10 dəqiqədə 3) düşməyəsiniz).*
