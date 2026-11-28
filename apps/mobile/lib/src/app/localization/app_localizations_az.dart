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
  String get homeBrowseHint => 'Minlərlə avtomobil elanı';

  @override
  String get searchTitle => 'Axtarış';

  @override
  String get searchPlaceholderPrefix => 'Məsələn:';

  @override
  String get searchExample1 => 'Mercedes E200';

  @override
  String get searchExample2 => 'Prius 2015';

  @override
  String get searchExample3 => 'ucuz Kia Sportage';

  @override
  String get searchExample4 => 'BMW X5 2020';

  @override
  String get searchLoading => 'Axtarılır...';

  @override
  String get searchEmpty => 'Nəticə tapılmadı';

  @override
  String get searchClear => 'Sıfırla';

  @override
  String searchResultCount(int count) {
    return '$count elan';
  }

  @override
  String get catalogTitle => 'Avtomobillər';

  @override
  String get catalogFilter => 'Filtr';

  @override
  String get catalogFiltersTitle => 'Filtrlər';

  @override
  String get catalogFilterReset => 'Sıfırla';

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
  String listingModelMatched(String model) {
    return '$model bu qrupdadır';
  }

  @override
  String get catalogFilterPriceRange => 'Qiymət (₼)';

  @override
  String get catalogFilterYearRange => 'İl';

  @override
  String get catalogFilterPriceLabel => 'Qiymət';

  @override
  String get catalogFilterYearLabel => 'Buraxılış ili';

  @override
  String get catalogApplyFilter => 'Axtar';

  @override
  String get catalogClearFilter => 'Təmizlə';

  @override
  String get catalogFilterClearAll => 'Filtrləri təmizlə';

  @override
  String get catalogFilterSectionMain => 'Əsas';

  @override
  String get catalogFilterSectionSpecs => 'Xüsusiyyətlər';

  @override
  String get catalogFilterAnyCity => 'Bütün şəhərlər';

  @override
  String get catalogFilterAdvancedMore => 'Ətraflı axtarış';

  @override
  String get catalogFilterShowCompact => 'Yığcam göstər';

  @override
  String get catalogFilterAvailability => 'Mövcudluq';

  @override
  String get catalogAvailabilityInStock => 'Satışdadır';

  @override
  String get catalogAvailabilityByOrder => 'Sifarişlə';

  @override
  String get catalogFilterSectionTech => 'Texniki parametrlər';

  @override
  String get catalogFilterSectionHistory => 'Vəziyyət';

  @override
  String get catalogFilterSectionOther => 'Digər';

  @override
  String get catalogConditionAll => 'Hamısı';

  @override
  String get catalogConditionNew => 'Yeni';

  @override
  String get catalogConditionUsed => 'İşlənmiş';

  @override
  String get catalogFuelGasoline => 'Benzin';

  @override
  String get catalogFuelDiesel => 'Dizel';

  @override
  String get catalogFuelElectric => 'Elektrik';

  @override
  String get catalogFuelHybrid => 'Hibrid';

  @override
  String get catalogFuelPlugInHybrid => 'Plug-in hibrid';

  @override
  String get catalogFuelLpg => 'Qaz (LPG)';

  @override
  String get catalogFuelCng => 'CNG';

  @override
  String get catalogTransmissionManual => 'Mexaniki';

  @override
  String get catalogTransmissionAutomatic => 'Avtomat';

  @override
  String get catalogTransmissionCvt => 'Variator';

  @override
  String get catalogTransmissionSemiAutomatic => 'Yarıavtomat';

  @override
  String get catalogBodySedan => 'Sedan';

  @override
  String get catalogBodyHatchback => 'Hetçbek';

  @override
  String get catalogBodyWagon => 'Universal';

  @override
  String get catalogBodyCoupe => 'Kupe';

  @override
  String get catalogBodyCabrio => 'Kabriolet';

  @override
  String get catalogBodySuv => 'Offroader / SUV';

  @override
  String get catalogBodyPickup => 'Pikap';

  @override
  String get catalogBodyMinivan => 'Minivan';

  @override
  String get catalogBodyMicrobus => 'Mikroavtobus';

  @override
  String get catalogBodyVan => 'Furqon';

  @override
  String get catalogFilterMileageRange => 'Yürüş (km)';

  @override
  String get catalogFilterEngineRange => 'Mühərrik həcmi (sm³)';

  @override
  String get catalogFilterPowerRange => 'Güc (a.g.)';

  @override
  String get catalogFilterFrom => 'min';

  @override
  String get catalogFilterTo => 'maks';

  @override
  String get catalogFilterFuelType => 'Yanacaq növü';

  @override
  String get catalogFilterTransmission => 'Ötürücü qutusu';

  @override
  String get catalogFilterDrivetrain => 'Ötürücü';

  @override
  String get catalogFilterColor => 'Rəng';

  @override
  String get catalogFilterDoors => 'Qapı sayı';

  @override
  String get catalogFilterSeats => 'Yer sayı';

  @override
  String get catalogFilterMarket => 'Bazar';

  @override
  String get catalogFilterBodyType => 'Ban növü';

  @override
  String get catalogFilterCondition => 'Vəziyyət';

  @override
  String get catalogFilterLocation => 'Şəhər';

  @override
  String get catalogFilterCredit => 'Kredit';

  @override
  String get catalogFilterBarter => 'Barter';

  @override
  String get catalogFilterNoHit => 'Zərbəsiz';

  @override
  String get catalogFilterNoPainted => 'Rənglənməmiş';

  @override
  String get catalogFilterNoForParts => 'Ehtiyat hissəsi üçün deyil';

  @override
  String get catalogFilterVinVerified => 'VIN yoxlanılıb';

  @override
  String get catalogFilterSellerType => 'Satıcı';

  @override
  String get catalogFilterSellerAll => 'Hamısı';

  @override
  String get catalogFilterSellerDealer => 'Salon';

  @override
  String get catalogFilterSellerPrivate => 'Şəxsi';

  @override
  String get catalogFilterSort => 'Sıralama';

  @override
  String get catalogFilterExtras => 'Avadanlıq';

  @override
  String get catalogFilterId => 'Elan ID';

  @override
  String get catalogFilterSuggestLoading => 'Axtarılır…';

  @override
  String get catalogFilterSuggestEmpty => 'Nəticə yoxdur';

  @override
  String get catalogFilterPopularMakes => 'Populyar markalar';

  @override
  String get catalogBadgeAccidentDamaged => 'Qəzalı';

  @override
  String get catalogBadgeAvailableByOrder => 'Sifarişlə';

  @override
  String get catalogBadgeSalon => 'Salon';

  @override
  String get catalogBadgeOfficial => 'Rəsmi';

  @override
  String get catalogBadgeBarter => 'Barter mümkündür';

  @override
  String get catalogBadgeCredit => 'Kreditlə';

  @override
  String get catalogBadgeVin => 'VİN';

  @override
  String catalogPriceApproxAzn(String price) {
    return '≈ $price';
  }

  @override
  String get catalogYearSuffix => 'il';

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
  String detailListingIdShort(int id) {
    return '№ $id';
  }

  @override
  String get detailListingIdCopy => 'Elan nömrəsini kopyala';

  @override
  String get detailListingIdCopied => 'Elan nömrəsi kopyalandı';

  @override
  String get detailYearSuffix => 'il';

  @override
  String get detailKmUnit => 'km';

  @override
  String get detailDescription => 'Təsvir';

  @override
  String get detailSpecifications => 'Xüsusiyyətlər';

  @override
  String get catalogSimilarListings => 'Oxşar elanlar';

  @override
  String get detailSeller => 'Satıcı';

  @override
  String get detailEstimatedPrice => 'Təxmin edilən qiymət';

  @override
  String get detailOfficialOrderNotice =>
      'Stokda yoxdur. Rəsmi nümayəndəlik tərəfindən sifarişlə gətirilir.';

  @override
  String get detailOrderNotice => 'Stokda yoxdur. Sifarişlə gətirilir.';

  @override
  String get detailCustomsIncluded => 'Gömrük rüsumu daxildir';

  @override
  String get detailCustomsNotIncluded => 'Gömrük rüsumu daxil deyil';

  @override
  String get detailSellerPrivateFallback => 'Fərdi';

  @override
  String get detailVerifiedDealer => 'Doğrulanmış diler';

  @override
  String get detailOfficialDistributor => 'Rəsmi nümayəndə';

  @override
  String get dealerCardCta => 'Daha ətraflı';

  @override
  String get dealerProfileTitle => 'Diler profili';

  @override
  String get dealerDirectoryTitle => 'Avtosalonlar';

  @override
  String get dealerDirectorySearchHint => 'Salon axtar';

  @override
  String get autoServicesTitle => 'Salonlar';

  @override
  String get autoServicesBannerTitle => 'Avtosalonunuzu Avtoline-da açın';

  @override
  String get autoServicesBannerDesc =>
      'Pulsuz avtosalon səhifəsi: bütün stok elanlarınız bir yerdə, minlərlə alıcının qarşısında.';

  @override
  String get autoServicesCreatePage => 'Avtosalon yarat';

  @override
  String get dealerDirectoryEmptyTitle => 'Salon tapılmadı';

  @override
  String get dealerDirectoryErrorTitle => 'Salonları yükləmək mümkün olmadı';

  @override
  String dealerListingsCount(int count) {
    return '$count elan';
  }

  @override
  String dealerActiveListingsCount(int count) {
    return '$count aktiv elan';
  }

  @override
  String get dealerListingsSectionTitle => 'Elanlar';

  @override
  String get dealerMakesAll => 'Hamısı';

  @override
  String get dealerListingsLoadError => 'Elanları yükləmək mümkün olmadı';

  @override
  String get dealerNoListings => 'Hazırda aktiv elan yoxdur';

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
  String get detailCondition => 'Vəziyyət';

  @override
  String get detailHasHit => 'Zərbə olub';

  @override
  String get detailAccidentDamaged => 'Qəzalı';

  @override
  String get detailPainted => 'Rənglənib';

  @override
  String get detailForParts => 'Ehtiyat hissəsi üçün';

  @override
  String get detailDoors => 'Qapı sayı';

  @override
  String get detailSeats => 'Yer sayı';

  @override
  String get detailDrivetrain => 'Ban tipi';

  @override
  String get detailMarket => 'Bazar';

  @override
  String get detailYes => 'Bəli';

  @override
  String get detailNo => 'Xeyr';

  @override
  String get detailExtras => 'Əlavələr';

  @override
  String get detailCreditAvailable => 'Kredit mümkündür';

  @override
  String get detailBarterPossible => 'Barter mümkündür';

  @override
  String get detailVinVerified => 'VIN yoxlanılıb';

  @override
  String get detailForPartsWarning => 'Ehtiyat hissəsi üçün satılır';

  @override
  String get detailSafetyDepositWarning =>
      'Avtomobilə baxış keçirmədən beh verməyin.';

  @override
  String get detailSoldBanner => 'Bu elan satılıb';

  @override
  String get detailSoldContactUnavailable =>
      'Satılmış elanla əlaqə saxlamaq mümkün deyil.';

  @override
  String detailViewCount(int count) {
    return '$count baxış';
  }

  @override
  String get detailPublishedAt => 'Dərc olunub';

  @override
  String get dateToday => 'Bu gün';

  @override
  String get dateYesterday => 'Dünən';

  @override
  String listingCardTodayAt(String time) {
    return 'bugün $time';
  }

  @override
  String listingCardYesterdayAt(String time) {
    return 'dünən $time';
  }

  @override
  String get detailNoDescription => 'Təsvir əlavə edilməyib';

  @override
  String get detailRevealPhone => 'Telefonu göstər';

  @override
  String get detailCall => 'Zəng et';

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
  String get detailSellerInfo => 'Satıcı haqqında';

  @override
  String get detailSellerDetails => 'Satıcı məlumatları';

  @override
  String get detailSellerMemberSinceLabel => 'SAYTDA';

  @override
  String detailSellerMemberSinceValue(String year) {
    return '$year-ci ildən';
  }

  @override
  String get detailActiveListingsLabel => 'AKTİV ELANLAR';

  @override
  String detailActiveListingsValue(int count) {
    return '$count Avtomobil';
  }

  @override
  String get detailChooseContactMethod => 'Əlaqə üsulunu seçin';

  @override
  String get detailWhatsappWrite => 'WhatsApp-da yazın';

  @override
  String get detailSendMessage => 'Mesajı göndər';

  @override
  String get detailMessageAbout => 'Sorğu elan haqqında:';

  @override
  String detailMessageTemplate(String title) {
    return 'Salam, $title elanı hələ də aktivdir? Qiymətdə razılaşmaq olar?';
  }

  @override
  String get detailShare => 'Elanı paylaş';

  @override
  String get detailShareError => 'Paylaşma panelini açmaq mümkün olmadı.';

  @override
  String get detailReportAction => 'Elanı şikayət et';

  @override
  String get detailReportAlreadyReported =>
      'Siz bu elanı artıq şikayət etmisiniz';

  @override
  String get detailReportReasonLabel => 'Şikayət səbəbi';

  @override
  String get detailReportReasonRequired => 'Zəhmət olmasa səbəb seçin';

  @override
  String get detailReportReasonSpam => 'Spam / reklam';

  @override
  String get detailReportReasonMisleadingPrice => 'Qiymət aldadıcıdır';

  @override
  String get detailReportReasonAlreadySold => 'Artıq satılıb';

  @override
  String get detailReportReasonFraud => 'Fırıldaqçılıq şübhəsi';

  @override
  String get detailReportReasonInappropriateContent => 'Uyğunsuz məzmun';

  @override
  String get detailReportReasonDuplicateListing => 'Dublikat elan';

  @override
  String get detailReportReasonWrongCategory => 'Yanlış kateqoriya';

  @override
  String get detailReportReasonOther => 'Digər';

  @override
  String get detailReportPlaceholder => 'Problemi qısaca izah edin...';

  @override
  String get detailReportPlaceholderOptional =>
      'Əlavə izahat (istəyə bağlı)...';

  @override
  String get detailReportMessageRequired => 'Zəhmət olmasa qısa izahat yazın';

  @override
  String get detailReportSubmit => 'Göndər';

  @override
  String get detailReportSuccessTitle => 'Şikayətiniz göndərildi';

  @override
  String get detailReportSuccessHint =>
      'Təşəkkür edirik, ən qısa zamanda araşdıracağıq.';

  @override
  String get detailReportError => 'Şikayət göndərilmədi. Yenidən cəhd edin.';

  @override
  String get detailReportAlreadyReportedError =>
      'Siz bu elanı artıq şikayət etmisiniz';

  @override
  String get authSignIn => 'Daxil ol';

  @override
  String get authSignInRequired => 'Davam etmək üçün hesabınıza daxil olun.';

  @override
  String get navHome => 'Ana səhifə';

  @override
  String get navBottomCreate => 'Yeni elan';

  @override
  String get navMenu => 'Menyu';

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
  String get authAccountDisabled => 'Hesab deaktiv edilib';

  @override
  String get authSmsUnavailable => 'SMS göndərilmədi. Bir az sonra cəhd edin.';

  @override
  String get authDismiss => 'Bağla';

  @override
  String get authLogout => 'Çıxış et';

  @override
  String authSignedInAs(String phone) {
    return '$phone nömrəsi ilə daxil olmusunuz';
  }

  @override
  String get favoritesAdd => 'Yadda saxla';

  @override
  String get favoritesRemove => 'Saxlanılanlardan sil';

  @override
  String get favoritesUpdateError =>
      'Saxlanılanlar yenilənmədi. Yenidən cəhd edin.';

  @override
  String get favoritesTitle => 'Saxlanılanlar';

  @override
  String get favoritesErrorTitle => 'Saxlanılanları yükləmək mümkün olmadı';

  @override
  String get favoritesEmptyTitle => 'Saxlanılan elan yoxdur';

  @override
  String get favoritesEmptyDescription =>
      'Bəyəndiyiniz elanları saxlama düyməsinə toxunaraq buraya əlavə edə bilərsiniz.';

  @override
  String get favoritesBrowseCatalog => 'Kataloqa bax';

  @override
  String get inquiriesTitle => 'Mesajlar';

  @override
  String get inquiriesErrorTitle => 'Mesajları yükləmək mümkün olmadı';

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
  String get inquiriesMessageAction => 'Mesaj';

  @override
  String get inquiriesViewListing => 'Elana bax';

  @override
  String get profileTitle => 'Profil';

  @override
  String get profileBusinessSection => 'Biznes';

  @override
  String get profilePersonalSection => 'Şəxsi profil';

  @override
  String get profilePhoneLocked =>
      'Bu, hesaba giriş etdiyiniz nömrədir və dəyişdirilə bilməz.';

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
  String get businessEntryTitle => 'Avtosalon olun';

  @override
  String get businessEntryDescription =>
      'Biznes hesabına keçib elan yerləşdirin.';

  @override
  String get businessTitle => 'Biznes müraciyəti';

  @override
  String get businessShowroomDesc =>
      'Rəsmi diler deyilsinizsə qutunu boş buraxın.';

  @override
  String get businessActivityLabel => 'Fəaliyyət növü';

  @override
  String get businessActivityHint =>
      'Fəaliyyət növü yalnız elan nişanına təsir edir. Təsdiqdən sonra profili doldurub dərc edirsiniz və dilerlər siyahısında görünürsünüz.';

  @override
  String get businessActivityNoSalon => 'Fiziki salonum yoxdur';

  @override
  String get businessTypeShowroom => 'Avtosalon';

  @override
  String get businessOfficialCheckbox => 'Rəsmi nümayəndəyəm (Distributor)';

  @override
  String get businessOfficialHint =>
      'Bir və ya bir neçə markanın rəsmi təmsilçisisinizsə işarələyin. Təsdiqdən sonra yalnız seçdiyiniz markaların elanlarında Rəsmi görünəcək.';

  @override
  String get businessOfficialMakesLabel => 'Rəsmi təmsil etdiyiniz markalar';

  @override
  String get multiSelectPlaceholder => 'Seçin';

  @override
  String multiSelectCount(int count) {
    return '$count seçildi';
  }

  @override
  String get multiSelectConfirm => 'Təsdiqlə';

  @override
  String multiSelectConfirmCount(int count) {
    return 'Təsdiqlə ($count)';
  }

  @override
  String get businessApplicantName => 'Müraciət edən şəxsin adı';

  @override
  String get businessTagline => 'Qısa təsvir';

  @override
  String get businessCompanyName => 'Şirkət adı';

  @override
  String get businessAddress => 'Ünvan';

  @override
  String get businessSectionApplicant => 'Müraciət edən şəxs';

  @override
  String get businessSectionBusiness => 'Avtosalon məlumatları';

  @override
  String get businessPhone => 'Avtosalonun əlaqə nömrəsi';

  @override
  String get businessSectionDetails => 'Ətraflı məlumat';

  @override
  String get businessSectionDetailsHint => 'İş saatları, təsvir, şəkillər';

  @override
  String get businessRegNo => 'Qeydiyyat nömrəsi';

  @override
  String get businessWebsite => 'Veb-sayt';

  @override
  String get businessNotes => 'Şirkət haqqında';

  @override
  String get businessMakesLabel => 'Rəsmi təmsil etdiyiniz markalar';

  @override
  String get businessMakesRequired => 'Ən azı bir marka seçin.';

  @override
  String get businessDocumentsLabel => 'Sənədlər';

  @override
  String get businessDocumentsHint =>
      'Qeydiyyat şəhadətnaməsini və ya digər təsdiqedici sənədi PDF formatında əlavə edin (maksimum 3 MB).';

  @override
  String get businessAddDocument => 'Sənəd əlavə et';

  @override
  String get businessWhatsapp => 'WhatsApp nömrəsi';

  @override
  String get businessWhatsappHint =>
      'Alıcılar sizinlə WhatsApp üzərindən əlaqə saxlaya biləcək.';

  @override
  String get businessOtpPrompt =>
      'Müraciəti göndərmək üçün mobil nömrənizi təsdiqləyin';

  @override
  String get businessSubmit => 'Müraciəti göndər';

  @override
  String get businessSubmitError => 'Müraciəti göndərmək mümkün olmadı.';

  @override
  String get businessAlreadyHasType =>
      'Hesabınız artıq biznes tipinə malikdir. Digər tipə keçmək üçün hesabı silib yenidən müraciət etməlisiniz.';

  @override
  String get businessCompanyNameTaken =>
      'Bu adla artıq bir səhifə var. Başqa ad seçin.';

  @override
  String get mediaImageTooLargeError => 'Şəkil çox böyükdür (maks. 10MB).';

  @override
  String get mediaUnsupportedTypeError =>
      'Yalnız PNG, JPG və WEBP qəbul edilir.';

  @override
  String get mediaDecodeFailedError => 'Boş və ya zədələnmiş şəkil faylı.';

  @override
  String get mediaLogoDimensionsError =>
      'Loqo ən az 120 px, hər tərəfi ən çox 10000 px və ümumilikdə ən çox 40 meqapiksel olmalıdır.';

  @override
  String get mediaCoverDimensionsError =>
      'Örtük ən az 1010×323 px, hər tərəfi ən çox 10000 px və ümumilikdə ən çox 40 meqapiksel olmalıdır.';

  @override
  String get mediaCoverRatioError =>
      'Örtük enli banner olmalıdır: eni hündürlüyündən təxminən 3,1 dəfə böyük (məsələn 2020×646 px).';

  @override
  String get mediaDuplicateImageError =>
      'Bu şəkil artıq əlavə edilib — loqo və örtük şəkilləri arasında (və örtük şəkillərinin öz aralarında) təkrar ola bilməz.';

  @override
  String get businessStatusPending => 'Nəzərdən keçirilir';

  @override
  String get businessStatusApproved => 'Təsdiqlənib';

  @override
  String get businessStatusRejected => 'İmtina edilib';

  @override
  String get businessReapply => 'Yenidən müraciyət et';

  @override
  String get businessReviewNote => 'Rəy';

  @override
  String get businessSubmittedAt => 'Müraciət tarixi';

  @override
  String get businessLoadError => 'Müraciət məlumatı yüklənmədi.';

  @override
  String get salonTitle => 'Avtosalon profili';

  @override
  String get salonLogo => 'Loqo';

  @override
  String get salonChangeLogo => 'Loqo əlavə et';

  @override
  String get salonRemove => 'Sil';

  @override
  String get salonAddCoverPhoto => 'Örtük şəkli əlavə et';

  @override
  String get salonCoverPhotos => 'Örtük şəkillər';

  @override
  String get salonSectionEmpty => 'Doldurulmayıb';

  @override
  String get salonSectionBasic => 'Əsas məlumat';

  @override
  String get salonSectionBasicHint => 'Şirkətinizin rəsmi adı və qısa təsviri';

  @override
  String get salonSectionMedia => 'Loqo və örtük';

  @override
  String get salonSectionMediaHint =>
      'Müştərilərin profildə ilk gördüyü şəkillər';

  @override
  String get salonSectionAbout => 'Haqqında';

  @override
  String get salonSectionAboutHint => 'Şirkətinizi bir neçə cümlə ilə tanıdın';

  @override
  String get salonSectionContact => 'Əlaqə və yerləşmə';

  @override
  String get salonSectionContactHint =>
      'Müştərilər sizi harda tapsın, necə əlaqə saxlasın';

  @override
  String get salonSectionServicesHint =>
      'Müştərilərə təklif etdiyiniz xidmətləri seçin';

  @override
  String salonContactFilledCount(int count, int total) {
    return '$count/$total dolduruldu';
  }

  @override
  String salonServicesSelectedCount(int count) {
    return '$count xidmət seçilib';
  }

  @override
  String get salonHasLogo => 'Loqo var';

  @override
  String salonCoverCount(int count) {
    return '$count şəkil';
  }

  @override
  String get salonLoginPhone => 'Hesabınıza daxil olduğunuz nömrə';

  @override
  String get salonLoginPhoneHint =>
      'Bu nömrə dəyişdirilə bilməz — girişdə istifadə olunur. Aşağıdakı sahələr əlavə, könüllü əlaqə nömrələridir.';

  @override
  String get salonCompanyName => 'Şirkət adı';

  @override
  String get salonTagline => 'Fəaliyyət sahəsi';

  @override
  String get salonTaglineHint =>
      'Qısa sətir, istəyə bağlıdır. Rəsmi ayrıca təsdiqlənir.';

  @override
  String get salonDescription => 'Təsvir';

  @override
  String get salonCity => 'Şəhər';

  @override
  String get salonAddresses => 'Ünvanlar';

  @override
  String get salonAddAddress => 'Ünvan əlavə et';

  @override
  String get salonWebsite => 'Veb-sayt';

  @override
  String get salonPhone => 'Telefon';

  @override
  String get salonWhatsapp => 'WhatsApp';

  @override
  String get salonEmail => 'E-poçt';

  @override
  String get salonWorkingHours => 'İş saatları';

  @override
  String get salonWorkingHoursPlaceholder => 'İş saatlarını seçin';

  @override
  String get salonServices => 'Xidmətlər';

  @override
  String get salonOffersFinancing => 'Kredit';

  @override
  String get salonOffersTradeIn => 'Trade-in';

  @override
  String get salonOffersWarranty => 'Zəmanət';

  @override
  String get salonOffersTestDrive => 'Test-drayv';

  @override
  String get salonSaveDraft => 'Qaralamanı saxla';

  @override
  String get salonSubmit => 'Təsdiqə göndər';

  @override
  String get salonIncomplete =>
      'Təsdiqə göndərmək üçün şirkət adını daxil edin.';

  @override
  String get salonSaveError => 'Salon profili yenilənmədi. Yenidən cəhd edin.';

  @override
  String get salonActivate => 'Aktivləşdir';

  @override
  String get salonDeactivate => 'Deaktiv et';

  @override
  String get salonStatusDraft => 'Qaralama';

  @override
  String get salonStatusPendingReview => 'Nəzərdən keçirilir';

  @override
  String get salonStatusReady => 'Aktivləşdirməyə hazırdır';

  @override
  String get salonStatusActive => 'Aktiv';

  @override
  String get salonChangePending => 'Dəyişiklik nəzərdən keçirilir';

  @override
  String get salonChangePendingDesc =>
      'Dəyişiklikləriniz yoxlanır. Bu müddətdə public profilinizdə əvvəlki təsdiqlənmiş məlumat görünməyə davam edir.';

  @override
  String get salonPendingReviewDesc =>
      'Müraciətiniz yoxlanır. Təsdiqləndikdən sonra profilinizi aktivləşdirə biləcəksiniz.';

  @override
  String get salonReadyDesc =>
      'Profiliniz təsdiqlənib. Ön izləməyə baxın, sonra aktivləşdirin ki, ictimai kataloqda görünsün.';

  @override
  String get salonRejectReason => 'İmtina səbəbi';

  @override
  String get salonPreview => 'Ön izləmə';

  @override
  String get salonPreviewTitle => 'Avtosalon profili — ön izləmə';

  @override
  String get salonPreviewLive => 'Bu profil hazırda ictimai kataloqda görünür.';

  @override
  String get dashboardTitle => 'Ümumi baxış';

  @override
  String get dashboardActiveListings => 'Aktiv';

  @override
  String get dashboardPendingListings => 'Yoxlanılır';

  @override
  String get dashboardViews => 'Baxış';

  @override
  String get dashboardInquiriesThisMonth => 'Sorğular';

  @override
  String get dashboardRecentListings => 'Elanlarım';

  @override
  String get dashboardRecentInquiries => 'Sorğular';

  @override
  String get dashboardViewAll => 'Daha çox';

  @override
  String get dashboardNoResults => 'Nəticə yoxdur.';

  @override
  String get dashboardActivityTitle => 'Elanlarınızın fəaliyyəti';

  @override
  String get dashboardPeriod7d => 'Son 7 gün';

  @override
  String get dashboardPeriod30d => 'Son 30 gün';

  @override
  String get dashboardPeriod90d => 'Son 90 gün';

  @override
  String get dashboardStatViews => 'Baxış';

  @override
  String get dashboardStatPhoneReveals => 'Telefon açılışı';

  @override
  String get dashboardStatFavorites => 'Sevimlilərə əlavə';

  @override
  String get dashboardStatInquiries => 'Sorğu';

  @override
  String get dashboardStatNew => 'yeni';

  @override
  String get dashboardStatNoChange => 'dəyişməyib';

  @override
  String get dashboardStatVsPrevious => 'əvvəlki dövrə görə';

  @override
  String get dashboardStatsLast30 => 'Son 30 gün';

  @override
  String get dashboardStatsOpen => 'Statistika';

  @override
  String get statsColViews => 'Baxış';

  @override
  String get statsColPhone => 'Telefon';

  @override
  String get statsColFavorites => 'Sevimli';

  @override
  String get statsColInquiries => 'Sorğu';

  @override
  String get marketPriceBelow => 'Bazardan ucuz';

  @override
  String get marketPriceMarket => 'Bazar qiymətində';

  @override
  String get marketPriceAbove => 'Bazardan baha';

  @override
  String marketPriceMedian(int count, String price) {
    return 'Oxşar $count elanın median qiyməti: $price';
  }

  @override
  String dashboardStatsLoadFailed(String reason) {
    return 'Statistika yüklənmədi: $reason';
  }

  @override
  String get managedListingStatusDraft => 'Qaralama';

  @override
  String get managedListingDraftHint => 'Qaralama — hələ heç kim görmür.';

  @override
  String get managedListingPublishDraft => 'Foto əlavə et və yayımla';

  @override
  String get managedListingsImportHint =>
      'Toplu yükləmə (Excel/CSV) kompüterdən: avtoline.az → Panel → Toplu yüklə';

  @override
  String get listingEditDraftBanner =>
      'Bu elan qaralamadır: foto əlavə edib \"Yayımla\" basanda yoxlamaya gedəcək.';

  @override
  String get listingEditPublishDraft => 'Yayımla';

  @override
  String bulkSelected(int count) {
    return '$count seçildi';
  }

  @override
  String get bulkSelect => 'Seç';

  @override
  String get bulkMarkSold => 'Satıldı';

  @override
  String get bulkBump => 'İrəli çək';

  @override
  String get bulkChangePrice => 'Qiyməti dəyiş';

  @override
  String get bulkDelete => 'Sil';

  @override
  String bulkDeleteConfirm(int count) {
    return '$count elan silinsin? Bu geri qaytarılmır.';
  }

  @override
  String get bulkCancel => 'Ləğv et';

  @override
  String get bulkPriceTitle => 'Seçilmiş elanların qiyməti';

  @override
  String get bulkPricePercent => 'Faizlə (%)';

  @override
  String get bulkPriceAmount => 'Məbləğlə';

  @override
  String get bulkPriceValue => 'Dəyişiklik';

  @override
  String get bulkPriceHint => 'Mənfi rəqəm ucuzlaşdırır: -5 (%) və ya -500';

  @override
  String get bulkPriceReview =>
      'Qiyməti dəyişən aktiv elanlar yenidən yoxlamaya gedəcək (qaralamalar getmir).';

  @override
  String get bulkPriceBelowZero => 'Yeni qiymət sıfırdan böyük olmalıdır.';

  @override
  String get bulkApply => 'Tətbiq et';

  @override
  String bulkDone(int count) {
    return '$count elan yeniləndi';
  }

  @override
  String get bulkFailedTitle => 'Bu elanlarda alınmadı';

  @override
  String bulkFailedItem(String title, String reason) {
    return '$title: $reason';
  }

  @override
  String get bulkReasonNotApplicable =>
      'əməliyyat elanın indiki statusuna uyğun deyil';

  @override
  String get bulkReasonPriceInvalid => 'yeni qiymət sıfırdan böyük olmalıdır';

  @override
  String get bulkReasonBumpCooldown =>
      '24 saat keçməyib, irəli çəkmək hələ olmur';

  @override
  String get bulkReasonNotOwned => 'elan sizin deyil';

  @override
  String get inquiryStageNew => 'Yeni';

  @override
  String get inquiryStageContacted => 'Əlaqə saxlanıldı';

  @override
  String get inquiryStageNegotiating => 'Danışıqda';

  @override
  String get inquiryStageSold => 'Satıldı';

  @override
  String get inquiryStageClosed => 'Bağlandı';

  @override
  String get inquiryStageAll => 'Hamısı';

  @override
  String inquiryStageWithCount(String stage, int count) {
    return '$stage · $count';
  }

  @override
  String get inquiryDealerSheetTitle => 'Mərhələ və qeyd';

  @override
  String get inquiryDealerNoNote => 'Qeyd yoxdur';

  @override
  String get inquiryDealerEdit => 'Dəyiş';

  @override
  String get replyTemplatesShort => 'Şablonlar';

  @override
  String get inquiryDealerNote => 'Qeyd';

  @override
  String get inquiryDealerNoteHint =>
      'Yalnız siz görürsünüz — alıcıya göstərilmir.';

  @override
  String get inquiryDealerSave => 'Yadda saxla';

  @override
  String get inquiryDealerSaved => 'Saxlanıldı';

  @override
  String inquiryDealerSaveFailed(String reason) {
    return 'Saxlanılmadı: $reason';
  }

  @override
  String get inquiryMarkCarSoldTitle => 'Elanı da \"Satıldı\" edək?';

  @override
  String get inquiryMarkCarSoldBody =>
      'Bu sorğu satışla bitdi. Elan da \"Satıldı\" kimi qeyd olunsun?';

  @override
  String get inquiryMarkCarSoldYes => 'Bəli, elanı satıldı et';

  @override
  String get inquiryInsertTemplate => 'Şablon';

  @override
  String get inquiryNoTemplates => 'Hələ şablon yoxdur.';

  @override
  String get replyTemplatesTitle => 'Tez cavab şablonları';

  @override
  String get replyTemplatesIntro =>
      'Tez-tez yazdığınız cavablar. Mesaj yazarkən \"Şablon\" ilə daxil olur — göndərməzdən əvvəl dəyişə bilərsiniz.';

  @override
  String get replyTemplatesAdd => 'Şablon əlavə et';

  @override
  String get replyTemplatesName => 'Ad';

  @override
  String get replyTemplatesText => 'Mətn';

  @override
  String get replyTemplatesDelete => 'Sil';

  @override
  String replyTemplatesDeleteConfirm(String title) {
    return '\"$title\" şablonu silinsin?';
  }

  @override
  String replyTemplatesCount(int count) {
    return '$count / 20';
  }

  @override
  String get replyTemplatesEmpty => 'Hələ şablon yoxdur. Nümunə ilə başlayın:';

  @override
  String get replyTemplatesSampleAvailableTitle => 'Satışdadır';

  @override
  String get replyTemplatesSampleAvailableBody =>
      'Salam! Maşın hələ satışdadır. Baxmaq üçün gəlməyinizi gözləyirik.';

  @override
  String get replyTemplatesSampleAddressTitle => 'Ünvan';

  @override
  String get replyTemplatesSampleAddressBody =>
      'Salonumuzun ünvanı: … İş saatları: 10:00–19:00.';

  @override
  String get replyTemplatesSampleCreditTitle => 'Kredit';

  @override
  String get replyTemplatesSampleCreditBody =>
      'Bu maşını kreditlə də ala bilərsiniz. Şərtlər üçün zəng edin.';

  @override
  String get replyTemplatesManage => 'Şablonları idarə et';

  @override
  String get teamTitle => 'Komanda';

  @override
  String get teamIntro =>
      'Salonunuzda işləyən insanlar. Hər kəs öz telefonu ilə daxil olur.';

  @override
  String get teamRoleOwner => 'Sahib';

  @override
  String get teamRoleManager => 'Menecer';

  @override
  String get teamRoleStaff => 'Satıcı';

  @override
  String get teamRoleManagerHint =>
      'Elanları silə, toplu işləyə, satıcı dəvət edə bilər';

  @override
  String get teamRoleStaffHint =>
      'Elan yaradır və redaktə edir, sorğulara cavab verir';

  @override
  String teamCount(int count, int max) {
    return '$count / $max';
  }

  @override
  String get teamInvitations => 'Gözləyən dəvətlər';

  @override
  String get teamInvite => 'Dəvət et';

  @override
  String get teamPhone => 'Telefon nömrəsi';

  @override
  String get teamSend => 'Dəvət göndər';

  @override
  String get teamSmsFailed => 'SMS göndərilmədi';

  @override
  String get teamResend => 'Yenidən göndər';

  @override
  String get teamCancel => 'Ləğv et';

  @override
  String get teamRemove => 'Komandadan çıxar';

  @override
  String teamRemoveConfirm(String name) {
    return '$name komandadan çıxarılsın? Salona girişi dərhal bağlanır.';
  }

  @override
  String get teamLeave => 'Komandadan çıx';

  @override
  String get teamLeaveConfirm =>
      'Salonun komandasından çıxırsınız? Girişiniz dərhal bağlanır.';

  @override
  String get teamInvited => 'Dəvət göndərildi';

  @override
  String teamActionFailed(String reason) {
    return 'Alınmadı: $reason';
  }

  @override
  String get teamYou => 'siz';

  @override
  String teamCreatedBy(String name) {
    return 'Yaradan: $name';
  }

  @override
  String get teamMyInvitationsTitle => 'Komandaya dəvətlər';

  @override
  String get teamMyInvitationsNone => 'Sizə açıq dəvət yoxdur.';

  @override
  String teamMyInvitationAs(String salon, String role) {
    return '$salon — $role';
  }

  @override
  String get teamAccept => 'Qəbul et';

  @override
  String get teamDecline => 'İmtina et';

  @override
  String get teamAccepted => 'Komandaya qoşuldunuz.';

  @override
  String get listingStatsTitle => 'Elan statistikası';

  @override
  String get listingStatsEmpty =>
      'Bu dövrdə hələ fəaliyyət yoxdur. Elan yayımda olduqca baxışlar və zənglər burada görünəcək.';

  @override
  String get listingStatsChartLabel => 'Gün üzrə baxış və telefon açılışı';

  @override
  String get listingStatsDay => 'Gün';

  @override
  String get notificationPrefWeeklyReport => 'Həftəlik hesabat';

  @override
  String get notificationPrefWeeklyReportHint =>
      'Hər bazar ertəsi keçən həftənin baxış, zəng və sorğu sayı';

  @override
  String notificationPrefSaveFailed(String reason) {
    return 'Ayar yadda saxlanılmadı: $reason';
  }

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
  String get legalLaw => 'Faydalı qanunlar';

  @override
  String get helpTitle => 'Kömək';

  @override
  String get helpGroupHelp => 'Kömək';

  @override
  String get helpGroupCompany => 'Şirkət';

  @override
  String get helpGroupShowroom => 'Avtosalon';

  @override
  String get helpAbout => 'Haqqımızda';

  @override
  String get helpContact => 'Əlaqə';

  @override
  String get helpBlog => 'Bloq';

  @override
  String get helpResources => 'Xarici resurslar';

  @override
  String get helpFaq => 'Tez-tez verilən suallar';

  @override
  String get helpSafety => 'Alıcı təhlükəsizliyi';

  @override
  String get helpPostingRules => 'Qaydalar';

  @override
  String get helpCustomsCalculator => 'Gömrük kalkulyatoru';

  @override
  String get helpDealersHelp => 'Avtosalonlar üçün';

  @override
  String get helpCanonicalNotice =>
      'Bu səhifələr Avtoline saytında yayımlanır və həmişə ən son versiyası brauzerdə açılır.';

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
  String get notificationsListTitle => 'Bildirişlər';

  @override
  String get notificationsErrorTitle => 'Bildirişləri yükləmək mümkün olmadı';

  @override
  String get notificationsMarkAllRead => 'Hamısını oxunmuş et';

  @override
  String get notificationsEmptyTitle => 'Bildiriş yoxdur';

  @override
  String get notificationsEnabled => 'Bildirişlər aktivdir';

  @override
  String get notificationsDenied =>
      'Bildirişlər sistem tənzimləmələrində bloklanıb.';

  @override
  String get notificationsOpenSettings => 'Tənzimləmələri aç';

  @override
  String get settingsTitle => 'Tənzimləmələr';

  @override
  String get settingsLanguageSection => 'Dil';

  @override
  String get settingsThemeSection => 'Görünüş';

  @override
  String get settingsThemeSystem => 'Sistem';

  @override
  String get settingsThemeLight => 'İşıqlı';

  @override
  String get settingsThemeDark => 'Qaranlıq';

  @override
  String get settingsAppVersion => 'Versiya';

  @override
  String get settingsSecuritySection => 'Təhlükəsizlik';

  @override
  String get settingsLogoutAll => 'Bütün cihazlardan çıx';

  @override
  String get settingsLogoutAllDescription =>
      'Hesabınıza daxil olunmuş bütün cihazlardan — bu cihaz da daxil — çıxış edin. Telefonunuz və ya kompüteriniz itibsə, ya başqasının əlinə keçibsə, bundan istifadə edin.';

  @override
  String get settingsLogoutAllConfirmTitle => 'Bütün cihazlardan çıxılsın?';

  @override
  String get settingsLogoutAllConfirmMessage =>
      'Telefon, planşet, kompüter — hesabınız açıq olan hər yerdə çıxış ediləcək. Yenidən daxil olmaq üçün SMS kodu lazım olacaq.';

  @override
  String get settingsLogoutAllDone => 'Bütün cihazlardan çıxış edildi';

  @override
  String get settingsLogoutAllNetworkError =>
      'Şəbəkə yoxdur — heç bir cihazdan çıxış edilmədi. Bağlantını yoxlayıb yenidən cəhd edin.';

  @override
  String settingsLogoutAllError(String code) {
    return 'Çıxış alınmadı, hələ daxil olmusunuz. Yenidən cəhd edin. (xəta: $code)';
  }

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
  String get listingFreeNote => 'Elan yerləşdirmək pulsuzdur';

  @override
  String get listingInfoTitle => 'Elan yerləşdirmə haqqında';

  @override
  String get listingLimitsNote =>
      'Limitlər: saatda 5, gündə 10 yeni elan; eyni anda ən çox 5 gözləmədə.';

  @override
  String get listingLimitsNoteDealer =>
      'Aktiv salon: saatda 50, gündə 200 yeni elan; eyni anda ən çox 50 gözləmədə. Salon hələ aktiv deyilsə: saatda 5, gündə 10, ən çox 5 gözləmədə.';

  @override
  String get listingInfoDescription =>
      'Məlumatları doldurun, şəkilləri yükləyin və elanı yoxlayın. Komissiya yoxdur.';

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
  String get listingEngineSize => 'Mühərrik (L)';

  @override
  String get listingEngineSizeHint => '2.0';

  @override
  String get listingEngineSizeCc => 'Mühərrik (sm³)';

  @override
  String get listingEngineSizeSelectHint => 'Mühərrikin həcmini seçin';

  @override
  String get listingHorsepower => 'At gücü';

  @override
  String get listingHorsepowerHint => '150';

  @override
  String get listingBatteryCapacity => 'Batareyanın tutumu (kWh)';

  @override
  String get listingBatteryCapacityHint => '56';

  @override
  String get listingGear => 'Ötürücü';

  @override
  String get listingTransmission => 'Sürətlər qutusu';

  @override
  String get listingModification => 'Modifikasiya';

  @override
  String get listingSeats => 'Yerlərin sayı';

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
  String listingPriceOutlierWarning(String min, String max) {
    return 'Qiymət bənzər elanların $min–$max aralığından kənardadır. Elan moderasiyaya göndəriləcək.';
  }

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
  String get listingContactPhoneInvalid =>
      'Düzgün mobil və ya şəhər nömrəsi daxil edin (məs: 050 123 45 67, 012 345 67 89).';

  @override
  String get listingContactDealerLocked =>
      'Salon adı və nömrəsi elan üzrə dəyişdirilə bilmir.';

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
  String get listingMediaVideo => 'Video';

  @override
  String get listingMediaGalleryVideo => 'Qalereya';

  @override
  String get listingMediaRecordVideo => 'Video çək';

  @override
  String get listingMediaPhotoWarning =>
      'Qadağandır! Skrinşotlar, çərçivəli, bulanıq və avtomobilə aid olmayan şəkillər.';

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
      'Kamera, mikrofon və ya foto icazəsi verilməyib. Cihaz ayarlarından icazəni aktiv edin.';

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
  String get listingMediaErrorUnsupportedType => 'Dəstəklənməyən fayl formatı';

  @override
  String get listingMediaErrorImageTooLarge =>
      'Şəkil çox böyükdür (maks. 10 MB)';

  @override
  String get listingMediaErrorVideoTooLarge =>
      'Video çox böyükdür (maks. 200 MB)';

  @override
  String listingMediaErrorImageDimensions(
    String width,
    String height,
    String min,
    String max,
  ) {
    return 'Şəklin ölçüsü $width×${height}px — tələb olunan aralıq: ${min}px - ${max}px (ən qısa/uzun kənar)';
  }

  @override
  String get listingMediaErrorImageBlurry =>
      'Şəkil çox bulanıqdır — daha aydın şəkil yükləyin';

  @override
  String get listingMediaErrorImageFramed =>
      'Çərçivəli və ya bəzəkli şəkillər qəbul edilmir';

  @override
  String get listingMediaErrorImageScreenshot =>
      'Skrinşot və ekran şəkilləri qəbul edilmir';

  @override
  String get listingMediaErrorDecodeFailed =>
      'Fayl oxuna bilmədi — zədəli ola bilər. Başqa fayl sınayın.';

  @override
  String get listingMediaErrorStorageReadFailed =>
      'Fayl yoxlanıla bilmədi. Bir az sonra yenidən cəhd edin.';

  @override
  String get listingMediaErrorProbeFailed =>
      'Faylın keyfiyyəti yoxlanıla bilmədi. Başqa fayl sınayın.';

  @override
  String get listingMediaErrorNotFound => 'Media tapılmadı';

  @override
  String get listingMediaErrorRateLimit =>
      'Qısa müddətdə çox sayda fayl yükləmə sorğusu göndərdiniz. Bir qədər gözləyib yenidən cəhd edin.';

  @override
  String get listingMediaErrorNetwork =>
      'İnternet bağlantısı kəsildi. Bağlantınızı yoxlayıb yenidən cəhd edin.';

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
  String get listingMediaDurationError =>
      'Video 5-600 saniyə aralığında olmalıdır.';

  @override
  String get listingMediaTrimTitle => 'Videonu kəsin';

  @override
  String listingMediaTrimDescription(String max) {
    return 'Elanda istifadə olunacaq hissəni seçin (maksimum $max san.). Heç nə dəyişməsəniz, tam video yüklənəcək.';
  }

  @override
  String listingMediaTrimSelected(String seconds, String max) {
    return 'Seçilib: ${seconds}s / ${max}s maks.';
  }

  @override
  String get listingMediaTrimStart => 'Başlanğıc';

  @override
  String get listingMediaTrimEnd => 'Son';

  @override
  String get listingMediaTrimPlay => 'Seçilmiş hissəni oynat';

  @override
  String get listingMediaTrimPause => 'Dayandır';

  @override
  String get listingMediaTrimConfirm => 'Təsdiqlə və yüklə';

  @override
  String get listingMediaTrimCancel => 'Ləğv et';

  @override
  String get listingMediaTrimProcessing => 'Kəsilir...';

  @override
  String get listingMediaTrimProcessingHint =>
      'Video kəsilir və yüklənir — bu bir neçə saniyə çəkə bilər, səhifəni tərk etməyin.';

  @override
  String get listingMediaTrimFailed =>
      'Video kəsilərkən xəta baş verdi. Yenidən cəhd edin.';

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
  String get listingSubmitErrorRateLimit =>
      'Elan yaratma limitinə çatdınız (saatlıq və ya gündəlik). Bir az sonra yenidən cəhd edin.';

  @override
  String get listingSubmitErrorPendingLimit =>
      'Gözləmədə olan elan limitinə çatdınız. Mövcud elanlar yoxlanılana qədər gözləyin.';

  @override
  String get listingSubmitErrorDuplicate =>
      'Bu avtomobil üçün oxşar elan artıq mövcuddur.';

  @override
  String get listingSubmitErrorAccountDisabled =>
      'Hesabınız deaktiv edilib — elan yerləşdirmək olmur.';

  @override
  String get listingSubmitErrorDealerDisabled =>
      'Bu salonun hesabı admin tərəfindən bloklanıb — salon adından əməliyyat etmək olmur.';

  @override
  String get listingSubmitErrorDealerPermission =>
      'Bu əməliyyat sizin rolunuz üçün deyil — salonun sahibi və ya menecerindən xahiş edin.';

  @override
  String get listingSubmitErrorOrderNotAuthorized =>
      'Bu marka üçün sifarişlə elan vermək səlahiyyətiniz yoxdur.';

  @override
  String get listingSubmitErrorOrderDisabled =>
      'Sifarişlə elanlar hazırda aktiv deyil.';

  @override
  String get listingSubmitErrorOrderMinPhotos =>
      'Sifarişlə elan üçün ən azı 7 şəkil lazımdır.';

  @override
  String get listingSubmitErrorNewConditionConflict =>
      '0 km olan yeni avtomobil qəzalı, rənglənmiş və ya hissə üçün ola bilməz.';

  @override
  String get listingSubmitErrorNameProfane =>
      'Adda təhqiredici və ya uyğunsuz söz ola bilməz.';

  @override
  String get listingSubmitErrorNotOwned => 'Bu elan sizə aid deyil.';

  @override
  String get listingSubmitErrorMediaNotAuthorized =>
      'Şəkillərdən biri bu elana əlavə edilə bilmir. Şəkilləri silib yenidən yükləyin.';

  @override
  String get listingSubmitErrorInvalid =>
      'Bəzi məlumatlar server tərəfindən qəbul edilmədi. Sahələri yoxlayıb yenidən cəhd edin.';

  @override
  String get listingSubmitErrorNetwork =>
      'İnternet bağlantısı yoxdur. Bağlantını yoxlayıb yenidən cəhd edin.';

  @override
  String get listingSubmitErrorSessionExpired =>
      'Sessiyanın vaxtı bitib. Yenidən daxil olub elanı göndərin.';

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
  String get managedListingStatusExpired => 'Müddəti bitib';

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
  String get managedListingBumpAction => 'İrəli çək';

  @override
  String managedListingBumpAvailableAt(String time) {
    return '$time-də yenidən';
  }

  @override
  String get managedListingBumpSuccess => 'Elan irəli çəkildi';

  @override
  String get managedListingReactivateAction => 'Yenidən aktivləşdir';

  @override
  String get managedListingReactivateSuccess => 'Elan yenidən aktivləşdirildi';

  @override
  String get listingAvailableByOrder => 'Sifarişlə';

  @override
  String get listingAvailableByOrderDescription =>
      'Bu marka üzrə sifarişlə satış icazəniz var.';

  @override
  String get listingCustomsTitle => 'Gömrük avtomatik hesablanır';

  @override
  String get listingCustomsHint =>
      'Qiymət sahəsinə avtomobilin Bakıya çatdırılmış qiymətini (Bakı təhvili, gömrüksüz) yazın. Gömrük rüsumunu sistem özü hesablayır — sizdən yalnız avtomobilin haradan gətirildiyini seçmək tələb olunur.';

  @override
  String get listingCustomsInfo =>
      'Gömrük rüsumu Dövlət Gömrük Komitəsinin rəsmi kalkulyatoru ilə hesablanır: buraxılış ili, yanacaq növü, mühərrik həcmi, qiymət və avtomobilin haradan gətirildiyi nəzərə alınır. Elan yadda saxlananda məbləğ serverdə yenidən hesablanır. Alıcı elanda «Qiymət nədən ibarətdir» blokunda Bakı təhvilini və gömrüyü, böyük qiymət kimi isə ≈ Bakı təhvili + gömrük görür.';

  @override
  String get listingCustomsOriginOtherDesc =>
      'Avropa, ABŞ, Koreya, Çin, Yaponiya, BƏƏ və s. İdxal rüsumu tətbiq olunur — sifarişlə avtomobillərin əksəriyyəti bu qrupdadır.';

  @override
  String get listingCustomsOriginFreeTradeDesc =>
      'Avtomobil həm azad ticarət ölkəsində istehsal olunub, həm də oradan gətirilirsə idxal rüsumu tutulmur.';

  @override
  String get listingCustomsBuyerSees => 'Alıcı elanda görəcək';

  @override
  String get listingCustomsHeadline => 'Elanın qiyməti';

  @override
  String get listingCustomsFreeTradeCountries =>
      'Azad ticarət sazişi olan ölkələr: Rusiya, Gürcüstan, Moldova, Ukrayna, Özbəkistan, Türkmənistan, Qazaxıstan, Qırğızıstan, Tacikistan. Avtomobil həm bu ölkədə istehsal olunubsa, həm də oradan gətirilirsə idxal rüsumu tutulmur.';

  @override
  String get listingCustomsInfoTitle => 'Necə hesablanır';

  @override
  String get listingCustomsOriginLabel => 'Avtomobil haradan gətirilir?';

  @override
  String get listingCustomsOriginOther => 'Digər ölkələr';

  @override
  String get listingCustomsOriginFreeTrade => 'Azad ticarət ölkəsi';

  @override
  String get listingCustomsNeedsSpecs =>
      'Gömrüyü görmək üçün il, yanacaq növü, mühərrik həcmi və qiyməti doldurun.';

  @override
  String get listingCustomsLoading => 'Gömrük hesablanır…';

  @override
  String get listingCustomsUnavailable =>
      'Gömrük kalkulyatoru hazırda cavab vermir — məbləğ elan dərc olunduqdan sonra avtomatik hesablanacaq.';

  @override
  String get orderPriceTitle => 'Qiymət nədən ibarətdir';

  @override
  String get orderPriceDelivery => 'Bakı təhvili';

  @override
  String get orderPriceCustoms => 'Gömrük xərcləri';

  @override
  String get orderPriceCustomsPending => 'Gömrük xərcləri hesablanır…';

  @override
  String get orderPriceCityAbroad => 'Xaricdən gətirilir';

  @override
  String get listingOrderRequiredTitle => 'Sifarişlə elan';

  @override
  String get listingOrderRequiredDescription =>
      'Bu elan yalnız sifarişlə və təsdiqlənmiş markalar üzrə yerləşdirilir.';

  @override
  String listingMediaMinimumDescription(int count) {
    return 'Minimum $count şəkil əlavə edib bütün faylları yükləyin.';
  }

  @override
  String get listingPolicyLoadError =>
      'Elan yerləşdirmə qaydaları yüklənmədi. İnternet bağlantısını yoxlayıb yenidən cəhd edin.';

  @override
  String get listingPolicyCreationBlocked =>
      'Elan yerləşdirmək hazırda mümkün deyil. Təsdiqlənmiş markalarınızı və Sifarişlə xidmətinin aktivliyini yoxlayın.';
}
