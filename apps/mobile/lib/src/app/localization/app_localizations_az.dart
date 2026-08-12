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
  String get catalogFilter => 'Filter';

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
  String get catalogMaxPrice => 'Maksimum qiymət';

  @override
  String get catalogApplyFilter => 'Tətbiq et';

  @override
  String get catalogClearFilter => 'Təmizlə';

  @override
  String get catalogPriceOnRequest => 'Qiymət razılaşma ilə';

  @override
  String catalogMileage(String value) {
    return '$value km';
  }
}
