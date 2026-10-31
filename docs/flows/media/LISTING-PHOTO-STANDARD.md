# Elan şəkli standartı

**Status:** qüvvədədir (2026-10-30) · **Qərar sahibi:** platformanın sahibi · **Qoruyucu:** `listing-photo-standard` agenti
**Kod:** `backend/src/main/java/com/cars/media/ListingPhotoStandard.java` · **Test:** `ListingPhotoStandardTest`

Bu sənəd elan şəklinin **saxlanan** nüsxəsinin ölçüsünü və necə kodlandığını müəyyən edir. Hər elan
şəkli eyni qaydaya görə saxlanır. Bu qaydanı başqa bir işin yan təsiri kimi dəyişmək **qadağandır**.

---

## 1. Standart

| Parametr | Dəyər | Qeyd |
|---|---|---|
| Çərçivə | **1024 × 768 px** | şəkil bu çərçivənin içinə sığdırılır |
| Nisbət | **saxlanır** | şəkil kəsilmir, kənarları doldurulmur |
| Böyütmə | **yoxdur** | çərçivədən kiçik şəkil olduğu kimi qalır |
| Format | JPEG, baseline, 4:2:0 | |
| Keyfiyyət | **87**, sabit | həcm hədəfi və keyfiyyət pilləsi yoxdur |
| Metadata | yoxdur | EXIF, GPS və kamera məlumatı silinir; oriyentasiya əvvəlcə tətbiq olunur |
| Kodlama sayı | yükləmədə 1 dəfə, dərcdə su nişanı ilə 1 dəfə | dərcdə ölçü dəyişmir |
| Kim emal edir | **yalnız server** | brauzer və mobil tətbiq şəkli kiçiltmir, kəsmir, yenidən kodlamır |

**Nəticə ölçüləri:**

| Orijinal | Saxlanan |
|---|---|
| 4:3 (4000×3000) | 1024×768 |
| portret 3:4 (3000×4000) | 576×768 |
| 16:9 (1920×1080) | 1024×576 |
| 9:16 (1080×1920) | 432×768 |
| panorama 4:1 (4000×1000) | 1024×256 |
| 640×480 | 640×480 (dəyişmir) |

Gözlənilən həcm təxminən 70–210 KB-dır və şəklin detalından asılıdır.

## 2. Mənbə: rəqəmlər haradan gəlir

Rəqəmlər bazarın aparıcı elan saytında **ölçülüb**, təxmin edilməyib. Ölçmə 2026-10-30 tarixində aparılıb:
13 elandan 30-dan çox şəkil, 7 diler, həm desktop, həm mobil versiya.

Həmin sayt hər elan şəklini bir neçə versiyada saxlayır. Bütün versiyalar JPEG-dir, keyfiyyəti ≈ 87, EXIF-siz:

| Versiya | Ölçü | Harada istifadə olunur |
|---|---|---|
| tam ölçü | 1024×768 çərçivə, nisbət saxlanır (16:9 → 1024×576, portret → 576×768), 74–211 KB, orta 153 KB | tam ekran, paylaşma (`og:image`) |
| qalereya | 660×496 çərçivə, nisbət saxlanır (16:9 → 660×371, portret → 372×496) | elan səhifəsinin əsas qalereyası, desktop və mobil |
| kart | 460×343, kəsilir | elan siyahıları |
| kiçik | 330×248 və 154×116, kəsilir | paylaşma məlumatı, qalereya önizləmələri |

Bu sənəddəki standart **tam ölçü** versiyasıdır. Qalereya və kart versiyaları ayrıca mərhələdir (§6).

Dilerlər üçün ölçmə: loqo 352×352 JPEG-ə çevrilir (~7 KB). Cover isə **emal olunmur**, orijinal olduğu kimi
göstərilir (~2020×646, nisbət ≈ 3.13:1, 0.2–2.6 MB).

