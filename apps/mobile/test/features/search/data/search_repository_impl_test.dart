import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/search/data/search_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/search/data/search_repository_impl.dart';
import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';

void main() {
  test('maps make-only and make+model suggestions from the API model', () async {
    final repository = SearchRepositoryImpl(
      _FakeRemote(
        response: [
          SearchSuggestion(makeName: 'Buick', label: 'Buick', count: 2),
          SearchSuggestion(
            makeName: 'Buick',
            modelName: 'Encore',
            label: 'Buick Encore',
            count: 1,
          ),
        ],
      ),
      const FailureMapper(),
    );

    final result = await repository.suggest('buick');

    final matches = (result as Success).value;
    expect(matches, hasLength(2));
    expect(matches[0].make, 'Buick');
    expect(matches[0].model, isNull);
    expect(matches[0].count, 2);
    expect(matches[1].make, 'Buick');
    expect(matches[1].model, 'Encore');
    expect(matches[1].label, 'Buick Encore');
  });

  test('drops a malformed suggestion (no make, or an empty label) instead of crashing', () async {
    final repository = SearchRepositoryImpl(
      _FakeRemote(
        response: [
          SearchSuggestion(makeName: 'Kia', label: 'Kia', count: 4),
          SearchSuggestion(count: 1), // no makeName, no label
        ],
      ),
      const FailureMapper(),
    );

    final result = await repository.suggest('k');

    final matches = (result as Success).value;
    expect(matches, hasLength(1));
    expect(matches.single.make, 'Kia');
  });

  test('a network error surfaces as a Failure, not an unhandled exception', () async {
    final repository = SearchRepositoryImpl(
      _ThrowingRemote(
        DioException(requestOptions: RequestOptions(), type: DioExceptionType.connectionError),
      ),
      const FailureMapper(),
    );

    final result = await repository.suggest('buick');

    expect((result as Failure).failure, isA<NetworkFailure>());
  });
}

final class _FakeRemote implements SearchRemoteDataSource {
  _FakeRemote({required this.response});

  final List<SearchSuggestion> response;

  @override
  Future<List<SearchSuggestion>> suggest(String query) async => response;
}

final class _ThrowingRemote implements SearchRemoteDataSource {
  _ThrowingRemote(this.error);

  final Object error;

  @override
  Future<List<SearchSuggestion>> suggest(String query) => throw error;
}
