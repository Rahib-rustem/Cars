// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for English (`en`).
class AppLocalizationsEn extends AppLocalizations {
  AppLocalizationsEn([String locale = 'en']) : super(locale);

  @override
  String get appTitle => 'Avtoline';

  @override
  String get homeHeadline => 'The automotive world in one place';

  @override
  String get homeDescription => 'Discover vehicle listings with ease.';

  @override
  String get browseListings => 'Browse listings';

  @override
  String get catalogTitle => 'Vehicles';

  @override
  String get catalogFilter => 'Filter';

  @override
  String get catalogEmptyTitle => 'No matching listings';

  @override
  String get catalogEmptyDescription => 'Adjust the filters and try again.';

  @override
  String get catalogErrorTitle => 'Unable to load listings';

  @override
  String get catalogOfflineTitle => 'No internet connection';

  @override
  String get catalogRetry => 'Try again';

  @override
  String get catalogLoadMore => 'Show more';

  @override
  String get catalogPartialError =>
      'New listings could not be loaded. Showing current results.';

  @override
  String get catalogMake => 'Make';

  @override
  String get catalogModel => 'Model';

  @override
  String get catalogMinYear => 'Minimum year';

  @override
  String get catalogMaxPrice => 'Maximum price';

  @override
  String get catalogApplyFilter => 'Apply';

  @override
  String get catalogClearFilter => 'Clear';

  @override
  String get catalogPriceOnRequest => 'Price on request';

  @override
  String catalogMileage(String value) {
    return '$value km';
  }
}
