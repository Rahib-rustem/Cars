import 'package:flutter/foundation.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/dealer_stats.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/dashboard_listing.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/dashboard_repository.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiry_models.dart';

/// Loads the 3 dashboard sections independently rather than web's
/// all-or-nothing `Promise.all` (one failed call there blanks the entire
/// screen) — a slow/broken inquiries call shouldn't hide stats and
/// listings that already loaded fine.
final class DashboardController extends ChangeNotifier {
  DashboardController(this._repository);

  final DashboardRepository _repository;

  bool statsLoading = true;
  bool listingsLoading = true;
  bool inquiriesLoading = true;
  AppFailure? statsFailure;
  AppFailure? listingsFailure;
  AppFailure? inquiriesFailure;
  DealerStats? stats;
  List<DashboardListing> listings = const [];
  List<InquiryThread> inquiries = const [];

  Future<void> load() async {
    await Future.wait([_loadStats(), _loadListings(), _loadInquiries()]);
  }

  Future<void> _loadStats() async {
    statsLoading = true;
    statsFailure = null;
    notifyListeners();
    final result = await _repository.getStats();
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

  Future<void> _loadInquiries() async {
    inquiriesLoading = true;
    inquiriesFailure = null;
    notifyListeners();
    final result = await _repository.getRecentInquiries();
    inquiriesLoading = false;
    switch (result) {
      case Success(value: final value):
        inquiries = value;
      case Failure(failure: final value):
        inquiriesFailure = value;
    }
    notifyListeners();
  }
}
