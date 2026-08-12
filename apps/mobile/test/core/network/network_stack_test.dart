import 'dart:async';
import 'dart:typed_data';

import 'package:avtoline_mobile/src/core/auth/token_store.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/logging/safe_log_interceptor.dart';
import 'package:avtoline_mobile/src/core/network/access_token_interceptor.dart';
import 'package:dio/dio.dart';
import 'package:avtoline_mobile/src/core/config/app_environment.dart';
import 'package:avtoline_mobile/src/core/config/environment_provider.dart';
import 'package:avtoline_mobile/src/core/network/network_providers.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:logging/logging.dart';

void main() {
  test('generated API paths are resolved once from the backend origin', () {
    final container = ProviderContainer(
      overrides: [
        appEnvironmentProvider.overrideWithValue(AppEnvironment.production),
      ],
    );
    addTearDown(container.dispose);

    final dio = container.read(dioProvider);

    expect(dio.options.baseUrl, 'https://avtoline.az/');
    expect(
      Uri.parse(
        dio.options.baseUrl,
      ).resolve('/api/mobile/v1/catalog/listings').toString(),
      'https://avtoline.az/api/mobile/v1/catalog/listings',
    );
  });
  group('mobile network stack', () {
    test(
      'access token remains in memory and is attached as Bearer auth',
      () async {
        final tokenStore = AccessTokenStore()..set('access-secret');
        final adapter = _RecordingAdapter();
        final dio =
            Dio(BaseOptions(baseUrl: 'https://avtoline.az/api/mobile/v1/'))
              ..httpClientAdapter = adapter
              ..interceptors.add(AccessTokenInterceptor(tokenStore));

        await dio.get<void>('devices');

        expect(
          adapter.lastOptions?.headers['Authorization'],
          'Bearer access-secret',
        );
        tokenStore.clear();
        expect(tokenStore.token, isNull);
      },
    );

    test(
      'safe HTTP logs exclude query, headers, and payload secrets',
      () async {
        final records = <LogRecord>[];
        final previousLevel = Logger.root.level;
        Logger.root.level = Level.ALL;
        addTearDown(() => Logger.root.level = previousLevel);
        final logger = Logger('safe-http-test');
        final subscription = logger.onRecord.listen(records.add);
        addTearDown(subscription.cancel);
        final dio = Dio()..httpClientAdapter = _RecordingAdapter();
        dio.interceptors.add(SafeLogInterceptor(logger));

        await dio.post<void>(
          'https://avtoline.az/api/mobile/v1/auth/refresh',
          queryParameters: const {'token': 'query-secret'},
          options: Options(
            headers: const {'Authorization': 'Bearer header-secret'},
          ),
          data: const {'refreshToken': 'body-secret'},
        );
        await Future<void>.delayed(Duration.zero);

        final output = records.map((record) => record.message).join('\n');
        expect(output, contains('/api/mobile/v1/auth/refresh'));
        expect(output, isNot(contains('query-secret')));
        expect(output, isNot(contains('header-secret')));
        expect(output, isNot(contains('body-secret')));
      },
    );

    test('maps backend codes to typed failures without leaking exceptions', () {
      const mapper = FailureMapper();
      final options = RequestOptions(path: '/auth/refresh');
      final unauthorized = DioException(
        requestOptions: options,
        response: Response<dynamic>(
          requestOptions: options,
          statusCode: 401,
          data: const {'code': 'auth.refresh_expired'},
        ),
      );

      final failure = mapper.from(unauthorized);

      expect(failure, isA<UnauthorizedFailure>());
      expect(failure.code, 'auth.refresh_expired');
      expect(mapper.from(StateError('internal')), isA<UnexpectedFailure>());
    });
  });
}

final class _RecordingAdapter implements HttpClientAdapter {
  RequestOptions? lastOptions;

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    lastOptions = options;
    return ResponseBody.fromString(
      '{}',
      200,
      headers: {
        Headers.contentTypeHeader: [Headers.jsonContentType],
      },
    );
  }

  @override
  void close({bool force = false}) {}
}