**Tarixçə.** 2026-10-30-a qədər şəkil uzun tərəfi 1024 px olaraq saxlanırdı. Keyfiyyət 0.76-dan 0.60-a qədər
pillə-pillə endirilir, fayl 250 KB-a sığmayanda ölçü də kiçildilirdi. Brauzer və mobil seçici də şəkli ayrıca
kiçildirdi. Nəticədə üç problem yaranırdı:
- portret şəkil 768×1024 olurdu (mənbədə 576×768);
- keyfiyyət hər şəkildə fərqli çıxırdı;
- 16:9 telefon şəkli "çox kiçik" deyə rədd olunurdu (MEDIA-WEB-030).

Eyni gün yazılan ilk layihədə 660×496 götürülmüşdü. Səbəb: sahibin yüklədiyi nümunələr qalereya versiyası
idi, ən böyük versiya deyildi. Mənbəni birbaşa ölçəndə bu səhv düzəldildi.

## 3. Bu standart nəyi dəyişmir

- **Yükləmə qaydaları:** istifadəçinin yüklədiyi **orijinal** üçün qaydalar dəyişməz qalır:
  - qısa kənar ≥ 640 px;
  - uzun kənar ≤ 10 000 px;
  - ≤ 40 MP;
  - ≤ 10 MB;
  - JPEG, PNG və ya WebP;
  - keyfiyyət yoxlaması.

  Saxlanan nüsxə heç yerdə yenidən 640-a görə yoxlanmır.
- **Su nişanı:** üslub dəyişmir (`drawTiledWatermark`). Su nişanı artıq standart ölçüdə olan nüsxənin üzərinə çəkilir.
- **Digər fayllar:** loqo, cover, sənəd və video bu standartın əhatəsində deyil.
- **Köhnə elanlar:** əvvəl yüklənmiş elan şəkilləri dəyişmir. Onların yenidən emalı ayrıca qərardır.

## 4. Axın (kim nə edir)

1. **Brauzer/mobil:** faylı olduğu kimi göndərir: `POST /api/media/photos`, mobildə `/api/mobile/v1/media/photos`.
   Növ, 10 MB və ölçü yalnız istifadəçiyə ani mesaj göstərmək üçün yoxlanır. Şəkil kiçildilmir.
2. **Server:** ardıcıl olaraq:
   1. orijinalı yoxlayır;
   2. EXIF oriyentasiyasını tətbiq edir;
   3. `ListingPhotoStandard.resize` + `writeJpeg` ilə standart nüsxə yaradır;
   4. nüsxəni eyni açara yazır, orijinal saxlanmır;
   5. `{publicUrl, width, height}` qaytarır.
3. **Ön izləmə:** serverin saxladığı nüsxə göstərilir. Cavab gələnə qədər plitədə yalnız "Yüklənir…" görünür.
4. **Dərc:** su nişanı nüsxənin üzərinə çəkilir və şəkil eyni keyfiyyətlə bir dəfə yenidən yazılır.
5. **Hər giriş yolu eynidir:** sayt, mobil, admin (presign → confirm) və URL-dən idxal (`import-url`, 2026-10-31-dən)
   eyni confirm yolundan keçir — elan şəkli harada yüklənməsindən asılı olmayaraq bu standartda saxlanır. Bütün yükləmə
   yerlərinin siyahısı: [`UPLOAD-INVENTORY.md`](UPLOAD-INVENTORY.md).

## 5. Dəyişiklik qaydası

Standartı yalnız platformanın sahibi açıq qərarla dəyişə bilər. Dəyişiklik bunları **eyni commit-də** tələb edir:

1. bu sənəd: yeni dəyər, səbəb və yenidən ölçülmüş nümunələr;
2. `ListingPhotoStandard.java`;
3. `ListingPhotoStandardTest`, yeni dəyərlərlə;
4. `docs/flows/media/FLOW.md`, "əvvəl → sonra" qeydi ilə;
5. aşağıdakı jurnalda qərarın tarixi və sahibin sözü.

**Qadağandır:**
- brauzerdə və ya mobil tətbiqdə elan şəklini kiçiltmək, kəsmək və ya yenidən kodlamaq (canvas `toBlob`,
  `image_picker` `maxWidth/maxHeight` və s.);
