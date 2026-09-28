import 'package:test/test.dart';
import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

/// tests for MobileSearchControllerApi
void main() {
  final instance = AvtolineMobileApi().getMobileSearchControllerApi();

  group(MobileSearchControllerApi, () {
    //Future<List<SearchSuggestion>> suggest({ String q }) async
    test('test suggest', () async {
      // TODO
    });
  });
}
