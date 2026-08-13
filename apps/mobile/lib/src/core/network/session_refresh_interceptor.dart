import 'package:dio/dio.dart';

import 'package:avtoline_mobile/src/core/auth/session_refresh_coordinator.dart';

final class SessionRefreshInterceptor extends Interceptor {
  SessionRefreshInterceptor(this._dio, this._coordinator);

  static const _replayed = 'sessionRefreshReplayed';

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
        request.path.contains('/api/mobile/v1/auth/')) {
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
