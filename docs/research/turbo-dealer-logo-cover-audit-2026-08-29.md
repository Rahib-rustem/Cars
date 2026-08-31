# Turbo.az diler profillərində logo və cover auditi

**Tarix:** 29 avqust 2026  
**Əhatə:** Turbo.az-ın Azərbaycan dilində açıq diler kataloqunda həmin anda görünən aktiv profillər  
**Sual:** Logosuz və ya cover şəkilsiz diler profili varmı?

## Birbaşa cavab

Audit zamanı yoxlanılan **286 aktiv diler profilinin hamısında**:

- ayrıca `.shop--logo` elementi və real şəkil URL-si;
- `.shop--cover-slider` daxilində ən azı bir cover şəkli

tapıldı. Buna görə hazırkı açıq kataloqda **logosuz və ya coversiz profil aşkar edilmədi**.

Bu nəticə [Turbo.az diler kataloqunun](https://turbo.az/avtosalonlar) 29 avqust 2026 tarixində görünən vəziyyətinə aiddir. Kataloq dəyişə bildiyi üçün gələcəkdə yeni və ya redaktə edilmiş profil istisna yarada bilər.

## Metod

1. [Turbo.az diler kataloqundan](https://turbo.az/avtosalonlar) 286 unikal profil URL-si çıxarıldı.
2. Hər profilin açıq HTML strukturu yoxlanıldı.
3. Logo üçün `.shop--logo` elementində `background-image` URL-si axtarıldı.
4. Cover üçün `.shop--cover-slider img` elementlərinin sayı və şəkil URL-ləri yoxlanıldı.
5. İlk keçiddə 280 profil uğurla oxundu. Vaxt aşımına düşən 6 profil ayrıca təkrar yoxlanıldı və onların da hamısında logo və cover tapıldı.
6. `default`, `placeholder` və `no-image` tipli aşkar fayl adları ayrıca axtarıldı; belə URL tapılmadı.
7. DOM indikatorları [AS profilində](https://turbo.az/avtosalonlar/avtosalon-as), ikinci keçid isə [Caspian Royale Imports profilində](https://turbo.az/avtosalonlar/caspian-royale-imports) brauzerdə vizual strukturla təsdiqləndi.

## Nəticələr

| Göstərici | Nəticə |
|---|---:|
| Kataloqda tapılan unikal aktiv profil | 286 |
| Uğurla yoxlanılan profil | 286 |
| Logo elementi və şəkil URL-si olmayan profil | 0 |
| Cover şəkli olmayan profil | 0 |
| Aşkar default/placeholder fayl adı | 0 |

## Nəyi demək olmaz

- Bu audit Turbo.az-ın diler qeydiyyatı qaydalarında logo və cover-in hüquqi və ya texniki baxımdan **məcburi** olduğunu sübut etmir. Yalnız hazırda yayımdakı profillərin hamısında bu elementlərin olduğunu göstərir.
- Bütün 286 şəklin piksel səviyyəsində dizayn keyfiyyəti qiymətləndirilməyib. Audit şəklin mövcudluğunu və real media URL-si daşımasını yoxlayıb.
- Sadə, yalnız mətn yazılmış şəkil də texniki baxımdan logo və ya cover kimi yüklənmiş ola bilər. Bu audit brend dizaynının keyfiyyətini deyil, sahənin boş olub-olmamasını ölçür.

## Məhsul qərarı üçün nəticə

Turbo.az-la eyni bazar gözləntisini saxlamaq istəyiriksə, diler profilində həm logo, həm də cover sahəsini nəzərdə tutmaq məqsədəuyğundur. Lakin ilkin qeydiyyatı çətinləşdirməmək üçün məhsul səviyyəsində iki mümkün yanaşma var:

1. hər ikisini məcburi etmək; və ya
2. profil yaradılmasına icazə verib, yayıma çıxmazdan əvvəl logo və cover tələb etmək.

İkinci yanaşma onboarding-i yüngülləşdirir, amma yayımdakı profil keyfiyyətini Turbo.az-dakı müşahidə olunan səviyyədə saxlayır.
