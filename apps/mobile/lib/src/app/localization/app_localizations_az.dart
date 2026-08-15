// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Azerbaijani (`az`).
class AppLocalizationsAz extends AppLocalizations {
  AppLocalizationsAz([String locale = 'az']) : super(locale);

  @override
  String get appTitle => 'Avtoline';

  @override
  String get homeHeadline => 'Avtomobil dünyası bir ünvanda';

  @override
  String get homeDescription => 'Avtomobil elanlarını rahatlıqla kəşf edin.';

  @override
  String get browseListings => 'Elanlara bax';

  @override
  String get catalogTitle => 'Avtomobillər';

  @override
  String get catalogFilter => 'Filtr';

  @override
  String get catalogFilterOptionsError => 'Marka və modellər yüklənmədi.';

  @override
  String get catalogEmptyTitle => 'Uyğun elan tapılmadı';

  @override
  String get catalogEmptyDescription =>
      'Filterləri dəyişərək yenidən yoxlayın.';

  @override
  String get catalogErrorTitle => 'Elanları yükləmək mümkün olmadı';

  @override
  String get catalogOfflineTitle => 'İnternet bağlantısı yoxdur';

  @override
  String get catalogRetry => 'Yenidən yoxla';

  @override
  String get catalogLoadMore => 'Daha çox göstər';

  @override
  String get catalogPartialError =>
      'Yeni elanlar yüklənmədi. Mövcud nəticələri göstəririk.';

  @override
  String get catalogMake => 'Marka';

  @override
  String get catalogModel => 'Model';

  @override
  String get catalogAllOtherMakes => 'Bütün digər markalar';

  @override
  String get catalogAllModels => 'Bütün modellər';

  @override
  String get catalogMinYear => 'Minimum il';

  @override
  String get catalogMaxYear => 'Maksimum il';

  @override
  String get catalogMinPrice => 'Minimum qiymət';

  @override
  String get catalogMaxPrice => 'Maksimum qiymət';

  @override
  String get catalogApplyFilter => 'Tətbiq et';

  @override
  String get catalogClearFilter => 'Təmizlə';

  @override
  String catalogResultsCount(int count) {
    return '$count elan tapıldı';
  }

  @override
  String get catalogPriceOnRequest => 'Qiymət razılaşma ilə';

  @override
  String catalogMileage(String value) {
    return '$value km';
  }

  @override
  String get detailTitle => 'Elan detalları';

  @override
  String get detailDescription => 'Təsvir';

  @override
  String get detailSpecifications => 'Xüsusiyyətlər';

  @override
  String get detailSeller => 'Satıcı';

  @override
  String get detailVerifiedDealer => 'Təsdiqlənmiş diler';

  @override
  String get detailYear => 'Buraxılış ili';

  @override
  String get detailMileage => 'Yürüş';

  @override
  String get detailFuel => 'Yanacaq';

  @override
  String get detailTransmission => 'Sürətlər qutusu';

  @override
  String get detailBodyType => 'Ban növü';

  @override
  String get detailEngine => 'Mühərrik';

  @override
  String get detailHorsepower => 'At gücü';

  @override
  String get detailColor => 'Rəng';

  @override
  String get detailLocation => 'Məkan';

  @override
  String get detailNoDescription => 'Təsvir əlavə edilməyib';

  @override
  String get detailRevealPhone => 'Telefonu göstər';

  @override
  String detailCallPhone(String phone) {
    return '$phone nömrəsinə zəng et';
  }

  @override
  String get detailPhoneError => 'Telefon nömrəsini göstərmək mümkün olmadı.';

  @override
  String get detailPhoneCallError => 'Zəng ekranını açmaq mümkün olmadı.';

  @override
  String get detailPhoneRateLimited =>
      'Çox sayda sorğu göndərildi. Bir qədər sonra yenidən yoxlayın.';

  @override
  String get detailShare => 'Elanı paylaş';

  @override
  String get detailShareError => 'Paylaşma panelini açmaq mümkün olmadı.';

  @override
  String get authSignIn => 'Daxil ol';

