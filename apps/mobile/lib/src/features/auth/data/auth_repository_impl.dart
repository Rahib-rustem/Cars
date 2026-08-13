import 'package:avtoline_mobile/src/core/auth/session_store.dart';
import 'package:avtoline_mobile/src/core/device/app_device_provider.dart';
import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/data/auth_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_repository.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';

final class AuthRepositoryImpl implements AuthRepository {
  const AuthRepositoryImpl(
    this._remote,
    this._devices,
    this._sessionStore,
    this._failureMapper,
  );

  final AuthRemoteDataSource _remote;
  final AppDeviceProvider _devices;
  final SessionStore _sessionStore;
  final FailureMapper _failureMapper;

  @override
  Future<Result<void>> sendOtp(String phone) async {
    try {
      await _remote.sendOtp(phone);
      return const Success(null);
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
}
