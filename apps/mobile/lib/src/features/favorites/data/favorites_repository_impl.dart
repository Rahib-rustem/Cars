import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/favorites/data/favorites_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/favorites/domain/favorites_repository.dart';

final class FavoritesRepositoryImpl implements FavoritesRepository {
  const FavoritesRepositoryImpl(this._remote, this._failureMapper);

  final FavoritesRemoteDataSource _remote;
  final FailureMapper _failureMapper;

  @override
  Future<Result<Set<int>>> getFavoriteIds() async {
    try {
      return Success((await _remote.getFavoriteIds()).toSet());
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  @override
  Future<Result<void>> setFavorite(
    int listingId, {
    required bool favorite,
  }) async {
    try {
      await _remote.setFavorite(listingId, favorite: favorite);
      return const Success(null);
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }
}
