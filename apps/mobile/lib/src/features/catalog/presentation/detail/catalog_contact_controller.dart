import 'package:flutter/foundation.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_repository.dart';

final class CatalogContactController extends ChangeNotifier {
  CatalogContactController(this._repository, this.listingId);

  final CatalogRepository _repository;
  final int listingId;

  String? phone;
  AppFailure? failure;
  bool loading = false;
  bool _disposed = false;

  Future<void> reveal() async {
    if (loading || phone != null) return;
    loading = true;
    failure = null;
    _notify();

    final result = await _repository.revealContactPhone(listingId);
    if (_disposed) return;
    loading = false;
    switch (result) {
      case Success(value: final value):
        phone = value;
      case Failure(failure: final nextFailure):
        failure = nextFailure;
    }
    _notify();
  }

  AppFailure? takeFailure() {
    final current = failure;
    failure = null;
    return current;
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
