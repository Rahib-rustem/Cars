import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/search/domain/search_match.dart';
import 'package:avtoline_mobile/src/features/search/domain/search_repository.dart';
import 'package:avtoline_mobile/src/features/search/presentation/search_controller.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('a query under the minimum length never reaches the repository', () async {
    final repository = _RecordingSearchRepository(const Success([]));
    final controller = SearchController(repository);

    controller.setQuery('b');
    await Future<void>.delayed(const Duration(milliseconds: 350));

    expect(repository.calls, isEmpty);
    expect(controller.loading, isFalse);
    expect(controller.searched, isFalse);
    expect(controller.results, isEmpty);
  });

  test('debounces rapid keystrokes into a single request for the final query', () async {
    final repository = _RecordingSearchRepository(
      const Success([
        SearchMatch(make: 'Buick', label: 'Buick', count: 2),
      ]),
    );
    final controller = SearchController(repository);

    controller.setQuery('bu');
    controller.setQuery('bui');
    controller.setQuery('buic');
    controller.setQuery('buick');
    expect(controller.loading, isTrue, reason: 'shows loading immediately, before the debounce fires');

    await Future<void>.delayed(const Duration(milliseconds: 350));

    expect(repository.calls, ['buick']);
    expect(controller.loading, isFalse);
    expect(controller.searched, isTrue);
    expect(controller.results, hasLength(1));
    expect(controller.results.single.make, 'Buick');
  });

  test('a later query in flight wins over a slower earlier one', () async {
    final repository = _QueuedSearchRepository([
      _DelayedResult(
        delay: const Duration(milliseconds: 200),
        result: const Success([SearchMatch(make: 'Toyota', label: 'Toyota', count: 5)]),
      ),
      _DelayedResult(
        delay: const Duration(milliseconds: 10),
        result: const Success([SearchMatch(make: 'Kia', label: 'Kia', count: 3)]),
      ),
    ]);
    final controller = SearchController(repository);

    controller.setQuery('toyota');
    await Future<void>.delayed(const Duration(milliseconds: 260));
    controller.setQuery('kia');
    await Future<void>.delayed(const Duration(milliseconds: 350));

    expect(controller.results, hasLength(1));
    expect(controller.results.single.make, 'Kia');
  });

  test('a failed lookup surfaces as empty results, not a stuck loading state', () async {
    final repository = _RecordingSearchRepository(const Failure(NetworkFailure()));
    final controller = SearchController(repository);

    controller.setQuery('buick');
    await Future<void>.delayed(const Duration(milliseconds: 350));

    expect(controller.loading, isFalse);
    expect(controller.searched, isTrue);
    expect(controller.results, isEmpty);
  });

  test('clear() resets query, results and searched state', () async {
    final repository = _RecordingSearchRepository(
      const Success([SearchMatch(make: 'Buick', label: 'Buick', count: 2)]),
    );
    final controller = SearchController(repository);

    controller.setQuery('buick');
    await Future<void>.delayed(const Duration(milliseconds: 350));
    expect(controller.results, isNotEmpty);

    controller.clear();

    expect(controller.query, isEmpty);
    expect(controller.results, isEmpty);
    expect(controller.searched, isFalse);
    expect(controller.loading, isFalse);
  });
}

final class _RecordingSearchRepository implements SearchRepository {
  _RecordingSearchRepository(this._result);

  final Result<List<SearchMatch>> _result;
  final List<String> calls = [];

  @override
  Future<Result<List<SearchMatch>>> suggest(String query) async {
    calls.add(query);
    return _result;
  }
}

final class _DelayedResult {
  const _DelayedResult({required this.delay, required this.result});

  final Duration delay;
  final Result<List<SearchMatch>> result;
}

final class _QueuedSearchRepository implements SearchRepository {
  _QueuedSearchRepository(this._queue);

  final List<_DelayedResult> _queue;

  @override
  Future<Result<List<SearchMatch>>> suggest(String query) async {
    final next = _queue.removeAt(0);
    await Future<void>.delayed(next.delay);
    return next.result;
  }
}
