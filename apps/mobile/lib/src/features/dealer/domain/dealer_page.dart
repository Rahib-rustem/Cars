import 'package:avtoline_mobile/src/features/dealer/domain/dealer_summary.dart';

final class DealerPage {
  const DealerPage({
    required this.items,
    required this.page,
    required this.totalPages,
    required this.totalItems,
    required this.hasNextPage,
  });

  final List<DealerSummary> items;
  final int page;
  final int totalPages;
  final int totalItems;
  final bool hasNextPage;
}
