import 'package:flutter/foundation.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_repository.dart';
import 'package:avtoline_mobile/src/features/listings/domain/managed_listing.dart';

final class ManagedListingsController extends ChangeNotifier {
  ManagedListingsController(this._repository);

  final ListingRepository _repository;
  int _revision = 0;
  bool _disposed = false;

  List<ManagedListing> items = const [];
  int page = 0;
  int totalItems = 0;
  bool hasNextPage = false;
  bool loading = false;
  bool loadingMore = false;
  bool partialFailure = false;
  AppFailure? failure;

  Future<void> load() async {
    final revision = ++_revision;
    loading = true;
    failure = null;
    partialFailure = false;
    _notify();
    final result = await _repository.mine();
    if (_disposed || revision != _revision) return;
    loading = false;
    switch (result) {
      case Success(value: final value):
        items = value.items;
        page = value.page;
        totalItems = value.totalItems;
        hasNextPage = value.hasNextPage;
      case Failure(failure: final nextFailure):
        items = const [];
        failure = nextFailure;
    }
    _notify();
  }

  Future<void> loadMore() async {
    if (!hasNextPage || loadingMore) return;
    final revision = ++_revision;
    loadingMore = true;
    partialFailure = false;
    _notify();
    final result = await _repository.mine(page: page + 1);
    if (_disposed || revision != _revision) return;
    loadingMore = false;
    switch (result) {
      case Success(value: final value):
        items = [...items, ...value.items];
        page = value.page;
        totalItems = value.totalItems;
        hasNextPage = value.hasNextPage;
      case Failure():
        partialFailure = true;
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