  @override
  String get authSignInRequired => 'Davam etmək üçün hesabınıza daxil olun.';

  @override
  String get navHome => 'Ana səhifə';

  @override
  String get authTitle => 'Hesaba giriş';

  @override
  String get authPhoneHeadline => 'Mobil nömrənizi daxil edin';

  @override
  String get authCodeHeadline => 'SMS kodunu təsdiqləyin';

  @override
  String get authDescription =>
      'Hesabınıza təhlükəsiz giriş üçün birdəfəlik SMS kodu göndərəcəyik.';

  @override
  String get authPhoneLabel => 'Mobil nömrə';

  @override
  String get authPhoneInvalid => 'Düzgün mobil nömrə daxil edin.';

  @override
  String get authSendCode => 'Kodu göndər';

  @override
  String authCodeSent(String phone) {
    return 'Kod $phone nömrəsinə göndərildi.';
  }

  @override
  String get authChangePhone => 'Nömrəni dəyiş';

  @override
  String get authResendCode => 'Kodu yenidən göndər';

  @override
  String get authCodeLabel => '6 rəqəmli kod';

  @override
  String get authCodeInvalid => '6 rəqəmli kodu tam daxil edin.';

  @override
  String get authVerify => 'Təsdiqlə';

  @override
  String get authOtpInvalid => 'Kod yanlışdır. Yenidən yoxlayın.';

  @override
  String get authOtpExpired => 'Kodun vaxtı keçib. Yeni kod tələb edin.';

  @override
  String get authOtpLimit =>
      'Kod cəhdlərinin limiti bitib. Yeni kod tələb edin.';

  @override
  String get authOtpRateLimit =>
      'Çox sayda sorğu göndərildi. Bir qədər gözləyin.';

  @override
  String get authUnexpectedError =>
      'Giriş zamanı xəta baş verdi. Yenidən yoxlayın.';

  @override
  String get authDismiss => 'Bağla';

  @override
  String get authLogout => 'Çıxış et';

  @override
  String authSignedInAs(String phone) {
    return '$phone nömrəsi ilə daxil olmusunuz';
  }

  @override
  String get favoritesAdd => 'Seçilmişlərə əlavə et';

  @override
  String get favoritesRemove => 'Seçilmişlərdən sil';

  @override
  String get favoritesUpdateError =>
      'Seçilmişlər yenilənmədi. Yenidən cəhd edin.';

  @override
  String get inquiriesTitle => 'Mesajlar';

  @override
  String get inquiriesEmpty => 'Hələ mesajınız yoxdur';

  @override
  String get inquiriesMessageHint => 'Mesajınızı yazın';

  @override
  String get inquiriesSend => 'Göndər';

  @override
  String get inquiriesSendError => 'Mesaj göndərilmədi. Yenidən cəhd edin.';

  @override
  String get inquiriesContactSeller => 'Satıcıya yaz';

  @override
  String get profileTitle => 'Profil';

  @override
  String get profileFirstName => 'Ad';

  @override
  String get profileLastName => 'Soyad';

  @override
  String get profileEmail => 'E-poçt';

  @override
  String get profilePhone => 'Mobil nömrə';

  @override
  String get profileSave => 'Dəyişiklikləri yadda saxla';

  @override
  String get profileSaved => 'Profil məlumatları yeniləndi.';

  @override
  String get profileNameTooLong => 'Ad və soyad 80 simvoldan uzun ola bilməz.';

  @override
  String get profileNameInvalid => 'Ad və soyadda uyğun olmayan simvollar var.';

  @override
  String get profileEmailInvalid => 'Düzgün e-poçt ünvanı daxil edin.';

  @override
  String get profileEmailInUse => 'Bu e-poçt başqa hesabda istifadə olunur.';

  @override
  String get profileNetworkError =>
      'Şəbəkə bağlantısını yoxlayıb yenidən cəhd edin.';

  @override
  String get profileSaveError => 'Profil yenilənmədi. Yenidən cəhd edin.';

  @override
  String get profileListingsTotal => 'Bütün elanlar';

  @override
  String get profileListingsActive => 'Aktiv';

