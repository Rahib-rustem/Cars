import 'package:avtoline_mobile/src/features/listings/domain/managed_listing.dart';

final class ManagedListingPage {
  const ManagedListingPage({
    required this.items,
    required this.page,
    required this.totalItems,
    required this.hasNextPage,
  });

  final List<ManagedListing> items;
  final int page;
  final int totalItems;
  final bool hasNextPage;
}