- server tərəfində ikinci, paralel ölçü və ya keyfiyyət sabiti yaratmaq;
- keyfiyyəti və ya ölçünü "həcm hədəfinə" görə dinamik dəyişmək;
- testi standarta deyil, koda uyğunlaşdırmaq;
- ölçüləri təxminlə müəyyən etmək. Hər rəqəm ölçülməlidir.

## 6. Növbəti mərhələlər (hələ edilməyib)

| Mərhələ | Mənbədə | Bizdə hazırda |
|---|---|---|
| Qalereya versiyası | 660×496 çərçivə | tam ölçülü fayl brauzerdə kiçildilib göstərilir |
| Kart və kiçik versiyalar | 460×343, 330×248, 154×116 (kəsilir) | tam ölçülü fayl brauzerdə kiçildilib göstərilir |
| Su nişanı | mərkəzdə bir yazı və küncdə kiçik yazı | diaqonal, təkrarlanan yazı |
| Köhnə elanlar | — | köhnə qaydada saxlanıblar (1024 px uzun kənar, keyfiyyət 0.76) |

## 7. Diler loqosu və örtüyü

**Kod:** `backend/src/main/java/com/cars/media/DealerImageStandard.java` · **Test:** `DealerImageStandardTest`

Mənbədə 7 dilerdə ölçülüb (2026-10-30, desktop və mobil eyni):

- loqo həmişə 352×352 JPEG-dir, keyfiyyət ≈ 87, ~7 KB;
- örtük **emal olunmur**, orijinal göstərilir: ~2020×646 (2216×709 də var), nisbət ≈ 3.13:1, PNG/JPEG, 0.2–2.6 MB.

| | Yükləmə qaydası (orijinal) | Saxlanan |
|---|---|---|
| Loqo | qısa kənar ≥ 120 px, ≤ 10 MB, ≤ 40 MP | **352×352** JPEG 87; bütün loqo ağ kvadratın içinə sığdırılır (kəsilmir, böyüdülmür; şəffaflıq ağ fona düşür); metadata yox |
| Örtük | ≥ 1010×323, ≤ 10 000 px, ≤ 40 MP, ≤ 10 MB, **nisbət 2020:646 ± 5 %** (2.97–3.28) | piksellər **olduğu kimi**; yalnız metadata itkisiz silinir (JPEG: EXIF/XMP/IPTC/şərh; PNG: mətn/EXIF/vaxt; WebP: EXIF/XMP). ICC rəng profili qalır. EXIF fırlanmalı JPEG düz çevrilib keyfiyyət 0.92 ilə yazılır |

**Qoruma:**
- Web və server örtük nisbətini eyni yoxlayır.
- Başqa növ kimi təsdiqlənmiş fayl (məsələn, tətbiqin `IMAGE` kimi göndərdiyi örtük) loqo və ya örtük kimi
  istifadə olunanda həmin növün qaydası ilə yenidən yoxlanır və saxlanır.

**Mövcud fayllar:** əvvəl yüklənmiş loqo və örtüklər dəyişmir.

## 8. Qərarlar jurnalı

| Tarix | Qərar | Sahibin sözü |
|---|---|---|
| 2026-10-31 | URL-dən idxal olunan elan şəkli də bu standarta salınır (əvvəl orijinal saxlanırdı); bütün yükləmələr ümumi qaydalara tabe (UPLOAD-INVENTORY S1–S11) | "File upload üçün nəzərdə tutduğumuzun hamısı bütün file upload-lara aid edilməlidir" · "başla" |
| 2026-10-31 | Diler loqosu 352×352 JPEG 87; örtük olduğu kimi + metadata silinir + nisbət 2020:646 ± 5 % (§7) | "1, 2, 3 hər biri lazımdır. və dəqiqliklə işlənməlidir!" |
| 2026-10-30 | Tam ölçü: 1024×768 çərçivə, nisbət saxlanır, böyütmə yoxdur, JPEG 87 sabit, yalnız server emal edir | "Elan şəkilləri eyni ... kimi olmalıdır" · "bunu professional bir sənəd və agent yarat ki bunu hər zaman qorusun" · "ok, tam olaraq mənbə kimi olacaq" · "başla" |