  @override
  String get profileListingsPending => 'Yoxlamada';

  @override
  String get accountDeleteTitle => 'Hesabın silinməsi';

  @override
  String get accountDeleteDescription =>
      'Hesabınız və şəxsi məlumatlarınız geri qaytarılmadan silinəcək.';

  @override
  String get accountDeleteBlocked =>
      'Aktiv elan və ya davam edən biznes prosesi olduğu üçün hesab hazırda silinə bilməz.';

  @override
  String get accountDeleteAction => 'Hesabı sil';

  @override
  String get accountDeleteConfirmTitle => 'Hesabı silmək istəyirsiniz?';

  @override
  String get accountDeleteConfirmDescription =>
      'Təhlükəsizlik üçün mobil nömrənizə birdəfəlik kod göndəriləcək.';

  @override
  String get accountDeleteSendCode => 'Kod göndər';

  @override
  String get accountDeleteCodeTitle => 'Silinməni təsdiqləyin';

  @override
  String get accountDeleteFinalAction => 'Həmişəlik sil';

  @override
  String get legalTitle => 'Məxfilik və hüquqi məlumatlar';

  @override
  String get legalTerms => 'İstifadə şərtləri';

  @override
  String get legalPrivacy => 'Məxfilik siyasəti';

  @override
  String get legalCookies => 'Kuki siyasəti';

  @override
  String get legalOpenError => 'Sənədi brauzerdə açmaq mümkün olmadı.';

  @override
  String get legalDataTitle => 'Mobil tətbiqdə məlumat istifadəsi';

  @override
  String get legalDataDescription =>
      'Avtoline yalnız tətbiqin əsas funksiyalarını təmin etmək və hesabınızı qorumaq üçün lazım olan məlumatları emal edir.';

  @override
  String get legalDataAccount =>
      'Telefon nömrəsi autentifikasiya üçün, təqdim etdiyiniz ad və e-poçt isə profil və əlaqə funksiyaları üçün istifadə olunur.';

  @override
  String get legalDataActivity =>
      'Seçilmiş elanlar, mesajlar və elan fəaliyyətləri hesabınızla sinxronlaşdırılır.';

  @override
  String get legalDataPush =>
      'Bildiriş funksiyası aktiv olduqda Firebase cihaz identifikatoru və push tokeni hesab və elan bildirişlərinin çatdırılması üçün emal edə bilər.';

  @override
  String get notificationsEnable => 'Bildirişləri aktiv et';

  @override
  String get notificationsEnabled => 'Bildirişlər aktivdir';

  @override
  String get notificationsDenied =>
      'Bildirişlər sistem tənzimləmələrində bloklanıb.';

  @override
  String get notificationsOpenSettings => 'Tənzimləmələri aç';

  @override
  String get telemetryConsentTitle => 'Diaqnostika məlumatlarını paylaş';

  @override
  String get telemetryConsentDescription =>
      'Razılıq verdikdə tətbiqin sabitliyini yaxşılaşdırmaq üçün anonim qəza, performans və istifadə hadisələri Firebase-ə göndərilir. Telefon, e-poçt və giriş tokenləri göndərilmir.';

  @override
  String get maintenanceTitle => 'Texniki xidmət aparılır';

  @override
  String get maintenanceDescription =>
      'Avtoline qısa müddətə əlçatan deyil. Bir qədər sonra yenidən yoxlayın.';

  @override
  String get updateRequiredTitle => 'Yeniləmə tələb olunur';

  @override
  String updateRequiredDescription(String version) {
    return 'Davam etmək üçün Avtoline tətbiqini ən azı $version versiyasına yeniləyin.';
  }

  @override
  String get updateRequiredAction => 'Tətbiqi yenilə';

  @override
  String get legalDataStorage =>
      'Giriş tokenləri cihazın təhlükəsiz yaddaşında saxlanılır; kataloq şəkilləri və ictimai məlumatlar performans üçün müvəqqəti keşlənə bilər.';

