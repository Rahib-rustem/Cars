import 'dart:async';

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
    } on Object {
      await _sessions.clear();
      return null;
    }
  }
}
