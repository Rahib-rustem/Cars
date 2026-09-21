import 'package:intl/intl.dart';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';

final class CatalogFilterChipDisplay {
  const CatalogFilterChipDisplay({required this.key, required this.label});

  final String key;
  final String label;
}

/// Human-readable removable chips — mirrors web `getActiveFilterChips`.
List<CatalogFilterChipDisplay> catalogFilterChipDisplays(
  CatalogFilter filter,
  AppLocalizations l10n,
) {
  final chips = <CatalogFilterChipDisplay>[];
  void add(String key, String label) =>
      chips.add(CatalogFilterChipDisplay(key: key, label: label));

  if (filter.id case final id?) {
    add('id', '${l10n.catalogFilterId}: $id');
  }
  if (filter.make case final make?) add('make', '${l10n.catalogMake}: $make');
  if (filter.model case final model?) {
    add('model', '${l10n.catalogModel}: $model');
  }
  if (filter.location case final location?) {
    add('location', '${l10n.catalogFilterLocation}: $location');
  }
  if (filter.priceMin != null || filter.priceMax != null) {
    final format = NumberFormat.decimalPattern(l10n.localeName);
    final from = filter.priceMin != null ? format.format(filter.priceMin) : '…';
    final to = filter.priceMax != null ? format.format(filter.priceMax) : '…';
    add('price', '${l10n.catalogFilterPriceLabel}: $from–$to ₼');
  }
  if (filter.yearMin != null || filter.yearMax != null) {
    final from = filter.yearMin?.toString() ?? '…';
    final to = filter.yearMax?.toString() ?? '…';
    add('year', '${l10n.catalogFilterYearLabel}: $from–$to');
  }
  if (filter.condition == 'NEW') add('condition', l10n.catalogConditionNew);
  if (filter.condition == 'USED') add('condition', l10n.catalogConditionUsed);
  if (filter.availableByOrder == false) {
    add('availableByOrder', l10n.catalogAvailabilityInStock);
  } else if (filter.availableByOrder == true) {
    add('availableByOrder', l10n.catalogAvailabilityByOrder);
  }
  if (filter.creditAvailable ?? false) {
    add('creditAvailable', l10n.catalogFilterCredit);
  }
  if (filter.barterPossible ?? false) {
    add('barterPossible', l10n.catalogFilterBarter);
  }
  if (filter.bodyType case final body?) {
    add('bodyType', '${l10n.catalogFilterBodyType}: $body');
  }
  if (filter.fuelType case final fuel?) {
    add('fuelType', '${l10n.catalogFilterFuelType}: $fuel');
  }
  if (filter.transmission case final value?) {
    add('transmission', '${l10n.catalogFilterTransmission}: $value');
  }
  if (filter.color case final value?) {
    add('color', '${l10n.catalogFilterColor}: $value');
  }
  if (filter.drivetrain case final value?) {
    add('drivetrain', '${l10n.catalogFilterDrivetrain}: $value');
  }
  if (filter.hasHit == false) add('hasHit', l10n.catalogFilterNoHit);
  if (filter.painted == false) add('painted', l10n.catalogFilterNoPainted);
  if (filter.forParts == false) add('forParts', l10n.catalogFilterNoForParts);
  if (filter.vinVerified == true) {
    add('vinVerified', l10n.catalogFilterVinVerified);
  }
  if (filter.sellerType == 'dealer') {
    add('sellerType', l10n.catalogFilterSellerDealer);
  }
  if (filter.sellerType == 'private') {
    add('sellerType', l10n.catalogFilterSellerPrivate);
  }
  for (final extra in filter.extras) {
    add('extra:$extra', extra);
  }

  return chips;
}
