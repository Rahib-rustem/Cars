import 'package:flutter/foundation.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_page.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_repository.dart';

/// Mirrors [CatalogController]'s shape — same paginated-load, load-more,
/// and partial-failure semantics — plus a search term the directory
/// restarts pagination on, exactly like applying a catalog filter does.
final class DealerDirectoryController extends ChangeNotifier {
  DealerDirectoryController(this._repository);

  final DealerRepository _repository;
  int _requestRevision = 0;
  bool _disposed = false;

  String search = '';
  DealerPage? page;
  AppFailure? failure;
  bool loading = true;
  bool loadingMore = false;
  bool partialFailure = false;

  Future<void> load() async {
    final revision = ++_requestRevision;
    loading = true;
    failure = null;
    partialFailure = false;
    _notify();

    final result = await _repository.getDealers(
      search: search.trim().isEmpty ? null : search.trim(),
    );
    if (_disposed || revision != _requestRevision) return;
    loading = false;
    switch (result) {
      case Success(value: final next):
        page = next;
      case Failure(failure: final nextFailure):
        page = null;
        failure = nextFailure;
    }
    _notify();
  }

  Future<void> applySearch(String next) async {
    search = next;
    await load();
  }

  Future<void> loadMore() async {
    final current = page;
    if (current == null || !current.hasNextPage || loadingMore) return;

    final revision = ++_requestRevision;
    loadingMore = true;
    partialFailure = false;
    _notify();
    final result = await _repository.getDealers(
      search: search.trim().isEmpty ? null : search.trim(),
      page: current.page + 1,
    );
    if (_disposed || revision != _requestRevision) return;
    loadingMore = false;
    switch (result) {
      case Success(value: final next):
        page = DealerPage(
          items: [...current.items, ...next.items],
          page: next.page,
          totalPages: next.totalPages,
          totalItems: next.totalItems,
          hasNextPage: next.hasNextPage,
        );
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
