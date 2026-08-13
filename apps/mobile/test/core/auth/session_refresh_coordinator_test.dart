import 'dart:async';

import 'package:avtoline_mobile/src/core/auth/session_refresh_coordinator.dart';
import 'package:avtoline_mobile/src/core/auth/session_store.dart';
import 'package:avtoline_mobile/src/core/auth/token_store.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('concurrent callers share one rotating refresh request', () async {
    final access = AccessTokenStore();
    final refresh = _MemoryRefreshTokenStore()..token = 'refresh-1';
    final client = _ControlledRefreshClient();
    final coordinator = SessionRefreshCoordinator(
      client,
      refresh,
      SessionStore(access, refresh),
    );

    final first = coordinator.refresh();
    final second = coordinator.refresh();
    await Future<void>.delayed(Duration.zero);

    expect(client.calls, 1);
    client.completer.complete(
      const RefreshedTokens(accessToken: 'access-2', refreshToken: 'refresh-2'),
    );

    expect(await Future.wait([first, second]), ['access-2', 'access-2']);
    expect(access.token, 'access-2');
    expect(refresh.token, 'refresh-2');
  });

  test('failed refresh clears all session material', () async {
    final access = AccessTokenStore()..set('expired-access');
    final refresh = _MemoryRefreshTokenStore()..token = 'expired-refresh';
    final client = _ControlledRefreshClient();
    final coordinator = SessionRefreshCoordinator(
      client,
      refresh,
      SessionStore(access, refresh),
    );

    final result = coordinator.refresh();
    client.completer.completeError(StateError('expired'));

    expect(await result, isNull);
    expect(access.token, isNull);
    expect(refresh.token, isNull);
  });
}

final class _ControlledRefreshClient implements RefreshSessionClient {
  final completer = Completer<RefreshedTokens>();
  int calls = 0;

  @override
  Future<RefreshedTokens> refresh(String refreshToken) {
    calls += 1;
    return completer.future;
  }
}

final class _MemoryRefreshTokenStore implements RefreshTokenStore {
  String? token;
  @override
  Future<void> clear() async => token = null;
  @override
  Future<String?> read() async => token;
  @override
  Future<void> write(String token) async => this.token = token;
}
