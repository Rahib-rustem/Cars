import 'package:dio/dio.dart';

import '../auth/token_store.dart';

final class AccessTokenInterceptor extends Interceptor {
  AccessTokenInterceptor(this._tokenStore);

  final AccessTokenStore _tokenStore;

  @override
  void onRequest(RequestOptions options, RequestInterceptorHandler handler) {
    final token = _tokenStore.token;
    if (token != null && token.isNotEmpty) {
      options.headers['Authorization'] = 'Bearer $token';
    }
    handler.next(options);
  }
}
