import 'package:avtoline_mobile/src/core/auth/session_store.dart';
import 'package:avtoline_mobile/src/core/auth/session_refresh_coordinator.dart';
import 'package:avtoline_mobile/src/core/auth/token_store.dart';
import 'package:avtoline_mobile/src/core/device/app_device_provider.dart';
import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/data/auth_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_repository.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';
import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

final class AuthRepositoryImpl implements AuthRepository {
  const AuthRepositoryImpl(
    this._remote,
    this._devices,
    this._sessionStore,
    this._failureMapper,
    this._refreshCoordinator,
    this._refreshTokens,
  );

  final AuthRemoteDataSource _remote;
  final AppDeviceProvider _devices;
  final SessionStore _sessionStore;
  final FailureMapper _failureMapper;
  final SessionRefreshCoordinator _refreshCoordinator;
  final RefreshTokenStore _refreshTokens;

  @override
  Future<Result<String?>> sendOtp(String phone) async {
    try {
      return Success(await _remote.sendOtp(phone));
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  @override
  Future<Result<AuthUser>> verifyOtp({
    required String phone,
    required String code,
  }) async {
    try {
      final response = await _remote.verifyOtp(
        phone: phone,
        code: code,
        device: await _devices.get(),
      );
      final accessToken = response.accessToken;
      final refreshToken = response.refreshToken;
      final user = response.user;
      if (accessToken == null ||
          accessToken.isEmpty ||
          refreshToken == null ||
          refreshToken.isEmpty ||
          user?.userId == null ||
          user?.phone == null) {
        throw const FormatException('Incomplete auth response');
      }
      await _sessionStore.save(
        accessToken: accessToken,
        refreshToken: refreshToken,
      );
      return Success(
        AuthUser(id: user!.userId!, phone: user.phone!, role: user.role?.value),
      );
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  @override
  Future<Result<AuthUser?>> restoreSession() async {
    try {
      final accessToken = await _refreshCoordinator.refresh();
      if (accessToken == null) return const Success(null);
      return Success(_mapUser(await _remote.me()));
    } on Object catch (error) {
      if (sessionRejectedByServer(error)) await _sessionStore.clear();
      return Failure(_failureMapper.from(error));
    }
  }

  /// Offline or a 5xx on resume keeps the session — only a server refusal
  /// (after the interceptor's one refresh) signs the user out (AUTH-MOB-022).
  @override
  Future<Result<AuthUser>> validateSession() async {
    try {
      return Success(_mapUser(await _remote.me()));
    } on Object catch (error) {
      if (sessionRejectedByServer(error)) await _sessionStore.clear();
      return Failure(_failureMapper.from(error));
    }
  }

  @override
  Future<Result<void>> logout() async {
    Object? error;
    try {
      final refreshToken = await _refreshTokens.read();
      if (refreshToken != null && refreshToken.isNotEmpty) {
        await _remote.logout(refreshToken);
      }
    } on Object catch (caught) {
      error = caught;
    } finally {
      await _sessionStore.clear();
    }
    return error == null
        ? const Success(null)
        : Failure(_failureMapper.from(error));
  }

  /// Unlike [logout], a failure keeps this device signed in: the other devices were not
  /// signed out, so the user must see that and be able to retry.
  @override
  Future<Result<void>> logoutAll() async {
    try {
      await _remote.logoutAll();
    } on Object catch (caught) {
      return Failure(_failureMapper.from(caught));
    }
    await _sessionStore.clear();
    return const Success(null);
  }

  @override
  Future<void> clearLocalSession() => _sessionStore.clear();

  AuthUser _mapUser(AuthResponse user) {
    if (user.userId == null || user.phone == null) {
      throw const FormatException('Incomplete user response');
    }
    return AuthUser(
      id: user.userId!,
      phone: user.phone!,
      role: user.role?.value,
    );
  }
}
