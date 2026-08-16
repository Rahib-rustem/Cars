import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

abstract interface class DealerRemoteDataSource {
  Future<MobileDealerProfileResponse> getProfile(String slug);
}

final class ApiDealerRemoteDataSource implements DealerRemoteDataSource {
  const ApiDealerRemoteDataSource(this._api);

  final MobileDealerApi _api;

  @override
  Future<MobileDealerProfileResponse> getProfile(String slug) async {
    final response = await _api.getProfile(slug: slug);
    final data = response.data;
    if (data == null) throw const FormatException('Empty dealer response');
    return data;
  }
}
