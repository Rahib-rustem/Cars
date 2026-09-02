import 'package:avtoline_mobile/src/core/product/product_flags.dart';

/// Runtime catalog product flags from `GET /api/mobile/v1/catalog/config`.
final class CatalogConfig {
  const CatalogConfig({
    required this.orderListingsEnabled,
    required this.showroomProgramEnabled,
  });

  const CatalogConfig.fallback()
      : orderListingsEnabled = publicOrderListingsEnabled,
        showroomProgramEnabled = publicShowroomProgramEnabled;

  final bool orderListingsEnabled;
  final bool showroomProgramEnabled;

  bool get effectiveOrderListingsEnabled =>
      publicOrderListingsEnabled && orderListingsEnabled;

  bool get effectiveShowroomProgramEnabled =>
      publicShowroomProgramEnabled && showroomProgramEnabled;
}
