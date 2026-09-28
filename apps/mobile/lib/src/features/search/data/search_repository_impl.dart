import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/search/data/search_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/search/domain/search_match.dart';
import 'package:avtoline_mobile/src/features/search/domain/search_repository.dart';

final class SearchRepositoryImpl implements SearchRepository {
  const SearchRepositoryImpl(this._remote, this._failureMapper);

  final SearchRemoteDataSource _remote;
  final FailureMapper _failureMapper;

  @override
  Future<Result<List<SearchMatch>>> suggest(String query) async {
    try {
      final results = await _remote.suggest(query);
      return Success(
        results
            .where((item) => item.makeName != null && (item.label?.isNotEmpty ?? false))
            .map(
              (item) => SearchMatch(
                make: item.makeName!,
                model: item.modelName,
                label: item.label!,
                count: item.count ?? 0,
              ),
            )
            .toList(),
      );
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }
}
