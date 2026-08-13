import 'package:test/test.dart';
import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

/// tests for MobileAccountApi
void main() {
  final instance = AvtolineMobileApi().getMobileAccountApi();

  group(MobileAccountApi, () {
    //Future deleteAccount(MobileAccountDeleteRequest mobileAccountDeleteRequest) async
    test('test deleteAccount', () async {
      // TODO
    });

    //Future<AccountSummaryResponse> profile() async
    test('test profile', () async {
      // TODO
    });

    //Future<OtpSendResponse> sendDeletionOtp() async
    test('test sendDeletionOtp', () async {
      // TODO
    });

    //Future<AccountSummaryResponse> updateProfile(AccountProfileUpdateRequest accountProfileUpdateRequest) async
    test('test updateProfile', () async {
      // TODO
    });
  });
}
