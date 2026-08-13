import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/listings/data/listing_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_repository.dart';

final class ListingRepositoryImpl implements ListingRepository {
  const ListingRepositoryImpl(this._remote, this._failureMapper);

  final ListingRemoteDataSource _remote;
  final FailureMapper _failureMapper;

  @override
  Future<Result<CarResponse>> save({
    required CreateCarRequest request,
    required String submissionKey,
    int? listingId,
  }) async {
    try {
      return Success(
        listingId == null
            ? await _remote.create(request, submissionKey)
            : await _remote.update(listingId, request),
      );
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }
}
