import 'package:flutter/foundation.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_page.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_repository.dart';

final class CatalogController extends ChangeNotifier {
  CatalogController(this._repository, {CatalogFilter? initialFilter}) {
    if (initialFilter != null) filter = initialFilter;
  }

  final CatalogRepository _repository;
  int _requestRevision = 0;
  bool _disposed = false;

  CatalogFilter filter = const CatalogFilter();
  CatalogPage? catalog;
  AppFailure? failure;
  bool loading = true;
  bool loadingMore = false;
  bool partialFailure = false;

  Future<void> loadFirstPage() async {
    final revision = ++_requestRevision;
    loading = true;
    failure = null;
    partialFailure = false;
    _notify();

    final result = await _repository.getListings(filter: filter);
    if (_disposed || revision != _requestRevision) return;
    loading = false;
    switch (result) {
      case Success(value: final page):
        catalog = page;
      case Failure(failure: final nextFailure):
        catalog = null;
        failure = nextFailure;
    }
    _notify();
  }

  Future<void> applyFilter(CatalogFilter next) async {
    filter = next;
    await loadFirstPage();
  }

  Future<void> loadMore() async {
    final current = catalog;
    if (current == null || !current.hasNextPage || loadingMore) return;

    final revision = ++_requestRevision;
    loadingMore = true;
    partialFailure = false;
    _notify();
    final result = await _repository.getListings(
      filter: filter,
      page: current.page + 1,
    );
    if (_disposed || revision != _requestRevision) return;
    loadingMore = false;
    switch (result) {
      case Success(value: final next):
        catalog = CatalogPage(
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
