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
}
