import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/search/domain/search_match.dart';

abstract interface class SearchRepository {
  Future<Result<List<SearchMatch>>> suggest(String query);
}
