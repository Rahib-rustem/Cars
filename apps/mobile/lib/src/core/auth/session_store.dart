import 'package:avtoline_mobile/src/core/auth/token_store.dart';

final class SessionStore {
  const SessionStore(this._accessTokens, this._refreshTokens);

  final AccessTokenStore _accessTokens;
  final RefreshTokenStore _refreshTokens;

  Future<void> save({
    required String accessToken,
    required String refreshToken,
  }) async {
    try {
      await _refreshTokens.write(refreshToken);
      _accessTokens.set(accessToken);
    } on Object {
      _accessTokens.clear();
      await _refreshTokens.clear();
      rethrow;
    }
  }

  Future<void> clear() async {
    _accessTokens.clear();
    await _refreshTokens.clear();
  }
}
