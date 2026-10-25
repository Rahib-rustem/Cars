# Web ↔ mobil funksional uyğunluq

**Üsul (2026-10-24):** backend-in ictimai (web) endpoint-ləri (112) mobil API (`/api/mobile/v1`, 66) ilə tutuşdurulub, hər fərq üçün iki tərəfin kodu yoxlanıb. Admin paneli daxil deyil.

## Eyni olanlar
Elan yarat / redaktə / sil / satıldı / irəli çək · axtarış (backend filtrləri 32/32 eyni) · elan detalı, nömrəni göstər, şikayət · favoritlər · bildirişlər · satıcıya mesaj · OTP giriş, hesabın silinməsi · avtosalonlar, salon profili və yoxlamaya göndərmə · biznes müraciəti · diler paneli və statistikası · sifarişlə elan (marka icazəsi) · kataloq (mənbənin forması ilə uyğunluq — `docs/catalog-parity/ROOT-CAUSES-PLAN.md`).

## Fərqlər və vəziyyət

| # | Funksiya | Web | Mobil | Vəziyyət |
|---|---|---|---|---|
| 1 | Elan baxışlarının sayılması | ✅ | ✅ | **Düzəldildi (2026-10-24)** — aşağıda |
| 2 | Gömrük rüsumu (detalda məbləğ + detallar, ictimai kalkulyator, sifarişlə elanda canlı hesablama) | ✅ | ❌ | növbədə |
| 3 | Dilerin etibarlılıq yoxlaması (sorğu + status) | ✅ | ❌ (yalnız nişan) | növbədə |
| 4 | Kömək səhifələri (FAQ, elan qaydaları, təhlükəsizlik, diler yardımı, blog, haqqımızda, əlaqə) | ✅ | ✅ | **Düzəldildi (2026-10-24)** — aşağıda |
| 5 | E-poçt təsdiqi | ✅ | ❌ | növbədə |
| 6 | Telegram bildiriş bağlantısı | ✅ | ❌ | qərar gözləyir (Telegram inteqrasiyasında açıq təhlükəsizlik qeydi var) |
| 7 | Şifrə ilə giriş / bərpa / dəyişmə | ✅ | ❌ (yalnız OTP) | qərar gözləyir |
| 8 | Qiymət qiymətləndirməsi | ⚠️ yalnız redaktədə | ❌ | növbədə — əvvəl web-in öz daxilində |
| 9 | Bütün cihazlardan çıxış | ❌ | ✅ | növbədə |

### 1. Elan baxışlarının sayılması
- **Əvvəl:** yalnız web sayırdı (`ViewCountBeacon` → `POST /api/cars/{id}/view`). Tətbiqdə açılan elan dilerin baxış statistikasına düşmürdü.
- **İndi:** bir qayda, iki giriş — `ListingViewRecorder` (eyni IP + elan üçün 15 dəq pəncərədə bir dəfə, yalnız ictimai elan). Web: `POST /api/cars/{id}/view`; mobil: `POST /api/mobile/v1/catalog/listings/{id}/view` (anonim, 204). Pəncərə ortaqdır — eyni ziyarətçi web-də və tətbiqdə iki dəfə sayılmır. Tətbiq: `CatalogDetailController` ekran açılanda bir dəfə göndərir (web-də səhifə açılanda olduğu kimi), "yenidən yüklə" təkrar saymır, xəta ekrana təsir etmir.
- **Testlər:** `MobileCatalogControllerTest` (mobil sayır; eyni IP təkrar → yox; eyni IP web-də → yox; başqa IP → bəli; ictimai olmayan elan → yox), `CarControllerTest`, mobil `catalog_detail_controller_test.dart` (bir dəfə; təkrar yükləmədə yox; xəta ekranı pozmur — çağırış silinəndə test qırılır).

### 4. Kömək səhifələri
- **Əvvəl:** tətbiqdə yalnız hüquqi ekran var idi (şərtlər, məxfilik, kuki). Web footer-inin FAQ, alıcı təhlükəsizliyi, qaydalar, gömrük kalkulyatoru, haqqımızda, əlaqə, bloq, xarici resurslar, avtosalonlar üçün, faydalı qanunlar keçidləri tətbiqdə yox idi.
- **İndi:** menyuda "Kömək" → `HelpScreen` — web footer-inin qrupları (Kömək / Şirkət / Avtosalon), eyni adlar (az/en/ru web mətnləri ilə eyni), hər sətir saytın həmin səhifəsini tətbiqin dilində brauzerdə açır (hüquqi sənədlər kimi — məzmun bir yerdə yazılır). Hüquqi ekrana "Faydalı qanunlar" əlavə olundu. Avtosalonlar və "avtosalon kimi qoşul" tətbiqdə öz ekranlarıdır.
- **Testlər:** `help_page_test.dart` web-in `FooterChrome.tsx` faylını oxuyur — footer-də olub tətbiqdə olmayan keçid testi qırır (yoxlanıb: bir yol pozulanda qırılır); `help_screen_test.dart` (320px, bütün sətirlər, dilə görə URL, açıla bilməyəndə mesaj); `legal_screen_test.dart` (qanunlar).
