import 'package:avtoline_mobile/src/core/auth/session_store.dart';
import 'package:avtoline_mobile/src/core/auth/session_refresh_coordinator.dart';
import 'package:avtoline_mobile/src/core/auth/token_store.dart';
import 'package:avtoline_mobile/src/core/device/app_device.dart';
import 'package:avtoline_mobile/src/core/device/app_device_provider.dart';
import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/data/auth_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/auth/data/auth_repository_impl.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';
import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('persists token envelope and returns safe user model', () async {
    final remote = _FakeAuthRemote();
    final access = AccessTokenStore();
    final refresh = _MemoryRefreshTokenStore();
    final repository = AuthRepositoryImpl(
      remote,
      const _FakeDeviceProvider(),
      SessionStore(access, refresh),
      const FailureMapper(),
      SessionRefreshCoordinator(
        _FakeRefreshClient(),
        refresh,
        SessionStore(access, refresh),
      ),
      refresh,
    );

    final result = await repository.verifyOtp(
      phone: '+994501234567',
      code: '123456',
    );

    expect(result, isA<Success<AuthUser>>());
    expect((result as Success<AuthUser>).value.id, 7);
    expect(access.token, 'access-secret');
    expect(refresh.token, 'refresh-secret');
    expect(remote.device?.platform, 'IOS');
  });

  test(
    'forwards the remote data source dev-exposed OTP code untouched',
    () async {
      final remote = _FakeAuthRemote()..sentCode = '111222';
      final repository = _repository(
        remote,
        AccessTokenStore(),
        _MemoryRefreshTokenStore(),
      );

      final result = await repository.sendOtp('+994501234567');

      expect(result, isA<Success<String?>>());
      expect((result as Success<String?>).value, '111222');
    },
  );

  test('restores a persisted session and rotates its tokens', () async {
    final access = AccessTokenStore();
    final refresh = _MemoryRefreshTokenStore()..token = 'old-refresh';
    final repository = _repository(_FakeAuthRemote(), access, refresh);

    final result = await repository.restoreSession();

    expect(result, isA<Success<AuthUser?>>());
    expect((result as Success<AuthUser?>).value?.id, 7);
    expect(access.token, 'restored-access');
    expect(refresh.token, 'restored-refresh');
  });

  test('logout always clears local credentials when server fails', () async {
    final access = AccessTokenStore()..set('access-secret');
    final refresh = _MemoryRefreshTokenStore()..token = 'refresh-secret';
    final repository = _repository(
      _FakeAuthRemote(throwOnLogout: true),
      access,
      refresh,
    );

    final result = await repository.logout();

    expect(result, isA<Failure<void>>());
    expect(access.token, isNull);
    expect(refresh.token, isNull);
  });

  test(
    'logout-all keeps this device signed in when the server did not confirm',
    () async {
      final access = AccessTokenStore()..set('access-secret');
      final refresh = _MemoryRefreshTokenStore()..token = 'refresh-secret';
      final repository = _repository(
        _FakeAuthRemote(throwOnLogout: true),
        access,
        refresh,
      );

      final result = await repository.logoutAll();

      // the other devices are still signed in — so is this one, to retry
      expect(result, isA<Failure<void>>());
      expect(access.token, 'access-secret');
      expect(refresh.token, 'refresh-secret');
    },
  );

  test('logout-all clears this device once the server confirmed', () async {
    final access = AccessTokenStore()..set('access-secret');
    final refresh = _MemoryRefreshTokenStore()..token = 'refresh-secret';
    final remote = _FakeAuthRemote();
    final repository = _repository(remote, access, refresh);

    final result = await repository.logoutAll();

    expect(result, isA<Success<void>>());
    expect(remote.logoutAllCalls, 1);
    expect(access.token, isNull);
    expect(refresh.token, isNull);
  });
}

AuthRepositoryImpl _repository(
  _FakeAuthRemote remote,
  AccessTokenStore access,
  _MemoryRefreshTokenStore refresh,
) {
  final sessions = SessionStore(access, refresh);
  return AuthRepositoryImpl(
    remote,
    const _FakeDeviceProvider(),
    sessions,
    const FailureMapper(),
    SessionRefreshCoordinator(_FakeRefreshClient(), refresh, sessions),
    refresh,
  );
}

final class _FakeAuthRemote implements AuthRemoteDataSource {
  _FakeAuthRemote({this.throwOnLogout = false});

  final bool throwOnLogout;
  AppDevice? device;
  @override
  Future<String?> sendOtp(String phone) async => sentCode;

  String? sentCode;

  @override
  Future<AuthResponse> me() async => AuthResponse(
    userId: 7,
    phone: '+994501234567',
    role: AuthResponseRoleEnum.BUYER,
  );

  @override
  Future<void> logout(String refreshToken) async {
    if (throwOnLogout) throw StateError('server unavailable');
  }

  int logoutAllCalls = 0;

  @override
  Future<void> logoutAll() async {
    logoutAllCalls++;
    if (throwOnLogout) throw StateError('server unavailable');
  }
  @override
  Future<MobileTokenResponse> verifyOtp({
    required String phone,
    required String code,
    required AppDevice device,
  }) async {
    this.device = device;
    return MobileTokenResponse(
      accessToken: 'access-secret',
      refreshToken: 'refresh-secret',
      user: AuthResponse(
        userId: 7,
        phone: phone,
        role: AuthResponseRoleEnum.BUYER,
      ),
    );
  }
}

final class _FakeRefreshClient implements RefreshSessionClient {
  @override
  Future<RefreshedTokens> refresh(String refreshToken) async =>
      const RefreshedTokens(
        accessToken: 'restored-access',
        refreshToken: 'restored-refresh',
      );
}

final class _FakeDeviceProvider implements AppDeviceProvider {
  const _FakeDeviceProvider();
  @override
  Future<AppDevice> get() async => const AppDevice(
    id: 'installation-id',
    platform: 'IOS',
    appVersion: '1.0.0',
  );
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
