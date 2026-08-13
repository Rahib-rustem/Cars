import 'package:flutter/foundation.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/favorites/domain/favorites_repository.dart';

enum FavoriteToggleResult { updated, rolledBack, authenticationRequired, busy }

final class FavoritesController extends ChangeNotifier {
  FavoritesController(this._repository, {required bool authenticated})
    : _authenticated = authenticated {
    if (authenticated) Future<void>.microtask(sync);
  }

  final FavoritesRepository _repository;
  final Set<int> _ids = {};
  final Set<int> _pendingIds = {};
  final bool _authenticated;
  bool _disposed = false;
  int _sessionGeneration = 0;

  bool syncing = false;
  AppFailure? failure;

  bool contains(int listingId) => _ids.contains(listingId);

  bool isPending(int listingId) => _pendingIds.contains(listingId);

  Future<void> sync() async {
    if (!_authenticated || syncing) return;
    final generation = _sessionGeneration;
    syncing = true;
    failure = null;
    _notify();
    final result = await _repository.getFavoriteIds();
    if (_disposed || generation != _sessionGeneration) return;
    syncing = false;
    switch (result) {
      case Success(value: final ids):
        final pendingState = {
          for (final id in _pendingIds) id: _ids.contains(id),
        };
        _ids
          ..clear()
          ..addAll(ids);
        for (final MapEntry(key: id, value: favorite) in pendingState.entries) {
          if (favorite) {
            _ids.add(id);
          } else {
            _ids.remove(id);
          }
        }
      case Failure(failure: final nextFailure):
        failure = nextFailure;
    }
    _notify();
  }

  Future<FavoriteToggleResult> toggle(int listingId) async {
    if (!_authenticated) return FavoriteToggleResult.authenticationRequired;
    if (!_pendingIds.add(listingId)) return FavoriteToggleResult.busy;

    final wasFavorite = _ids.contains(listingId);
    final nextFavorite = !wasFavorite;
    if (nextFavorite) {
      _ids.add(listingId);
    } else {
      _ids.remove(listingId);
    }
    failure = null;
    _notify();

    final generation = _sessionGeneration;
    final result = await _repository.setFavorite(
      listingId,
      favorite: nextFavorite,
    );
    if (_disposed || generation != _sessionGeneration) {
      return FavoriteToggleResult.busy;
    }
    _pendingIds.remove(listingId);
    switch (result) {
      case Success():
        _notify();
        return FavoriteToggleResult.updated;
      case Failure(failure: final nextFailure):
        if (wasFavorite) {
          _ids.add(listingId);
        } else {
          _ids.remove(listingId);
        }
        failure = nextFailure;
        _notify();
        return FavoriteToggleResult.rolledBack;
    }
  }

  void _notify() {
    if (!_disposed) notifyListeners();
  }

  @override
  void dispose() {
    _disposed = true;
    _sessionGeneration++;
    super.dispose();
  }
}
