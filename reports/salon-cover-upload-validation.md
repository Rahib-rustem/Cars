# Avtosalon örtük upload yoxlaması — 2026-09-09

Branch: `optimisations/avtosalon`.

## Qaydalar

- Minimum: **1010×323 px**; tövsiyə: **2020×646 px**.
- JPEG, PNG, WebP; maksimum **10 MiB (10 485 760 bayt)**, sərhəd daxil olmaqla.
- Hər tərəf maksimum 10 000 px; ümumi maksimum 40 000 000 piksel.
- Sabit aspekt nisbəti məcburi deyil. Forma fərqli nisbətdə kəsilmə ehtimalını bildirir.
- Backend magic bytes, başlıq ölçüləri və tam dekodlamanı yoxlayır. Piksel limiti dekodlamadan əvvəl tətbiq edilir. Zədələnmiş və dekoder xəbərdarlığı yaradan fayllar rədd edilir.
- Upload təsdiqi və URL importu eyni örtük validatorunu istifadə edir. Yeni örtüyün profilə/müraciətə bağlanması zamanı sahibliyi və fayl yenidən yoxlanır. Əvvəldən saxlanmış import örtükləri qorunur.
- Faylın saxlanılan uzantısı presign zamanı icazəli MIME-dan seçilir. S3 PUT elan edilən Content-Length ilə imzalanır; təsdiqdə real ölçü ayrıca yoxlanır. S3 oxunuşu və lokal upload axını məhdudlaşdırılıb.
- Lokal upload yolunda icazəli qovluq/uzantı və istifadəçi sərhədi yoxlanır.

## Real şəkillərlə nəticələr

| Sınaq | Nəticə |
|---|---|
| Mövcud 15 salonun 36 import örtüyü | 36/36 qəbul edildi |
| Turbo-dan yeni götürülmüş 3 real örtük | 3/3 qəbul edildi |
| Real örtüyün 1010×323 PNG variantı | Qəbul edildi |
| Real örtüyün 4040×1292 JPEG variantı | Qəbul edildi |
| Real örtüyün 2020×646 WebP variantı | Qəbul edildi |
| 1009×323 və 1010×322 variantları | Rədd edildi |
| `.jpg` adlı SVG, kəsilmiş PNG, 10 MiB + 1 bayt | Rədd edildi |
| Canlı Turbo URL → backend importFromUrl → lokal test storage | Uğurlu |

Fayl dəsti: **47 fayl — 42 qəbul, 5 rədd**. Real fayllar service-level upload təsdiqindən keçirilib; HTTP PUT/confirm ayrıca MockMvc ilə yoxlanılıb.

Mənbə inventarları: `salon-cover-dimensions.json`, `turbo-cover-sample-audit.json`.
Test faylları bu sessiyada `/tmp/cover-validation-fixtures` qovluğundadır.

## Avtomatlaşdırılmış yoxlamalar

- Backend: **83 test**, 0 failure, 0 error, 0 skipped (real fixture və canlı import parametrləri ilə).
- Buraya HTTP PUT/confirm, saxta tip, limitlər, istifadəçi sahibliyi, təhlükəli fayl yolu, faylın rədd zamanı silinməsi, S3 HEAD ölçüsünün real axın ölçüsünə uyğun gəlməməsi, yeni örtüyün yoxlamadan yan keçə bilməməsi və mövcud importun qorunması daxildir.
- Frontend örtük validatoru: **10/10 test**.
- Rəsmi nümayəndə üçün təsvirin gizlənməsi: **1/1 hədəf test**.
- Public TypeScript: keçdi.
- Tam BusinessApplicationView test faylı irəliləmədiyi üçün dayandırıldı; onun bütövlükdə keçdiyi iddia edilmir.

Backend təkrar sınaq:

```sh
mvn -f backend/pom.xml -Dtest=CoverUploadHttpTest,CoverImageValidatorTest,MediaServiceValidationTest,DealerSalonServiceTest,BusinessApplicationServiceTest -Dcover.fixtures=/tmp/cover-validation-fixtures test
```

Canlı import testi üçün əlavə `-Dcover.importUrl=<Turbo örtüyünün URL-i>` parametrindən istifadə edilir. Bu parametr və fixture qovluğu verilməyəndə iki xarici məlumat testi buraxılır; əsas testlər oflayn işləyir. İnteqrasiya testləri Docker/Testcontainers PostgreSQL istifadə edir.

## Əhatə sərhədi

Canlı AWS bucket-ə PUT testi aparılmayıb; S3 axın limiti mock ilə sınaqdan keçirilib. Bu iş upload validasiyasıdır, ümumi penetrasiya testi və ya bütün hücumlara qarşı təminat deyil. Backend restartından sonra lokal API-də canlı smoke test də keçdi: 10 MiB-dan böyük fayl `media.image_too_large`, PDF `media.unsupported_type`, Turbo-dan real 1000×266 örtük importu isə `media.cover_dimensions` kodu ilə HTTP 400 qaytardı.
