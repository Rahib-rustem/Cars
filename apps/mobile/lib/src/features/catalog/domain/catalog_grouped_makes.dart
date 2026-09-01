import 'package:avtoline_mobile/src/features/catalog/domain/vehicle_option.dart';

final class CatalogGroupedMakes {
  const CatalogGroupedMakes({
    this.popular = const [],
    this.other = const [],
  });

  final List<VehicleOption> popular;
  final List<VehicleOption> other;
}
