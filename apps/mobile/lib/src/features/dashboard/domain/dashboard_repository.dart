import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/dealer_stats.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/dashboard_listing.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiry_models.dart';

abstract interface class DashboardRepository {
  Future<Result<DealerStats>> getStats();

  /// The 5 most recently created listings — same fixed-size teaser as
  /// web's overview (full browsing lives on the existing managed-listings
  /// screen, not duplicated here).
  Future<Result<List<DashboardListing>>> getRecentListings();

  /// The 3 most recent inquiry threads, reusing `InquiryThread` from the
  /// inquiries feature since the shape is identical — `messages` is always
  /// empty here (the dashboard endpoint never returns thread bodies; open
  /// the existing inquiry detail screen for the full conversation).
  Future<Result<List<InquiryThread>>> getRecentInquiries();
}
