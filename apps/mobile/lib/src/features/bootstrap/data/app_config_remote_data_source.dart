import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

abstract interface class AppConfigRemoteDataSource {
  Future<MobileAppConfigResponse> fetch({
    required String platform,
    required String appVersion,
  });
}

final class GeneratedAppConfigRemoteDataSource
    implements AppConfigRemoteDataSource {
  const GeneratedAppConfigRemoteDataSource(this._api);

  final MobileBootstrapApi _api;

  @override
  Future<MobileAppConfigResponse> fetch({
    required String platform,
    required String appVersion,
  }) async {
    final response = await _api.callGet(
      platform: platform,
      appVersion: appVersion,
    );
    final data = response.data;
    if (data == null) {
      throw StateError('Mobile app config response body is empty.');
    }
    return data;
  }
}
