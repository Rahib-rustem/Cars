import 'package:avtoline_mobile/src/features/catalog/domain/vehicle_option.dart';

/// The filter sheet's option lists — one call (`/catalog/meta`) instead of
/// separate round trips per field, mirroring web's `vehicleCatalogApi.meta()`.
final class CatalogMeta {
  const CatalogMeta({
    this.colors = const [],
    this.drivetrains = const [],
    this.markets = const [],
    this.extras = const [],
    this.seats = const [],
  });

  final List<CatalogColorOption> colors;
  final List<VehicleOption> drivetrains;
  final List<VehicleOption> markets;
  final List<VehicleOption> extras;
  final List<VehicleOption> seats;
}

final class CatalogColorOption {
  const CatalogColorOption({required this.id, required this.name, this.hex});

  final String id;
  final String name;
  final String? hex;
}