  @override
  String get legalCanonicalNotice =>
      'Tam və aktual hüquqi mətnlər Avtoline saytında yayımlanır. Aşağıdakı keçidlər həmişə həmin əsas mənbəni açır.';

  @override
  String get authLegalConsent =>
      'Davam etməklə İstifadə şərtlərini qəbul etdiyinizi və Məxfilik siyasəti ilə tanış olduğunuzu təsdiqləyirsiniz.';

  @override
  String get listingCreateTitle => 'Elan yerləşdir';

  @override
  String get listingVehicleStepTitle => 'Avtomobili seçin';

  @override
  String get listingVehicleStepDescription =>
      'Dəqiq məlumat üçün marka və modeli Avtoline kataloqundan seçin.';

  @override
  String get listingYear => 'Buraxılış ili';

  @override
  String get listingContinue => 'Davam et';

  @override
  String get listingSignInRequired =>
      'Elan yerləşdirmək üçün hesabınıza daxil olun.';

  @override
  String get listingGeneration => 'Nəsil';

  @override
  String get listingBodyType => 'Ban növü';

  @override
  String get listingFuelType => 'Yanacaq növü';

  @override
  String get listingGear => 'Ötürücü';

  @override
  String get listingTransmission => 'Sürətlər qutusu';

  @override
  String get listingModification => 'Modifikasiya';

  @override
  String get listingVehicleGroupCore => 'Avtomobil';

  @override
  String get listingVehicleGroupBody => 'Ban növü və nəsil';

  @override
  String get listingVehicleGroupSpecs => 'Xüsusiyyətlər';

  @override
  String get listingAppearanceTitle => 'Görünüş';

  @override
  String get listingMarketTitle => 'Bazar';

  @override
  String get listingExtrasTitle => 'Avadanlıq';

  @override
  String get listingConditionTitle => 'Avtomobilin vəziyyəti';

  @override
  String get listingConditionHasHit => 'Vuruğu var';

  @override
  String get listingConditionHasHitHint =>
      'Detallar dəyişdirilib və ya təmir olunub';

  @override
  String get listingConditionPainted => 'Ranglənib';

  @override
  String get listingConditionPaintedHint => 'Hissələri boyanıb və ya rənglənib';

  @override
  String get listingConditionForParts => 'Qəzalıdır';

  @override
  String get listingConditionForPartsHint =>
      'Təmirə ehtiyacı var və ya ehtiyat hissə üçündür';

  @override
  String get listingVin => 'VIN-kod (istəyə bağlı)';

  @override
  String get listingVinInvalid =>
      'VIN-kod 17 simvoldan ibarət olmalıdır (I, O, Q hərfləri istisna)';

  @override
  String get listingVinWhereToFind => 'VIN-kodu haradan tapmaq olar?';

  @override
  String get listingVinHelpOld =>
      'Köhnə avtomobillərdə VIN-kod mühərrik bölməsində, ön şüşənin altında və ya qapı çərçivəsindəki nişanın üzərində göstərilir.';

  @override
  String get listingVinHelpNew =>
      'Yeni avtomobillərdə VIN-kod adətən texniki pasportda və sığorta sənədlərində qeyd olunur.';

  @override
  String get listingBadgesTitle => 'Elan nişanları';

  @override
  String get listingBarterPossible => 'Barter mümkündür';

  @override
  String get listingCreditAvailable => 'Kreditlə';

  @override
  String get listingCommercialTitle => 'Qiymət və yer';

  @override
  String get listingPrice => 'Qiymət';

  @override
  String get listingCurrency => 'Valyuta';

  @override
  String get listingMileage => 'Yürüş';

  @override
  String get listingMileageUnit => 'Yürüş vahidi';

  @override
  String get listingCondition => 'Avtomobilin vəziyyəti';

  @override
  String get listingConditionNew => 'Yeni';

  @override
  String get listingConditionUsed => 'İşlənmiş';

  @override
  String get listingConditionCertified => 'Sertifikatlı işlənmiş';

  @override
  String get listingBack => 'Geri';

  @override
  String get listingContactTitle => 'Əlaqə məlumatları';

  @override
  String get listingColor => 'Rəng';

