import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

abstract interface class ProfileRemoteDataSource {
  Future<AccountSummaryResponse> getProfile();
  Future<AccountSummaryResponse> updateProfile(
    AccountProfileUpdateRequest request,
  );
  Future<void> sendDeletionOtp();
  Future<void> deleteAccount(String code);
}

final class ApiProfileRemoteDataSource implements ProfileRemoteDataSource {
  const ApiProfileRemoteDataSource(this._api);

  final MobileAccountApi _api;

  @override
  Future<AccountSummaryResponse> getProfile() async =>
      _require((await _api.profile()).data);

  @override
  Future<AccountSummaryResponse> updateProfile(
    AccountProfileUpdateRequest request,
  ) async => _require(
    (await _api.updateProfile(accountProfileUpdateRequest: request)).data,
  );

  AccountSummaryResponse _require(AccountSummaryResponse? value) {
    if (value == null) throw const FormatException('Empty profile response');
    return value;
  }

  @override
  Future<void> sendDeletionOtp() async {
    await _api.sendDeletionOtp();
  }

  @override
  Future<void> deleteAccount(String code) async {
    await _api.deleteAccount(
      mobileAccountDeleteRequest: MobileAccountDeleteRequest(code: code),
    );
  }
}
