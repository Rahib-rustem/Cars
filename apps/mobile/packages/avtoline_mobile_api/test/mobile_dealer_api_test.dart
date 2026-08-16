import 'package:test/test.dart';
import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

/// tests for MobileDealerApi
void main() {
  final instance = AvtolineMobileApi().getMobileDealerApi();

  group(MobileDealerApi, () {
    //Future<ImporterApplicationResponse> getImporterApplication() async
    test('test getImporterApplication', () async {
      // TODO
    });

    //Future<MobileDealerProfileResponse> getProfile(String slug) async
    test('test getProfile', () async {
      // TODO
    });

    //Future<ImporterApplicationResponse> submitImporterApplication(ImporterApplicationRequest importerApplicationRequest) async
    test('test submitImporterApplication', () async {
      // TODO
    });
  });
}
