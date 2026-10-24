import 'dart:async';

import 'package:flutter/foundation.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_detail.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_repository.dart';

final class CatalogDetailController extends ChangeNotifier {
  CatalogDetailController(this._repository, this.listingId);

  final CatalogRepository _repository;
  final int listingId;

  CatalogDetail? detail;
  AppFailure? failure;
  bool loading = true;
  bool _disposed = false;
  bool _viewRecorded = false;

  Future<void> load() async {
    // Counted once per opened screen, like web's ViewCountBeacon on mount —
    // a retry after a failed load is not a second visit. Fire-and-forget.
    if (!_viewRecorded) {
      _viewRecorded = true;
      unawaited(_repository.recordView(listingId));
    }
    loading = true;
    failure = null;
    _notify();
    final result = await _repository.getListing(listingId);
    if (_disposed) return;
    loading = false;
    switch (result) {
      case Success(value: final value):
        detail = value;
      case Failure(failure: final nextFailure):
        detail = null;
        failure = nextFailure;
    }
    _notify();
  }

  void _notify() {
    if (!_disposed) notifyListeners();
  }

  @override
  void dispose() {
    _disposed = true;
    super.dispose();
  }
}
