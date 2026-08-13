import 'package:avtoline_mobile/src/core/auth/session_store.dart';
import 'package:avtoline_mobile/src/core/auth/token_store.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test(
    'activates access token only after refresh token is persisted',
    () async {
      final access = AccessTokenStore();
      final refresh = _MemoryRefreshTokenStore();
      final store = SessionStore(access, refresh);

      await store.save(accessToken: 'access', refreshToken: 'refresh');

      expect(refresh.token, 'refresh');
      expect(access.token, 'access');
    },
  );

  test('clears both stores when refresh persistence fails', () async {
    final access = AccessTokenStore()..set('old-access');
    final refresh = _MemoryRefreshTokenStore(failWrites: true)..token = 'old';
    final store = SessionStore(access, refresh);

    await expectLater(
      store.save(accessToken: 'new-access', refreshToken: 'new-refresh'),
      throwsStateError,
    );

    expect(access.token, isNull);
    expect(refresh.token, isNull);
  });
}

final class _MemoryRefreshTokenStore implements RefreshTokenStore {
  _MemoryRefreshTokenStore({this.failWrites = false});
  final bool failWrites;
  String? token;

  @override
  Future<void> clear() async => token = null;
  @override
  Future<String?> read() async => token;
  @override
  Future<void> write(String token) async {
    if (failWrites) throw StateError('write failed');
    this.token = token;
  }
}
