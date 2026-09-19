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

CatalogFilter removeCatalogFilterChip(CatalogFilter filter, String key) {
  if (key.startsWith('extra:')) {
    final extra = key.substring('extra:'.length);
    return CatalogFilter(
      id: filter.id,
      make: filter.make,
      model: filter.model,
      yearMin: filter.yearMin,
      yearMax: filter.yearMax,
      priceMin: filter.priceMin,
      priceMax: filter.priceMax,
      mileageMin: filter.mileageMin,
      mileageMax: filter.mileageMax,
      fuelType: filter.fuelType,
      transmission: filter.transmission,
      condition: filter.condition,
      bodyType: filter.bodyType,
      location: filter.location,
      availableByOrder: filter.availableByOrder,
      creditAvailable: filter.creditAvailable,
      barterPossible: filter.barterPossible,
      color: filter.color,
      drivetrain: filter.drivetrain,
      engineSizeMin: filter.engineSizeMin,
      engineSizeMax: filter.engineSizeMax,
      horsepowerMin: filter.horsepowerMin,
      horsepowerMax: filter.horsepowerMax,
      seats: filter.seats,
      marketId: filter.marketId,
      sellerType: filter.sellerType,
      extras: filter.extras.where((item) => item != extra).toList(),
      hasHit: filter.hasHit,
      painted: filter.painted,
      forParts: filter.forParts,
      vinVerified: filter.vinVerified,
      doors: filter.doors,
      sort: filter.sort,
    );
  }

  return switch (key) {
    'year' => CatalogFilter(
      id: filter.id,
      make: filter.make,
      model: filter.model,
      priceMin: filter.priceMin,
      priceMax: filter.priceMax,
      mileageMin: filter.mileageMin,
      mileageMax: filter.mileageMax,
      fuelType: filter.fuelType,
      transmission: filter.transmission,
      condition: filter.condition,
      bodyType: filter.bodyType,
      location: filter.location,
      availableByOrder: filter.availableByOrder,
      creditAvailable: filter.creditAvailable,
      barterPossible: filter.barterPossible,
      color: filter.color,
      drivetrain: filter.drivetrain,
      engineSizeMin: filter.engineSizeMin,
      engineSizeMax: filter.engineSizeMax,
      horsepowerMin: filter.horsepowerMin,
      horsepowerMax: filter.horsepowerMax,
      seats: filter.seats,
      marketId: filter.marketId,
      sellerType: filter.sellerType,
      extras: filter.extras,
      hasHit: filter.hasHit,
      painted: filter.painted,
      forParts: filter.forParts,
      vinVerified: filter.vinVerified,
      doors: filter.doors,
      sort: filter.sort,
    ),
    'price' => CatalogFilter(
      id: filter.id,
      make: filter.make,
      model: filter.model,
      yearMin: filter.yearMin,
      yearMax: filter.yearMax,
      mileageMin: filter.mileageMin,
      mileageMax: filter.mileageMax,
      fuelType: filter.fuelType,
      transmission: filter.transmission,
      condition: filter.condition,
      bodyType: filter.bodyType,
      location: filter.location,
      availableByOrder: filter.availableByOrder,
      creditAvailable: filter.creditAvailable,
      barterPossible: filter.barterPossible,
      color: filter.color,
      drivetrain: filter.drivetrain,
      engineSizeMin: filter.engineSizeMin,
      engineSizeMax: filter.engineSizeMax,
      horsepowerMin: filter.horsepowerMin,
      horsepowerMax: filter.horsepowerMax,
      seats: filter.seats,
      marketId: filter.marketId,
      sellerType: filter.sellerType,
      extras: filter.extras,
      hasHit: filter.hasHit,
      painted: filter.painted,
      forParts: filter.forParts,
      vinVerified: filter.vinVerified,
      doors: filter.doors,
      sort: filter.sort,
    ),
    'mileage' => CatalogFilter(
      id: filter.id,
      make: filter.make,
      model: filter.model,
      yearMin: filter.yearMin,
      yearMax: filter.yearMax,
      priceMin: filter.priceMin,
      priceMax: filter.priceMax,
      fuelType: filter.fuelType,
      transmission: filter.transmission,
      condition: filter.condition,
      bodyType: filter.bodyType,
      location: filter.location,
      availableByOrder: filter.availableByOrder,
      creditAvailable: filter.creditAvailable,
      barterPossible: filter.barterPossible,
      color: filter.color,
      drivetrain: filter.drivetrain,
      engineSizeMin: filter.engineSizeMin,
      engineSizeMax: filter.engineSizeMax,
      horsepowerMin: filter.horsepowerMin,
      horsepowerMax: filter.horsepowerMax,
      seats: filter.seats,
      marketId: filter.marketId,
      sellerType: filter.sellerType,
      extras: filter.extras,
      hasHit: filter.hasHit,
      painted: filter.painted,
      forParts: filter.forParts,
      vinVerified: filter.vinVerified,
      doors: filter.doors,
      sort: filter.sort,
    ),
    'engine' => CatalogFilter(
      id: filter.id,
      make: filter.make,
      model: filter.model,
      yearMin: filter.yearMin,
      yearMax: filter.yearMax,
      priceMin: filter.priceMin,
      priceMax: filter.priceMax,
      mileageMin: filter.mileageMin,
      mileageMax: filter.mileageMax,
      fuelType: filter.fuelType,
      transmission: filter.transmission,
      condition: filter.condition,
      bodyType: filter.bodyType,
      location: filter.location,
      availableByOrder: filter.availableByOrder,
      creditAvailable: filter.creditAvailable,
      barterPossible: filter.barterPossible,
      color: filter.color,
      drivetrain: filter.drivetrain,
      horsepowerMin: filter.horsepowerMin,
      horsepowerMax: filter.horsepowerMax,
      seats: filter.seats,
      marketId: filter.marketId,
      sellerType: filter.sellerType,
      extras: filter.extras,
      hasHit: filter.hasHit,
      painted: filter.painted,
      forParts: filter.forParts,
      vinVerified: filter.vinVerified,
      doors: filter.doors,
      sort: filter.sort,
    ),
    'power' => CatalogFilter(
      id: filter.id,
      make: filter.make,
      model: filter.model,
      yearMin: filter.yearMin,
      yearMax: filter.yearMax,
      priceMin: filter.priceMin,
      priceMax: filter.priceMax,
      mileageMin: filter.mileageMin,
      mileageMax: filter.mileageMax,
      fuelType: filter.fuelType,
      transmission: filter.transmission,
      condition: filter.condition,
      bodyType: filter.bodyType,
      location: filter.location,
      availableByOrder: filter.availableByOrder,
      creditAvailable: filter.creditAvailable,
      barterPossible: filter.barterPossible,
      color: filter.color,
      drivetrain: filter.drivetrain,
      engineSizeMin: filter.engineSizeMin,
      engineSizeMax: filter.engineSizeMax,
      seats: filter.seats,
      marketId: filter.marketId,
      sellerType: filter.sellerType,
      extras: filter.extras,
      hasHit: filter.hasHit,
      painted: filter.painted,
      forParts: filter.forParts,
      vinVerified: filter.vinVerified,
      doors: filter.doors,
      sort: filter.sort,
    ),
    _ => CatalogFilter(
      id: key == 'id' ? null : filter.id,
      make: key == 'make' ? null : filter.make,
      model: key == 'model' ? null : filter.model,
      yearMin: filter.yearMin,
      yearMax: filter.yearMax,
      priceMin: filter.priceMin,
      priceMax: filter.priceMax,
      mileageMin: filter.mileageMin,
      mileageMax: filter.mileageMax,
      fuelType: key == 'fuelType' ? null : filter.fuelType,
      transmission: key == 'transmission' ? null : filter.transmission,
      condition: key == 'condition' ? null : filter.condition,
      bodyType: key == 'bodyType' ? null : filter.bodyType,
      location: key == 'location' ? null : filter.location,
      availableByOrder: key == 'availableByOrder'
          ? null
          : filter.availableByOrder,
      creditAvailable: key == 'creditAvailable' ? null : filter.creditAvailable,
      barterPossible: key == 'barterPossible' ? null : filter.barterPossible,
      color: key == 'color' ? null : filter.color,
      drivetrain: key == 'drivetrain' ? null : filter.drivetrain,
      engineSizeMin: filter.engineSizeMin,
      engineSizeMax: filter.engineSizeMax,
      horsepowerMin: filter.horsepowerMin,
      horsepowerMax: filter.horsepowerMax,
      seats: key == 'seats' ? null : filter.seats,
      marketId: key == 'marketId' ? null : filter.marketId,
      sellerType: key == 'sellerType' ? null : filter.sellerType,
      extras: filter.extras,
      hasHit: key == 'hasHit' ? null : filter.hasHit,
      painted: key == 'painted' ? null : filter.painted,
      forParts: key == 'forParts' ? null : filter.forParts,
      vinVerified: key == 'vinVerified' ? null : filter.vinVerified,
      doors: key == 'doors' ? null : filter.doors,
      sort: key == 'sort' ? null : filter.sort,
    ),
  };
}
