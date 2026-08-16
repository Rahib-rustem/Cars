import 'package:flutter/foundation.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_profile.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_repository.dart';

final class DealerDetailController extends ChangeNotifier {
  DealerDetailController(this._repository, this.slug);

  final DealerRepository _repository;
  final String slug;

  DealerProfile? profile;
  AppFailure? failure;
  bool loading = true;
  bool _disposed = false;

  Future<void> load() async {
    loading = true;
    failure = null;
    _notify();
    final result = await _repository.getProfile(slug);
    if (_disposed) return;
    loading = false;
    switch (result) {
      case Success(value: final value):
        profile = value;
      case Failure(failure: final nextFailure):
        profile = null;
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
