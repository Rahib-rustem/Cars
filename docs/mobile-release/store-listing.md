# Store metadata və screenshot planı

Canonical URL-lər:

- Support: `https://avtoline.az/elaqe`
- Privacy: `https://avtoline.az/mexfilik`
- Terms: `https://avtoline.az/istifade-qaydalari`

## Azərbaycan dili

- Ad: `Avtoline — Avtomobil elanları`
- Qısa təsvir/subtitle: `Avtomobil al, sat və sifariş et`
- Kateqoriya: `Shopping` (primary), `Lifestyle` (secondary)
- Açar sözlər: `avtomobil,elan,avtosalon,idxalçı,maşın,alqi-satqi`
- Təsvir:

  `Avtoline Azərbaycanda avtomobil elanlarını araşdırmaq, müqayisə etmək və
  satıcı ilə əlaqə saxlamaq üçün mobil platformadır. Marka, model, qiymət və
  digər parametrlərlə axtarış edin, seçilmiş elanları yadda saxlayın və
  satıcıya sorğu göndərin. Fərdi istifadəçilər elan yarada, avtosalon və
  idxalçı hesabları isə təsdiqlənmiş biznes qaydaları ilə elan və sorğularını
  idarə edə bilər.`

## English

- Name: `Avtoline — Car Marketplace`
- Subtitle: `Find, sell, or order a car`
- Keywords: `cars,marketplace,dealer,importer,vehicle,azerbaijan`
- Description:

  `Avtoline is a mobile vehicle marketplace for Azerbaijan. Search and compare
  listings by make, model, price, and other details, save favorites, and contact
  sellers through inquiries. Individuals can publish listings, while verified
  showroom and importer accounts can manage listings and customer inquiries
  under dedicated business rules.`

## Русский

- Название: `Avtoline — Автообъявления`
- Подзаголовок: `Найдите, продайте или закажите авто`
- Ключевые слова: `авто,объявления,автосалон,импортер,машины,азербайджан`
- Описание:

  `Avtoline — мобильная площадка автомобильных объявлений в Азербайджане.
  Ищите и сравнивайте автомобили по марке, модели, цене и другим параметрам,
  сохраняйте избранное и отправляйте запросы продавцам. Частные пользователи
  могут размещать объявления, а подтвержденные автосалоны и импортеры —
  управлять объявлениями и обращениями по специальным бизнес-правилам.`

## Screenshot matrisi

Eyni seed data və test hesabı ilə hər dil üçün aşağıdakı səhnələr çəkilir:

1. Ana səhifə və real elan kartları.
2. Marka/model/qiymət filteri və nəticələr.
3. Elan detalı, media qalereyası və əlaqə əməliyyatı.
4. Seçilmiş elanlar.
5. Elan yaratma — məlumat və media mərhələsi.
6. Avtosalon/İdxalçı üçün “Sifarişlə” biznes axını.

Tələb olunan çıxışlar:

- iPhone 6.9-inch və 6.5-inch portrait PNG.
- iPad 13-inch yalnız tablet layout release scope-dadırsa.
- Android phone portrait; Play Console-un qəbul etdiyi 1080×1920 və ya daha
  yüksək 9:16 PNG.
- Status bar sabit vaxt göstərməli, debug banner, şəxsi telefon/e-poçt, test OTP,
  real push tokeni və placeholder məlumat görünməməlidir.

Screenshot-lar `artifacts/mobile-store/<version>/<locale>/<platform>/` altında CI
artifact kimi yaradılır; binary fayllar Git tarixçəsinə daxil edilmir.

