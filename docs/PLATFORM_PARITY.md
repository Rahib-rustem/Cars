# Web ↔ mobil funksional uyğunluq

**Üsul (2026-10-24):** backend-in ictimai (web) endpoint-ləri (112) mobil API (`/api/mobile/v1`, 66) ilə tutuşdurulub, hər fərq üçün iki tərəfin kodu yoxlanıb. Admin paneli daxil deyil.

## Eyni olanlar
Elan yarat / redaktə / sil / satıldı / irəli çək · axtarış (backend filtrləri 32/32 eyni) · elan detalı, nömrəni göstər, şikayət · favoritlər · bildirişlər · satıcıya mesaj · OTP giriş, hesabın silinməsi · avtosalonlar, salon profili və yoxlamaya göndərmə · biznes müraciəti · diler paneli və statistikası · sifarişlə elan (marka icazəsi) · kataloq (mənbənin forması ilə uyğunluq — `docs/catalog-parity/ROOT-CAUSES-PLAN.md`).

## Fərqlər və vəziyyət

| # | Funksiya | Web | Mobil | Vəziyyət |
|---|---|---|---|---|
| 1 | Elan baxışlarının sayılması | ✅ | ✅ | **Düzəldildi (2026-10-24)** — aşağıda |
| 2 | Gömrük rüsumu (detalda məbləğ + detallar, ictimai kalkulyator, sifarişlə elanda canlı hesablama) | ✅ | ❌ | növbədə |
| 3 | Dilerin etibarlılıq yoxlaması | yalnız nişan | yalnız nişan | **Eynidir — fərq deyil (düzəliş 2026-10-24)** — aşağıda |
| 4 | Kömək səhifələri (FAQ, elan qaydaları, təhlükəsizlik, diler yardımı, blog, haqqımızda, əlaqə) | ✅ | ✅ | **Düzəldildi (2026-10-24)** — aşağıda |
| 5 | E-poçt təsdiqi | ✅ | ❌ | növbədə |
| 6 | Telegram bildiriş bağlantısı | söndürülüb | yoxdur | **Söndürülüb (2026-10-24, sahibin qərarı)** — webhook gizli açar yoxlamadan açılmayacaq; `docs/TELEGRAM.md` |
| 7 | Giriş | yalnız OTP | yalnız OTP | **Eynidir.** Web-dəki qalıq şifrə səhifələri 2026-11-05-də silindi — aşağıda |
| 8 | Qiymət qiymətləndirməsi | ✅ | ✅ | **Düzəldildi (2026-10-24)** — `docs/LISTINGS.md` §8 |
| 9 | Bütün cihazlardan çıxış | ✅ | ✅ | **Düzəldildi (2026-10-24)** — Şəxsi məlumatlar / Tənzimləmələr → Təhlükəsizlik; aşağıda |
| 11 | Toplu idxal (Excel/CSV → qaralama) | ✅ | ❌ | **Qəsdən fərq (2026-11-05)** — masaüstü işi; mobildə qaralamaları yayımlamaq və toplu əməliyyatlar var — [`flows/dealer-import/FLOW.md`](./flows/dealer-import/FLOW.md) §7 |
| 12 | Salonun sorğu idarəsi (mərhələ, qeyd, süzgəc, şablonlar) | ✅ | ✅ | **Eyni (2026-11-05)** — [`flows/dealer-inquiries/FLOW.md`](./flows/dealer-inquiries/FLOW.md) |
| 13 | Diler komandası (dəvət, rollar, qəbul, çıxarma, "Yaradan", cavab verən) | ✅ | ✅ | **Eyni (2026-11-05)** — [`flows/dealer-team/FLOW.md`](./flows/dealer-team/FLOW.md) |
| 14 | Elanlarımda bazar qiyməti (ucuz / bazar / baha + median) | ✅ | ✅ | **Eyni (2026-11-05)** — [`flows/dealer-market-price/FLOW.md`](./flows/dealer-market-price/FLOW.md) §3 |
| 15 | Salon ekranında marka çipləri (web-də həm də salon×marka SEO səhifəsi) | ✅ | ✅ | **Eyni (2026-11-05)** — əvvəl tətbiqin salon ekranında marka filtri yox idi — [`flows/dealer-seo/FLOW.md`](./flows/dealer-seo/FLOW.md) §1b |
| 10 | Diler analitikası (7/30 gün kartları, elanda 30 günlük rəqəmlər, elan statistikası, həftəlik hesabat açarı) | ✅ | ✅ | **Eyni, birlikdə quruldu (2026-11-05)** — [`flows/dealer-analytics/FLOW.md`](./flows/dealer-analytics/FLOW.md) §7 |

### 1. Elan baxışlarının sayılması
- **Əvvəl:** yalnız web sayırdı (`ViewCountBeacon` → `POST /api/cars/{id}/view`). Tətbiqdə açılan elan dilerin baxış statistikasına düşmürdü.
- **İndi:** bir qayda, iki giriş — `ListingViewRecorder` (eyni IP + elan üçün 15 dəq pəncərədə bir dəfə, yalnız ictimai elan). Web: `POST /api/cars/{id}/view`; mobil: `POST /api/mobile/v1/catalog/listings/{id}/view` (anonim, 204). Pəncərə ortaqdır — eyni ziyarətçi web-də və tətbiqdə iki dəfə sayılmır. Tətbiq: `CatalogDetailController` ekran açılanda bir dəfə göndərir (web-də səhifə açılanda olduğu kimi), "yenidən yüklə" təkrar saymır, xəta ekrana təsir etmir.
- **Testlər:** `MobileCatalogControllerTest` (mobil sayır; eyni IP təkrar → yox; eyni IP web-də → yox; başqa IP → bəli; ictimai olmayan elan → yox), `CarControllerTest`, mobil `catalog_detail_controller_test.dart` (bir dəfə; təkrar yükləmədə yox; xəta ekranı pozmur — çağırış silinəndə test qırılır).

