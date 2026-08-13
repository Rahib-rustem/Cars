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
