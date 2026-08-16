import 'package:flutter/foundation.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiries_repository.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiry_models.dart';

final class InquiriesController extends ChangeNotifier {
  InquiriesController(this._repository);
  final InquiriesRepository _repository;

  InquiryPage? page;
  AppFailure? failure;
  bool loading = false;
  bool loadingMore = false;

  Future<void> load({bool refresh = false}) async {
    if (loading) return;
    loading = true;
    failure = null;
    notifyListeners();
    final result = await _repository.getInquiries();
    loading = false;
    switch (result) {
      case Success(value: final value):
        page = value;
      case Failure(failure: final value):
        failure = value;
    }
    notifyListeners();
  }

  /// Opening a thread always marks it read on the backend (via
  /// InquiryDetailController), but this list's own copy of it doesn't know
  /// that — without this, a just-read thread still showed bold + an unread
  /// dot after popping back from the detail screen. Updating locally avoids
  /// a full reload flash for what's already a known-safe change.
  void markThreadRead(int id) {
    final current = page;
    if (current == null) return;
    page = InquiryPage(
      items: [
        for (final thread in current.items)
          if (thread.id == id) thread.copyWith(read: true) else thread,
      ],
      page: current.page,
      hasNextPage: current.hasNextPage,
      totalItems: current.totalItems,
    );
    notifyListeners();
  }

  Future<void> loadMore() async {
    final current = page;
    if (current == null || !current.hasNextPage || loadingMore) return;
    loadingMore = true;
    notifyListeners();
    final result = await _repository.getInquiries(page: current.page + 1);
    loadingMore = false;
    switch (result) {
      case Success(value: final value):
        page = InquiryPage(
          items: [...current.items, ...value.items],
          page: value.page,
          hasNextPage: value.hasNextPage,
          totalItems: value.totalItems,
        );
      case Failure(failure: final value):
        failure = value;
    }
    notifyListeners();
  }
}
