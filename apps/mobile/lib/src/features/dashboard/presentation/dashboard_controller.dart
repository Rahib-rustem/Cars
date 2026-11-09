import 'package:flutter/foundation.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/dealer_stats.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/dashboard_listing.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/dashboard_repository.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/listing_stats.dart';

/// Loads the visible dashboard sections independently.
final class DashboardController extends ChangeNotifier {
  DashboardController(this._repository);

  final DashboardRepository _repository;

  bool statsLoading = true;
  bool listingsLoading = true;
  AppFailure? statsFailure;
  AppFailure? listingsFailure;
  DealerStats? stats;
  List<DashboardListing> listings = const [];
  StatsPeriod period = StatsPeriod.d7;

  /// Switches the activity window; the cards keep the old numbers (dimmed)
  /// until the new ones arrive, and keep them if the call fails.
  Future<void> changePeriod(StatsPeriod next) async {
    if (next == period) return;
    period = next;
    await _loadStats();
  }

  Future<void> load() async {
    await Future.wait([_loadStats(), _loadListings()]);
  }

  Future<void> _loadStats() async {
    statsLoading = true;
    statsFailure = null;
    notifyListeners();
    final result = await _repository.getStats(period: period);
    statsLoading = false;
    switch (result) {
      case Success(value: final value):
        stats = value;
      case Failure(failure: final value):
        statsFailure = value;
    }
    notifyListeners();
  }

  Future<void> _loadListings() async {
    listingsLoading = true;
    listingsFailure = null;
    notifyListeners();
    final result = await _repository.getRecentListings();
    listingsLoading = false;
    switch (result) {
      case Success(value: final value):
        listings = value;
      case Failure(failure: final value):
        listingsFailure = value;
    }
    notifyListeners();
  }
}
