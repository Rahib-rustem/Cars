import 'package:dio/dio.dart';

import 'package:avtoline_mobile/src/core/auth/session_refresh_coordinator.dart';

final class SessionRefreshInterceptor extends Interceptor {
  SessionRefreshInterceptor(this._dio, this._coordinator);

  static const _replayed = 'sessionRefreshReplayed';

  /// Credential calls answer 401 for a wrong code or a dead refresh token —
  /// refreshing those would loop. Every other auth call (/me on resume,
  /// logout-all) is an ordinary signed-in call and must refresh like any
  /// other: skipping all of /auth/ signed users out after 15 minutes in the
  /// background (AUTH-MOB-020).
  static final _credentialCall = RegExp(
    r'/api/mobile/v1/auth/(otp/|refresh$|logout$)',
  );

  final Dio _dio;
  final SessionRefreshCoordinator _coordinator;

  @override
  Future<void> onError(
    DioException err,
    ErrorInterceptorHandler handler,
  ) async {
    final request = err.requestOptions;
    if (err.response?.statusCode != 401 ||
        request.extra[_replayed] == true ||
        _credentialCall.hasMatch(request.path)) {
      handler.next(err);
      return;
    }

    final token = await _coordinator.refresh();
    if (token == null) {
      handler.next(err);
      return;
    }

    try {
      request
        ..extra[_replayed] = true
        ..headers['Authorization'] = 'Bearer $token';
      handler.resolve(await _dio.fetch<Object?>(request));
    } on DioException catch (replayError) {
      handler.next(replayError);
    }
  }
}
