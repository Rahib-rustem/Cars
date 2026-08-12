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

  @override
  String get detailTitle => 'Listing details';

  @override
  String get detailDescription => 'Description';

  @override
  String get detailSpecifications => 'Specifications';

  @override
  String get detailSeller => 'Seller';

  @override
  String get detailVerifiedDealer => 'Verified dealer';

  @override
  String get detailYear => 'Model year';

  @override
  String get detailMileage => 'Mileage';

  @override
  String get detailFuel => 'Fuel';

  @override
  String get detailTransmission => 'Transmission';

  @override
  String get detailBodyType => 'Body type';

  @override
  String get detailEngine => 'Engine';

  @override
  String get detailHorsepower => 'Horsepower';

  @override
  String get detailColor => 'Color';

  @override
  String get detailLocation => 'Location';

  @override
  String get detailNoDescription => 'No description provided';

  @override
  String get detailRevealPhone => 'Show phone';

  @override
  String detailCallPhone(String phone) {
    return 'Call $phone';
  }

  @override
  String get detailPhoneError => 'Unable to show the phone number.';

  @override
  String get detailPhoneCallError => 'Unable to open the phone dialer.';

  @override
  String get detailPhoneRateLimited =>
      'Too many requests. Please try again later.';

  @override
  String get detailShare => 'Share listing';

  @override
  String get detailShareError => 'Unable to open the share sheet.';
}
