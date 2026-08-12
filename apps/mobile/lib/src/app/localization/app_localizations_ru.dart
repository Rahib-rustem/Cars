// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Russian (`ru`).
class AppLocalizationsRu extends AppLocalizations {
  AppLocalizationsRu([String locale = 'ru']) : super(locale);

  @override
  String get appTitle => 'Avtoline';

  @override
  String get homeHeadline => 'Мир автомобилей в одном месте';

  @override
  String get homeDescription =>
      'Находите автомобильные объявления с удобством.';

  @override
  String get browseListings => 'Смотреть объявления';
}