  @override
  String get listingContactName => 'Adınız';

  @override
  String get listingContactPhone => 'Telefon (+994XXXXXXXXX)';

  @override
  String get listingContactEmail => 'E-poçt (istəyə bağlı)';

  @override
  String get listingLocation => 'Şəhər';

  @override
  String get listingLocationPlaceholder => 'Şəhər seçin';

  @override
  String get listingDescriptionTitle => 'Təsvir';

  @override
  String get listingDescription => 'Təsvir';

  @override
  String get listingMediaTitle => 'Şəkil və video';

  @override
  String get listingMediaDescription =>
      'Ən az 3, ən çox 25 şəkil əlavə edin. Bir video əlavə etmək olar.';

  @override
  String listingMediaRequiredAnglesTitle(int count, int total) {
    return 'Mütləq bucaqlar: $count/$total';
  }

  @override
  String get listingMediaAngleFront => 'Ön görünüşü';

  @override
  String get listingMediaAngleRear => 'Arxa görünüşü';

  @override
  String get listingMediaAngleDashboard => 'Ön panel';

  @override
  String get listingMediaCamera => 'Şəkil çək';

  @override
  String get listingMediaGallery => 'Qalereyadan seç';

  @override
  String get listingMediaVideo => 'Video seç';

  @override
  String get listingMediaPhotoWarning =>
      'Qadağandır! Skrinşotlar, çərçivəli, bulanıq və maşına aid olmayan şəkillər.';

  @override
  String get listingMediaPhotoLimits => 'Minimum 3 şəkil, maksimum 25 şəkil.';

  @override
  String get listingMediaVideoOptionalBadge => 'İstəyə bağlı';

  @override
  String get listingMediaVideoGuidance =>
      'Üfüqi formatda çəkin. 30-60 saniyə idealdır — ətrafı, salonu və detalları göstərin.';

  @override
  String get listingMediaVideoSpec =>
      'MP4, MOV · 5-90 san. · Maks. 200MB · İstəyə bağlı 1 video';

  @override
  String get listingMediaSummary =>
      'Minimum 3, maksimum 25 şəkil. Video istəyə bağlıdır (1 ədəd, 5-90 san.).';

  @override
  String get listingMediaPrivacy =>
      'Yalnız seçdiyiniz fayllar yüklənir. Şəkillər emal edilərkən metadata saxlanılmır.';

  @override
  String get listingMediaPermissionDenied =>
      'Kamera və ya foto icazəsi verilməyib. Cihaz ayarlarından icazəni aktiv edin.';

  @override
  String get listingMediaPickerError => 'Media seçmək mümkün olmadı.';

  @override
  String get listingMediaDuplicate => 'Bu fayl artıq əlavə edilib.';

  @override
  String get listingMediaTypeError => 'Bu fayl formatı dəstəklənmir.';

  @override
  String get listingMediaSizeError => 'Fayl icazə verilən ölçüdən böyükdür.';

  @override
  String get listingMediaImageLimit => 'Maksimum 25 şəkil əlavə etmək olar.';

  @override
  String get listingMediaVideoLimit => 'Yalnız bir video əlavə etmək olar.';

  @override
  String get listingMediaQueued => 'Yüklənməyə hazırdır';

  @override
  String get listingMediaUploaded => 'Yükləndi';

  @override
  String get listingMediaFailed => 'Yükləmə alınmadı — yenidən cəhd edin';

  @override
  String get listingMediaCancelled => 'Yükləmə dayandırıldı';

  @override
  String get listingMediaUploadAll => 'Hamısını yüklə';

  @override
  String get listingMediaPrimaryPhoto => 'Əsas şəkil';

  @override
  String get listingMediaRemove => 'Sil';

  @override
  String get listingMediaCancel => 'Dayandır';

  @override
  String get listingReviewTitle => 'Elanı yoxlayın';

  @override
  String get listingAgreementPrefix => 'Elanı yerləşdirməklə siz';

  @override
  String get listingAgreementTerms => 'İstifadəçi razılaşması';

  @override
  String get listingAgreementMiddle => 'və';

