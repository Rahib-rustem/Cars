import 'dart:async';
import 'dart:typed_data';

import 'package:avtoline_mobile/src/core/auth/session_refresh_coordinator.dart';
import 'package:avtoline_mobile/src/core/auth/session_store.dart';
import 'package:avtoline_mobile/src/core/auth/token_store.dart';
import 'package:avtoline_mobile/src/core/network/session_refresh_interceptor.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test(
    'concurrent 401 responses refresh once and replay each request once',
    () async {
      final access = AccessTokenStore()..set('expired-access');
      final refresh = _MemoryRefreshTokenStore()..token = 'refresh-1';
      final client = _ControlledRefreshClient();
      final coordinator = SessionRefreshCoordinator(
        client,
        refresh,
        SessionStore(access, refresh),
      );
      final adapter = _TokenAwareAdapter();
      final dio = Dio(BaseOptions(baseUrl: 'https://api.example'))
        ..httpClientAdapter = adapter;
      dio.interceptors.add(SessionRefreshInterceptor(dio, coordinator));

      final first = dio.get<Object>(
        '/one',
        options: Options(headers: {'Authorization': 'Bearer expired-access'}),
      );
      final second = dio.get<Object>(
        '/two',
        options: Options(headers: {'Authorization': 'Bearer expired-access'}),
      );
      await client.started.future.timeout(const Duration(seconds: 2));
      expect(client.calls, 1);

      client.completer.complete(
        const RefreshedTokens(
          accessToken: 'fresh-access',
          refreshToken: 'refresh-2',
        ),
      );
      final responses = await Future.wait([first, second]);

      expect(responses.map((response) => response.statusCode), [200, 200]);
      expect(adapter.calls, 4);
    },
  );
}

final class _TokenAwareAdapter implements HttpClientAdapter {
  int calls = 0;

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    calls += 1;
    final authorized =
        options.headers['Authorization'] == 'Bearer fresh-access';
    return ResponseBody.fromString(
      authorized ? '{}' : '{"code":"auth.unauthorized"}',
      authorized ? 200 : 401,
      headers: {
        Headers.contentTypeHeader: ['application/json'],
      },
    );
  }

  @override
  void close({bool force = false}) {}
}

final class _ControlledRefreshClient implements RefreshSessionClient {
  final completer = Completer<RefreshedTokens>();
  final started = Completer<void>();
  int calls = 0;
  @override
  Future<RefreshedTokens> refresh(String refreshToken) {
    calls += 1;
    if (!started.isCompleted) started.complete();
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
