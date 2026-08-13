import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:logging/logging.dart';

import 'package:avtoline_mobile/src/core/auth/token_store.dart';
import 'package:avtoline_mobile/src/core/config/environment_provider.dart';
import 'package:avtoline_mobile/src/core/logging/safe_log_interceptor.dart';
import 'package:avtoline_mobile/src/core/network/access_token_interceptor.dart';
import 'package:avtoline_mobile/src/core/network/network_monitor.dart';

final accessTokenStoreProvider = Provider<AccessTokenStore>((ref) {
  return AccessTokenStore();
});

final secureStorageProvider = Provider<FlutterSecureStorage>((ref) {
  return const FlutterSecureStorage(
    aOptions: AndroidOptions(),
    iOptions: IOSOptions(
      accessibility: KeychainAccessibility.first_unlock_this_device,
    ),
  );
});

final refreshTokenStoreProvider = Provider<RefreshTokenStore>((ref) {
  return SecureRefreshTokenStore(ref.watch(secureStorageProvider));
});

final networkMonitorProvider = Provider<NetworkMonitor>((ref) {
  return ConnectivityNetworkMonitor(Connectivity());
});

final dioProvider = Provider<Dio>((ref) {
  final environment = ref.watch(appEnvironmentProvider);
  // Generated OpenAPI operations contain the full `/api/mobile/v1/...` path.
  // Keep Dio at the origin boundary to avoid duplicating the API prefix.
  final baseUrl = environment.apiBaseUri.origin;
  final dio = Dio(
    BaseOptions(
      baseUrl: baseUrl.endsWith('/') ? baseUrl : '$baseUrl/',
      connectTimeout: const Duration(seconds: 15),
      receiveTimeout: const Duration(seconds: 30),
      sendTimeout: const Duration(seconds: 30),
      headers: const {'Accept': 'application/json'},
    ),
  );
  dio.interceptors.addAll([
    AccessTokenInterceptor(ref.watch(accessTokenStoreProvider)),
    SafeLogInterceptor(Logger('http')),
  ]);
  ref.onDispose(() => dio.close(force: true));
  return dio;
});