### 3. Dilerin etibarlılıq yoxlaması — fərq deyil
- **Əvvəl (bu sənəddə):** "web-də sorğu + status var, mobildə yox" yazılmışdı. Bu, endpoint siyahısından çıxarılmışdı, ekranlar yoxlanmamışdı.
- **Əslində:** web-də dilerin etibarlılıq sorğusu göndərdiyi və ya statusunu gördüyü ekran heç vaxt olmayıb. `dashboardApi.requestVerification` / `getVerificationStatus` ilk commit-dən (`81a1a122`) bəri var, heç bir səhifə çağırmır. `/dashboard/verification` marşrutu adına baxmayaraq **salon profili** səhifəsidir (`SalonVerificationView`) — o, mobildə də var. "Təsdiqlənmiş" nişanını yalnız admin verir (admin paneldə diler kartında "Doğrula"). İki platforma eyni işləyir: yalnız nişan göstərilir.
- **Qalıq kod (istifadə olunmur):** web `dashboardApi.requestVerification` / `getVerificationStatus`; backend `POST /api/dashboard/verification-request`, `POST /api/dealers/me/verify`, `GET /api/dealers/me/verify/status`. Dilerin özünün sorğu göndərməsi lazımdırsa — bu yeni məhsul qərarıdır, fərq düzəlişi deyil.

### 4. Kömək səhifələri
- **Əvvəl:** tətbiqdə yalnız hüquqi ekran var idi (şərtlər, məxfilik, kuki). Web footer-inin FAQ, alıcı təhlükəsizliyi, qaydalar, gömrük kalkulyatoru, haqqımızda, əlaqə, bloq, xarici resurslar, avtosalonlar üçün, faydalı qanunlar keçidləri tətbiqdə yox idi.
- **İndi:** menyuda "Kömək" → `HelpScreen` — web footer-inin qrupları (Kömək / Şirkət / Avtosalon), eyni adlar (az/en/ru web mətnləri ilə eyni), hər sətir saytın həmin səhifəsini tətbiqin dilində brauzerdə açır (hüquqi sənədlər kimi — məzmun bir yerdə yazılır). Hüquqi ekrana "Faydalı qanunlar" əlavə olundu. Avtosalonlar və "avtosalon kimi qoşul" tətbiqdə öz ekranlarıdır.
- **Testlər:** `help_page_test.dart` web-in `FooterChrome.tsx` faylını oxuyur — footer-də olub tətbiqdə olmayan keçid testi qırır (yoxlanıb: bir yol pozulanda qırılır); `help_screen_test.dart` (320px, bütün sətirlər, dilə görə URL, açıla bilməyəndə mesaj); `legal_screen_test.dart` (qanunlar).

### 7. Giriş — eynidir, web-də qalıqlar var
- **Əvvəl (bu sənəddə):** "web-də şifrə ilə giriş / bərpa / dəyişmə var" yazılmışdı.
- **Əslində:** web-in giriş səhifəsi (`LoginView`) yalnız OTP ilə işləyir. Diler üçün şifrə ilə giriş forması (`DealerLoginForm`) 2026-07-25-də (`6595a18c` "temporarily hide Diller") gizlədilib, heç yerdə istifadə olunmur. Mobil də yalnız OTP. Giriş baxımından fərq yoxdur.
- **Qalıqlar — həll olundu (2026-11-05, sahibin qərarı: şifrə ilə giriş olmayacaq):** əvvəl web-də `/forgot-password`, `/reset-password` səhifələri və diler hesabında "şifrəni dəyiş" forması var idi, backend `POST /api/auth/login` istənilən rola sessiya verirdi. İndi səhifələr, forma və `POST /api/dashboard/change-password` silinib; parolla giriş və parol bərpası yalnız ADMIN üçündür (admin paneli), digər rollara 403 `auth.password_login_admin_only` (`docs/flows/auth/FLOW.md` §3.10).

### 9. Bütün cihazlardan çıxış
- **Əvvəl (bu sənəddə):** "mobildə var, web-də yox" yazılmışdı.
- **Əslində:** mobildə `SessionController.logout(allDevices: true)` → `POST /api/mobile/v1/auth/logout-all` məlumat qatında var, amma heç bir ekran onu çağırmır. Web-də isə endpoint də yox idi.
- **Yoxlayarkən tapılan təhlükəsizlik xətası** (`fix/auth-session-revocation`, `docs/AUTH.md` "Ending sessions"): web `/me` tək access cookie-dən yeni access cookie verirdi — oğurlanmış cookie çıxışdan sonra da sonsuz yaşayırdı; "hamısından çıx" artıq verilmiş access token-ləri 15 dəq işlək saxlayırdı. Düzəldildi; web üçün `POST /api/auth/logout-all` əlavə olundu. 
- **İndi:** düymə web-də Şəxsi məlumatlar → Təhlükəsizlik, tətbiqdə Tənzimləmələr → Təhlükəsizlik bölməsindədir (təsdiq dialoqu; xəta olsa istifadəçi daxil qalır və səbəb göstərilir). Testlər və real brauzer yoxlaması — `docs/AUTH.md` "Ending sessions".
