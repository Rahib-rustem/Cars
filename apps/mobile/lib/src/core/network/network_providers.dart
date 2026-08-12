import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:logging/logging.dart';

import '../auth/token_store.dart';
import '../config/environment_provider.dart';
import '../logging/safe_log_interceptor.dart';
import 'access_token_interceptor.dart';
import 'network_monitor.dart';

final accessTokenStoreProvider = Provider<AccessTokenStore>((ref) {
  return AccessTokenStore();
});

final refreshTokenStoreProvider = Provider<RefreshTokenStore>((ref) {
  const storage = FlutterSecureStorage(
    aOptions: AndroidOptions(),
    iOptions: IOSOptions(
      accessibility: KeychainAccessibility.first_unlock_this_device,
    ),
  );
  return SecureRefreshTokenStore(storage);
});

final networkMonitorProvider = Provider<NetworkMonitor>((ref) {
  return ConnectivityNetworkMonitor(Connectivity());
});

final dioProvider = Provider<Dio>((ref) {
  final environment = ref.watch(appEnvironmentProvider);
  final baseUrl = environment.apiBaseUri.toString();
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
