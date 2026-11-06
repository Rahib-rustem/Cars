import 'dart:async';

import 'package:flutter/foundation.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_page.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_make.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_repository.dart';

/// Same paginated-load/load-more shape as [FavoritesListController] — kept
/// separate from [DealerDetailController] (profile load/failure state)
/// since the listings grid only starts fetching once the dealer's id is
/// known from the profile response, not at screen open.
final class DealerListingsController extends ChangeNotifier {
  DealerListingsController(this._repository, this._dealerId);

  final DealerRepository _repository;
  final int _dealerId;
  int _requestRevision = 0;
  bool _disposed = false;

  CatalogPage? page;
  AppFailure? failure;
  bool loading = true;
  bool loadingMore = false;
  bool partialFailure = false;

  /// The salon's live makes (brand chips); empty when it has one make or
  /// the call failed — the chips are a shortcut, never a blocker.
  List<DealerMake> makes = const [];

  /// The chip in force; `null` = all makes.
  String? selectedMake;

  Future<void> load() async {
    final revision = ++_requestRevision;
    loading = true;
    failure = null;
    partialFailure = false;
    _notify();

    if (makes.isEmpty) {
      unawaited(_loadMakes());
    }
    final result = await _repository.getDealerListings(
      dealerId: _dealerId,
      make: selectedMake,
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

  Future<void> loadMore() async {
    final current = page;
    if (current == null || !current.hasNextPage || loadingMore) return;

    final revision = ++_requestRevision;
    loadingMore = true;
    partialFailure = false;
    _notify();
    final result = await _repository.getDealerListings(
      dealerId: _dealerId,
      make: selectedMake,
      page: current.page + 1,
    );
    if (_disposed || revision != _requestRevision) return;
    loadingMore = false;
    switch (result) {
      case Success(value: final next):
        page = CatalogPage(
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

  /// Switches the grid to one make (`null` = all) and reloads from page 0.
  /// The current grid stays up while the new page loads (no skeleton flash,
  /// chips stay put).
  Future<void> selectMake(String? make) async {
    if (make == selectedMake) return;
    selectedMake = make;
    await load();
  }

  Future<void> _loadMakes() async {
    final result = await _repository.getDealerMakes(_dealerId);
    if (_disposed) return;
    if (result case Success(value: final value)) {
      makes = value;
      _notify();
    }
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
