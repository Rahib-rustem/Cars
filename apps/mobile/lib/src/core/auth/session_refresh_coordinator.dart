import 'dart:async';

import 'package:dio/dio.dart';

import 'package:avtoline_mobile/src/core/auth/session_store.dart';
import 'package:avtoline_mobile/src/core/auth/token_store.dart';

final class RefreshedTokens {
  const RefreshedTokens({
    required this.accessToken,
    required this.refreshToken,
  });
  final String accessToken;
  final String refreshToken;
}

abstract interface class RefreshSessionClient {
  Future<RefreshedTokens> refresh(String refreshToken);
}

final class SessionRefreshCoordinator {
  SessionRefreshCoordinator(this._client, this._refreshTokens, this._sessions);

  final RefreshSessionClient _client;
  final RefreshTokenStore _refreshTokens;
  final SessionStore _sessions;
  Future<String?>? _activeRefresh;

  Future<String?> refresh() => _activeRefresh ??= _run().whenComplete(() {
    _activeRefresh = null;
  });

  Future<String?> _run() async {
    final current = await _refreshTokens.read();
    if (current == null || current.isEmpty) return null;
    try {
      final next = await _client.refresh(current);
      if (next.accessToken.isEmpty || next.refreshToken.isEmpty) {
        throw const FormatException('Incomplete refresh response');
      }
      await _sessions.save(
        accessToken: next.accessToken,
        refreshToken: next.refreshToken,
      );
      return next.accessToken;
    } on Object catch (error) {
      // Only the server saying "this token is dead" ends the session. No
      // network, a timeout or a 5xx keep it, so the user is still signed in
      // once the connection is back (AUTH-MOB-021).
      if (sessionRejectedByServer(error)) await _sessions.clear();
      return null;
    }
  }
}

/// True when the server answered and refused the credentials (400/401/403),
/// or answered with something unusable — not when it couldn't be reached.
bool sessionRejectedByServer(Object error) {
  if (error is FormatException) return true;
  if (error is DioException) {
    final status = error.response?.statusCode;
    return status == 400 || status == 401 || status == 403;
  }
  return false;
}
