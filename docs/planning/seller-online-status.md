# Satıcı "Onlayn" statusu — təxirə salınmış tapşırıq

> **Status:** tikilmədi, qəsdən təxirə salınıb. **İmplementasiya YOXDUR.**
> **Tarix:** 2026-10-01, "Satıcı ilə əlaqə" panelinin yenidən dizaynı zamanı qeyd olunub.
> **Əlaqəli iş:** elan detalının alt fixed contact paneli (mobile web + mobile app) —
> `SellerContactBar`/`DealerContactBar`/`SellerInfoSheet` (və Flutter-da eyni adlı widget-lər).
> Bu sənəd yalnız **növbəti addım üçün qeyddir**, qərar yekunlaşdırılmayıb.

## 0. Niyə təxirə salındı

Sahibkarın öz sözü ilə: *"Online statusu ola bilər, amma bunu ayrıca task kimi edə bilərik."*
Fikir rədd edilməyib — sadəcə contact panel redizaynının əhatəsindən çıxarılıb ki, həmin iş
uzanmasın. Təsdiqlənmiş "Təsdiqlənib" (verified) nişanı kimi ləğv edilməyib, sadəcə sonraya
saxlanılıb.

## 1. Hazırkı vəziyyət (bu sənəd yazılanda)

- Backend-də istifadəçinin "son aktivlik" vaxtını izləyən sahə/mexanizm **yoxdur** — bu
  implementasiyadan əvvəl təsdiqlənməlidir, güman edilməməlidir.
- `ownerCreatedAt` / `ownerActiveListingCount` artıq `CarResponse` və
  `MobileCatalogDetailResponse`-a əlavə olunub (contact panel işinin hissəsi kimi,
  `DealerPublicService.toPublicResponse`-un eyni "yalnız detal görünüşündə hesabla" pattern-i
  ilə). "Onlayn" statusu formal olaraq bənzər yerə əlavə olunardı, amma fərqli data mənbəyi
  tələb edir (nöqtə sayım deyil, zaman-əsaslı aktivlik).
- `SellerInfoSheet` (`apps/public/.../SellerInfoSheet.tsx`,
  `apps/mobile/.../seller_info_sheet.dart`) artıq "Saytda {il}-ci ildən" və aktiv elan sayını
  göstərir — onlayn statusu məntiqi olaraq elə buraya, ya da `SellerContactBar`-ın identity
  cərgəsinə (ad yanında yaşıl nöqtə) əlavə olunardı.

## 2. Açıq suallar (implementasiyadan əvvəl sahibkarla təsdiqlənməlidir)

1. **Mənbə** — "onlayn" nə deməkdir? Websocket/realtime bağlantı aktivliyi (`REALTIME.md`-dəki
   mövcud infrastrukturdan istifadə oluna bilər), HTTP sorğularının son vaxtı, yoxsa push
   token-in son yeniləndiyi vaxt? Hər birinin fərqli dəqiqlik/mürəkkəblik profili var.
2. **Təzələnmə tezliyi** — real-time (websocket push), polling (müəyyən interval ilə sorğu),
   yoxsa statik (yalnız səhifə/panel yüklənəndə bir dəfə)?
3. **Məxfilik** — dəqiq "son görülmə" vaxtı göstərilsin (WhatsApp modeli), yoxsa sadəcə bulanıq
   Onlayn/Offline bool (Instagram DM modeli)? Satıcı bunu profil ayarından söndürə bilsin mi?
4. **Əhatə** — yalnız fərdi satıcılar, yoxsa dealerlər də daxil? (Dealer identitetinə klik artıq
   `/avtosalonlar/{slug}`-a keçir, onlayn statusu orada ayrıca mənalı ola bilər ya bilməz.)
5. **Veb paritet** — eyni indikator hər iki tərəfdə göstəriləcəksə, eyni backend sahəsindən
   qidalanmalıdır ki, mobile web və mobile app fərqli status göstərməsin.

## 3. Mümkün minimal başlanğıc nöqtəsi (yalnız təklif, qərar deyil)

- `User`/`owner` tərəfində `lastSeenAt` sütunu — autentifikasiya olunmuş sorğularda (hər
  sorğuda yox, məsələn 1-2 dəqiqəlik throttle ilə) yenilənir.
- "Onlayn" = `lastSeenAt` son ~5 dəqiqə içindədirsə `true`. Dəqiq vaxt frontend-ə ötürülmür,
  yalnız bool — #3-cü sualın ən ehtiyatlı cavabı.
- Elan detalı sorğusu ilə birgə `isOnline` sahəsi qaytarılır, ayrıca polling sorğusu
  tələb olunmur — sadəlik dəqiqlikdən üstün tutulur.

Bu yalnız başlanğıc təklifidir; real implementasiyadan əvvəl sahibkarla yenidən
təsdiqlənməlidir — xüsusilə məxfilik sualı (§2.3).
