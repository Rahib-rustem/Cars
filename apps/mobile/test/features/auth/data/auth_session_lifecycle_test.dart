import 'dart:convert';
import 'dart:typed_data';

import 'package:avtoline_mobile/src/core/auth/session_refresh_coordinator.dart';
import 'package:avtoline_mobile/src/core/auth/session_store.dart';
import 'package:avtoline_mobile/src/core/auth/token_store.dart';
import 'package:avtoline_mobile/src/core/device/app_device.dart';
import 'package:avtoline_mobile/src/core/device/app_device_provider.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/network/access_token_interceptor.dart';
import 'package:avtoline_mobile/src/core/network/api_refresh_session_client.dart';
import 'package:avtoline_mobile/src/core/network/session_refresh_interceptor.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/data/auth_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/auth/data/auth_repository_impl.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';
import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

/// The app's session lifecycle through the REAL network stack — the same
/// interceptors and generated API the app wires in `network_providers.dart`
/// (AccessTokenInterceptor + SessionRefreshInterceptor on the main Dio, a
/// separate Dio for /refresh) — against a fake backend
/// (docs/flows/auth/CASES.md AUTH-MOB-*).
///
/// Tests with `skip: '🐞 …'` assert the expected behaviour of an open bug; they
/// were run with the skip removed and seen failing (FLOW-HEALTH.md, auth).
void main() {
  test('cold start: stored refresh token → rotated pair saved → /me with '
      'the new Bearer → signed in', () async {
    final stack = _Stack(refreshToken: 'refresh-1');

    final result = await stack.repository.restoreSession();

    expect((result as Success<AuthUser?>).value?.id, 7);
    expect(stack.refresh.token, 'refresh-2');
    expect(stack.access.token, 'fresh-access');
    expect(stack.backend.meAuthorizations, ['Bearer fresh-access']);
    expect(stack.backend.refreshBodies.single, {'refreshToken': 'refresh-1'});
  });

  test('cold start without a stored refresh token: anonymous, no network '
      'call at all', () async {
    final stack = _Stack();

    final result = await stack.repository.restoreSession();

    expect((result as Success<AuthUser?>).value, isNull);
    expect(stack.backend.calls, isEmpty);
  });

  test('cold start with a refresh token the server rejects (reused/expired/'
      'logged out everywhere): local tokens are deleted, anonymous', () async {
    final stack = _Stack(refreshToken: 'refresh-1')
      ..backend.refreshReply = _Reply.unauthorized('auth.refresh_reused');

    final result = await stack.repository.restoreSession();

    expect((result as Success<AuthUser?>).value, isNull);
    expect(stack.refresh.token, isNull);
    expect(stack.access.token, isNull);
  });

  test('an ordinary signed-in call whose access token expired is refreshed '
      'once and replayed with the new Bearer', () async {
    final stack = _Stack(refreshToken: 'refresh-1', accessToken: 'expired');

    final response = await stack.dio.get<Object?>('/api/mobile/v1/favorites');

    expect(response.statusCode, 200);
    expect(stack.backend.refreshBodies, hasLength(1));
    expect(stack.backend.favoritesAuthorizations, [
      'Bearer expired',
      'Bearer fresh-access',
    ]);
  });

  test('no access token in memory: no Authorization header is sent', () async {
    final stack = _Stack();
    await stack.dio.get<Object?>('/api/mobile/v1/catalog/listings');
    expect(stack.backend.lastAuthorization, isNull);
  });

  test(
    'app resumed after >15 min in the background: /me answers 401 for the '
    'expired access token → the app refreshes and stays signed in',
    () async {
      final stack = _Stack(refreshToken: 'refresh-1', accessToken: 'expired');

      final result = await stack.repository.validateSession();

      expect(result, isA<Success<AuthUser>>());
      expect(stack.refresh.token, 'refresh-2');
    },
    skip:
        '🐞 AUTH-MOB-020 — SessionRefreshInterceptor skips every '
        '/api/mobile/v1/auth/ path, so the resume check /auth/me is never '
        'refreshed and the user is signed out; see FLOW-HEALTH.md',
  );

  test(
    'cold start while offline: the refresh token is kept, so the user is '
    'still signed in once the network is back',
    () async {
      final stack = _Stack(refreshToken: 'refresh-1')
        ..backend.refreshReply = _Reply.offline();

      await stack.repository.restoreSession();

      expect(stack.refresh.token, 'refresh-1');
    },
    skip:
        '🐞 AUTH-MOB-021 — SessionRefreshCoordinator clears the session on any '
        'error, including no network; see FLOW-HEALTH.md',
  );

  test(
    'app resumed while offline: the session is kept',
    () async {
      final stack = _Stack(refreshToken: 'refresh-1', accessToken: 'live')
        ..backend.meReply = _Reply.offline();

      final result = await stack.repository.validateSession();

      expect(stack.refresh.token, 'refresh-1');
      expect(result, isA<Failure<AuthUser>>());
      expect((result as Failure<AuthUser>).failure, isA<NetworkFailure>());
    },
    skip:
        '🐞 AUTH-MOB-022 — validateSession clears the session on any failure, '
        'including no network; see FLOW-HEALTH.md',
  );

  test('app resumed with a live access token: /me confirms, nothing is '
      'refreshed', () async {
    final stack = _Stack(refreshToken: 'refresh-1', accessToken: 'live');

    final result = await stack.repository.validateSession();

    expect(result, isA<Success<AuthUser>>());
    expect(stack.backend.refreshBodies, isEmpty);
  });
}

