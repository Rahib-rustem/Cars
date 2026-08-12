import 'package:dio/dio.dart';
import 'package:logging/logging.dart';

final class SafeLogInterceptor extends Interceptor {
  SafeLogInterceptor(this._logger);

  final Logger _logger;

  @override
  void onRequest(RequestOptions options, RequestInterceptorHandler handler) {
    _logger.fine('HTTP ${options.method} ${options.uri.path}');
    handler.next(options);
  }

  @override
  void onResponse(
    Response<dynamic> response,
    ResponseInterceptorHandler handler,
  ) {
    _logger.fine(
      'HTTP ${response.statusCode ?? 0} '
      '${response.requestOptions.method} ${response.requestOptions.uri.path}',
    );
    handler.next(response);
  }

  @override
  void onError(DioException err, ErrorInterceptorHandler handler) {
    _logger.warning(
      'HTTP ${err.response?.statusCode ?? 0} '
      '${err.requestOptions.method} ${err.requestOptions.uri.path}',
    );
    handler.next(err);
  }
}
