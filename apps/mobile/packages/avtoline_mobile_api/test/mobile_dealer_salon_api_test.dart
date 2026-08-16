import 'package:test/test.dart';
import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

/// tests for MobileDealerSalonApi
void main() {
  final instance = AvtolineMobileApi().getMobileDealerSalonApi();

  group(MobileDealerSalonApi, () {
    //Future<DealerSalonResponse> activate() async
    test('test activate', () async {
      // TODO
    });

    //Future<DealerSalonResponse> deactivate() async
    test('test deactivate', () async {
      // TODO
    });

    //Future<DealerSalonResponse> getSalon() async
    test('test getSalon', () async {
      // TODO
    });

    //Future<DealerSalonResponse> saveDraft(SalonProfileRequest salonProfileRequest) async
    test('test saveDraft', () async {
      // TODO
    });

    //Future<DealerSalonResponse> submit(SalonProfileRequest salonProfileRequest) async
    test('test submit', () async {
      // TODO
    });
  });
}
