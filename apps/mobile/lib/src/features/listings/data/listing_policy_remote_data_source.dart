import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

abstract interface class ListingPolicyRemoteDataSource {
  Future<MobileListingPolicyResponse> getPolicy();
}

final class ApiListingPolicyRemoteDataSource
    implements ListingPolicyRemoteDataSource {
  const ApiListingPolicyRemoteDataSource(this._api);

  final MobileListingsApi _api;

  @override
  Future<MobileListingPolicyResponse> getPolicy() async {
    final value = (await _api.policy()).data;
    if (value == null) throw const FormatException('Empty listing policy');
    return value;
  }
}