  @override
  String get listingAgreementRules => 'Elan yerləşdirmə qaydaları';

  @override
  String get listingAgreementSuffix => 'ilə razılaşmış olursunuz.';

  @override
  String get listingModerationNotice =>
      'Elanınız moderasiyadan keçdikdən sonra aktiv olacaq.';

  @override
  String get listingSubmit => 'Elanı göndər';

  @override
  String get listingSubmitError =>
      'Elan göndərilmədi. Məlumatları və internet bağlantısını yoxlayıb yenidən cəhd edin.';

  @override
  String get listingSubmitLoginPrompt =>
      'Elanı dərc etmək üçün mobil nömrənizi təsdiqləyin';

  @override
  String get listingSubmitMediaPending =>
      'Şəkil/video yüklənməsi tamamlanmadı. Yenidən cəhd edin.';

  @override
  String get listingOptionSearchHint => 'Axtarın';

  @override
  String get listingOptionSearchEmpty => 'Nəticə tapılmadı';

  @override
  String get listingOptionClearTooltip => 'Seçimi sıfırla';

  @override
  String get managedListingsTitle => 'Elanlarım';

  @override
  String get managedListingsEmpty => 'Hələ elanınız yoxdur.';

  @override
  String managedListingsCount(int count) {
    return '$count elan';
  }

  @override
  String get managedListingEdit => 'Redaktə et';

  @override
  String get managedListingStatusPending => 'Yoxlanılır';

  @override
  String get managedListingStatusActive => 'Aktiv';

  @override
  String get managedListingStatusSold => 'Satılıb';

  @override
  String get managedListingStatusRejected => 'İmtina edilib';

  @override
  String get managedListingStatusArchived => 'Arxivdə';

  @override
  String managedListingRejectedReason(String reason) {
    return 'İmtina səbəbi: $reason';
  }

  @override
  String get managedListingsLoadMore => 'Daha çox göstər';

  @override
  String get managedListingsLoadError =>
      'Elanlar yüklənmədi. Yenidən cəhd edin.';

  @override
  String get listingEditTitle => 'Elanı redaktə et';

  @override
  String get listingUpdate => 'Dəyişiklikləri göndər';

  @override
  String get managedListingMarkSold => 'Satıldı kimi işarələ';

  @override
  String get managedListingDelete => 'Sil';

  @override
  String get managedListingSoldConfirmTitle => 'Elan satılıb?';

  @override
  String get managedListingSoldConfirmBody =>
      'Elan satıldı kimi işarələnəcək və aktiv axtarış nəticələrindən çıxarılacaq.';

  @override
  String get managedListingDeleteConfirmTitle => 'Elanı silmək?';

  @override
  String get managedListingDeleteConfirmBody =>
      'Bu əməliyyat geri qaytarılmır.';

  @override
  String get managedListingCancel => 'Ləğv et';

  @override
  String get managedListingActionError =>
      'Əməliyyat baş tutmadı. Yenidən cəhd edin.';

  @override
  String get listingAvailableByOrder => 'Sifarişlə';

  @override
  String get listingAvailableByOrderDescription =>
      'Bu marka üzrə sifarişlə satış icazəniz var.';

  @override
  String get listingOrderRequiredTitle => 'İdxalçı elanı — Sifarişlə';

  @override
  String get listingOrderRequiredDescription =>
      'İdxalçı elanları yalnız təsdiqlənmiş markalar üzrə və sifarişlə yerləşdirilir.';

  @override
  String listingMediaMinimumDescription(int count) {
    return 'Minimum $count şəkil əlavə edib bütün faylları yükləyin.';
  }

  @override
  String get listingPolicyLoadError =>
      'Elan yerləşdirmə qaydaları yüklənmədi. İnternet bağlantısını yoxlayıb yenidən cəhd edin.';

  @override
  String get listingPolicyCreationBlocked =>
      'İdxalçı elanlarının yerləşdirilməsi hazırda mümkün deyil. Təsdiqlənmiş markalarınızı və Sifarişlə xidmətinin aktivliyini yoxlayın.';
}
