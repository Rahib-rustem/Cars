import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/listings/data/listing_management_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/listings/data/listing_management_repository_impl.dart';

void main() {
  test('bump resolves the updated bumpedAt from the response', () async {
    final repository = ListingManagementRepositoryImpl(
      _Remote(bumpResponse: CarResponse(id: 7, bumpedAt: DateTime(2026, 1, 5))),
      const FailureMapper(),
    );

    final result = await repository.bump(7);

    expect((result as Success<DateTime>).value, DateTime(2026, 1, 5));
  });

  test(
    'bump maps a response missing bumpedAt to an unexpected failure',
    () async {
      final repository = ListingManagementRepositoryImpl(
        _Remote(bumpResponse: CarResponse(id: 7)),
        const FailureMapper(),
      );

      final result = await repository.bump(7);

      expect(result, isA<Failure<DateTime>>());
      expect((result as Failure<DateTime>).failure, isA<UnexpectedFailure>());
    },
  );

  test(
    'bump maps a remote failure (e.g. cooldown not elapsed) instead of throwing',
    () async {
      final repository = ListingManagementRepositoryImpl(
        _Remote(bumpError: StateError('too soon')),
        const FailureMapper(),
      );

      final result = await repository.bump(7);

      expect(result, isA<Failure<DateTime>>());
    },
  );
}

final class _Remote implements ListingManagementRemoteDataSource {
  _Remote({this.bumpResponse, this.bumpError});

  final CarResponse? bumpResponse;
  final Object? bumpError;

  @override
  Future<void> markSold(int listingId) => throw UnimplementedError();

  @override
  Future<void> delete(int listingId) => throw UnimplementedError();

  @override
  Future<CarResponse> bump(int listingId) async {
    if (bumpError != null) throw bumpError!;
    return bumpResponse!;
  }
}
