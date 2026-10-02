import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

abstract interface class SearchRemoteDataSource {
  Future<List<SearchSuggestion>> suggest(String query);
}

final class ApiSearchRemoteDataSource implements SearchRemoteDataSource {
  const ApiSearchRemoteDataSource(this._api);

  final MobileSearchControllerApi _api;

  @override
  Future<List<SearchSuggestion>> suggest(String query) async =>
      (await _api.suggest(q: query)).data ?? const [];
}
