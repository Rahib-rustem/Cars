import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

import 'package:avtoline_mobile/src/core/auth/session_refresh_coordinator.dart';

final class ApiRefreshSessionClient implements RefreshSessionClient {
  const ApiRefreshSessionClient(this._api);
  final MobileAuthApi _api;

  @override
  Future<RefreshedTokens> refresh(String refreshToken) async {
    final response = await _api.refresh(
      mobileRefreshRequest: MobileRefreshRequest(refreshToken: refreshToken),
    );
    final data = response.data;
    if (data?.accessToken == null || data?.refreshToken == null) {
      throw const FormatException('Empty refresh response');
    }
    return RefreshedTokens(
      accessToken: data!.accessToken!,
      refreshToken: data.refreshToken!,
    );
  }
}
