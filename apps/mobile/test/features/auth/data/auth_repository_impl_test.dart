import 'package:avtoline_mobile/src/core/auth/session_store.dart';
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
}

final class _FakeAuthRemote implements AuthRemoteDataSource {
  AppDevice? device;
  @override
  Future<void> sendOtp(String phone) async {}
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
