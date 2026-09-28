/// Mirrors web's full filter set (apps/public CarFilters.tsx / carFilterUtils.ts) —
/// every field CarSpecification already supports server-side.
const catalogDefaultSort = 'createdAt,desc';

final class CatalogFilter {
  const CatalogFilter({
    this.id,
    this.make,
    this.model,
    this.yearMin,
    this.yearMax,
    this.priceMin,
    this.priceMax,
    this.mileageMin,
    this.mileageMax,
    this.fuelType,
    this.transmission,
    this.condition,
    this.bodyType,
    this.location,
    this.availableByOrder,
    this.creditAvailable,
    this.barterPossible,
    this.color,
    this.drivetrain,
    this.engineSizeMin,
    this.engineSizeMax,
    this.horsepowerMin,
    this.horsepowerMax,
    this.seats,
    this.marketId,
    this.sellerType,
    this.extras = const [],
    this.hasHit,
    this.painted,
    this.forParts,
    this.vinVerified,
    this.doors,
    this.sort = catalogDefaultSort,
  });

  final int? id;
  final String? make;
  final String? model;
  final int? yearMin;
  final int? yearMax;
  final num? priceMin;
  final num? priceMax;
  final int? mileageMin;
  final int? mileageMax;
  final String? fuelType;
  final String? transmission;
  final String? condition;
  final String? bodyType;
  final String? location;
  final bool? availableByOrder;
  final bool? creditAvailable;
  final bool? barterPossible;
  final String? color;
  final String? drivetrain;
  final int? engineSizeMin;
  final int? engineSizeMax;
  final int? horsepowerMin;
  final int? horsepowerMax;
  final int? seats;
  final String? marketId;
  final String? sellerType;
  final List<String> extras;
  final bool? hasHit;
  final bool? painted;
  final bool? forParts;
  final bool? vinVerified;
  final int? doors;
  final String? sort;

  bool get isEmpty => activeValues.isEmpty;

  int get activeCount => activeValues.length;

  /// Advanced-only fields — mirrors web `countAdvancedFilters` /
  /// `ADVANCED_FILTER_KEYS`, minus `yearMin`/`yearMax`/`fuelType`: those
  /// moved into the always-visible primary group on mobile (car searchers
  /// reach for year/fuel type right after make/model), so they no longer
  /// count as "hidden behind Ətraflı axtarış" here.
  int get advancedCount {
    var count = 0;
    if (bodyType?.trim().isNotEmpty ?? false) count += 1;
    if (id != null) count += 1;
    if (mileageMin != null || mileageMax != null) count += 1;
    if (transmission?.trim().isNotEmpty ?? false) count += 1;
    if (color?.trim().isNotEmpty ?? false) count += 1;
    if (drivetrain?.trim().isNotEmpty ?? false) count += 1;
    if (engineSizeMin != null || engineSizeMax != null) count += 1;
    if (horsepowerMin != null || horsepowerMax != null) count += 1;
    if (seats != null) count += 1;
    if (doors != null) count += 1;
    if (marketId?.trim().isNotEmpty ?? false) count += 1;
    if (sellerType?.trim().isNotEmpty ?? false) count += 1;
    if (extras.isNotEmpty) count += 1;
    if (hasHit != null) count += 1;
    if (painted != null) count += 1;
    if (forParts != null) count += 1;
    if (vinVerified != null) count += 1;
    return count;
  }

  List<String> get activeValues => [
    ?make,
    ?model,
    if (yearMin != null) '$yearMin+',
    if (yearMax != null) '≤ $yearMax',
    if (priceMin != null) '$priceMin+',
    if (priceMax != null) '≤ $priceMax',
    if (mileageMin != null) '${mileageMin}km+',
    if (mileageMax != null) '≤ ${mileageMax}km',
    ?fuelType,
    ?transmission,
    ?condition,
    ?bodyType,
    ?location,
    if (availableByOrder != null) 'availableByOrder',
    if (creditAvailable ?? false) 'creditAvailable',
    if (barterPossible ?? false) 'barterPossible',
    ?color,
    ?drivetrain,
    if (engineSizeMin != null) '$engineSizeMin cc+',
    if (engineSizeMax != null) '≤ $engineSizeMax cc',
    if (horsepowerMin != null) '$horsepowerMin hp+',
    if (horsepowerMax != null) '≤ $horsepowerMax hp',
    if (seats != null) '$seats seats',
    ?marketId,
    ?sellerType,
    ...extras,
    if (hasHit ?? false) 'noHit',
    if (painted ?? false) 'noPainted',
    if (forParts ?? false) 'noForParts',
    if (vinVerified ?? false) 'vinVerified',
    if (doors != null) '$doors doors',
  ];
}
