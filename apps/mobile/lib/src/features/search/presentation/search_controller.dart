import 'dart:async';

import 'package:flutter/foundation.dart';

import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/search/domain/search_match.dart';
import 'package:avtoline_mobile/src/features/search/domain/search_repository.dart';

const searchMinQueryLength = 2;
const _debounceDuration = Duration(milliseconds: 250);

/// Debounced typo-tolerant search — mirrors the web app's SearchView.tsx
/// (250ms debounce, 2-char minimum before a real request fires).
final class SearchController extends ChangeNotifier {
  SearchController(this._repository);

  final SearchRepository _repository;
  Timer? _debounce;
  int _requestRevision = 0;
  bool _disposed = false;

  String query = '';
  List<SearchMatch> results = const [];
  bool loading = false;
  bool searched = false;

  void setQuery(String next) {
    query = next;
    _debounce?.cancel();
    final trimmed = next.trim();
    if (trimmed.length < searchMinQueryLength) {
      results = const [];
      searched = false;
      loading = false;
      _notify();
      return;
    }
    loading = true;
    _notify();
    _debounce = Timer(_debounceDuration, () => _runSearch(trimmed));
  }

  void clear() {
    _debounce?.cancel();
    query = '';
    results = const [];
    searched = false;
    loading = false;
    _notify();
  }

  Future<void> _runSearch(String trimmed) async {
    final revision = ++_requestRevision;
    final result = await _repository.suggest(trimmed);
    if (_disposed || revision != _requestRevision) return;
    loading = false;
    searched = true;
    results = switch (result) {
      Success(:final value) => value,
      Failure() => const [],
    };
    _notify();
  }

  void _notify() {
    if (!_disposed) notifyListeners();
  }

  @override
  void dispose() {
    _disposed = true;
    _debounce?.cancel();
    super.dispose();
  }
}