final class _Reply {
  const _Reply(this.status, this.body, {this.offline = false});
  factory _Reply.unauthorized(String code) => _Reply(401, {'code': code});
  factory _Reply.offline() => const _Reply(0, null, offline: true);
  final int status;
  final Object? body;
  final bool offline;
}

/// Fake backend: `live` and `fresh-access` are valid access tokens, anything
/// else on a protected path is 401 auth.unauthorized.
final class _FakeBackend implements HttpClientAdapter {
  final calls = <String>[];
  final meAuthorizations = <String?>[];
  final favoritesAuthorizations = <String?>[];
  final refreshBodies = <Object?>[];
  String? lastAuthorization;
  _Reply? refreshReply;
  _Reply? meReply;

  static const _validTokens = {'Bearer live', 'Bearer fresh-access'};

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    final auth = options.headers['Authorization'] as String?;
    lastAuthorization = auth;
    calls.add('${options.method} ${options.path}');
    _Reply reply;
    if (options.path.endsWith('/api/mobile/v1/auth/refresh')) {
      refreshBodies.add(
        options.data is String
            ? jsonDecode(options.data as String)
            : options.data,
      );
      reply =
          refreshReply ??
          const _Reply(200, {
            'tokenType': 'Bearer',
            'accessToken': 'fresh-access',
            'accessTokenExpiresInSeconds': 900,
            'refreshToken': 'refresh-2',
            'user': {'userId': 7, 'phone': '+994501234567', 'role': 'BUYER'},
          });
    } else if (options.path.endsWith('/api/mobile/v1/auth/me')) {
      meAuthorizations.add(auth);
      reply =
          meReply ??
          (_validTokens.contains(auth)
              ? const _Reply(200, {
                  'userId': 7,
                  'phone': '+994501234567',
                  'role': 'BUYER',
                })
              : _Reply.unauthorized('auth.unauthorized'));
    } else if (options.path.endsWith('/api/mobile/v1/favorites')) {
      favoritesAuthorizations.add(auth);
      reply = _validTokens.contains(auth)
          ? const _Reply(200, <String, Object>{})
          : _Reply.unauthorized('auth.unauthorized');
    } else {
      reply = const _Reply(200, <String, Object>{});
    }
    if (reply.offline) {
      throw DioException(
        requestOptions: options,
        type: DioExceptionType.connectionError,
        message: 'offline',
      );
    }
    return ResponseBody.fromString(
      jsonEncode(reply.body),
      reply.status,
      headers: {
        Headers.contentTypeHeader: ['application/json'],
      },
    );
  }

  @override
  void close({bool force = false}) {}
}

final class _Stack {
  _Stack({String? refreshToken, String? accessToken}) {
    if (refreshToken != null) refresh.token = refreshToken;
    if (accessToken != null) access.set(accessToken);
    final sessions = SessionStore(access, refresh);
    final refreshDio = Dio(BaseOptions(baseUrl: 'https://api.example/'))
      ..httpClientAdapter = backend;
    final coordinator = SessionRefreshCoordinator(
      ApiRefreshSessionClient(MobileAuthApi(refreshDio)),
      refresh,
      sessions,
    );
    dio = Dio(BaseOptions(baseUrl: 'https://api.example/'))
      ..httpClientAdapter = backend;
    dio.interceptors.addAll([
      AccessTokenInterceptor(access),
      SessionRefreshInterceptor(dio, coordinator),
    ]);
    repository = AuthRepositoryImpl(
      ApiAuthRemoteDataSource(MobileAuthApi(dio)),
      const _Device(),
      sessions,
      const FailureMapper(),
      coordinator,
      refresh,
    );
  }

  final backend = _FakeBackend();
  final access = AccessTokenStore();
  final refresh = _MemoryRefreshTokenStore();
  late final Dio dio;
  late final AuthRepositoryImpl repository;
}

final class _Device implements AppDeviceProvider {
  const _Device();
  @override
  Future<AppDevice> get() async =>
      const AppDevice(id: 'device-1', platform: 'IOS', appVersion: '1.0.0');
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
