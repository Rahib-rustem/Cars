//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

import 'package:dio/dio.dart';
import 'package:avtoline_mobile_api/src/auth/api_key_auth.dart';
import 'package:avtoline_mobile_api/src/auth/basic_auth.dart';
import 'package:avtoline_mobile_api/src/auth/bearer_auth.dart';
import 'package:avtoline_mobile_api/src/auth/oauth.dart';
import 'package:avtoline_mobile_api/src/api/mobile_account_api.dart';
import 'package:avtoline_mobile_api/src/api/mobile_auth_api.dart';
import 'package:avtoline_mobile_api/src/api/mobile_bootstrap_api.dart';
import 'package:avtoline_mobile_api/src/api/mobile_catalog_controller_api.dart';
import 'package:avtoline_mobile_api/src/api/mobile_dashboard_api.dart';
import 'package:avtoline_mobile_api/src/api/mobile_dealer_api.dart';
import 'package:avtoline_mobile_api/src/api/mobile_dealer_salon_api.dart';
import 'package:avtoline_mobile_api/src/api/mobile_devices_api.dart';
import 'package:avtoline_mobile_api/src/api/mobile_favorites_controller_api.dart';
import 'package:avtoline_mobile_api/src/api/mobile_inquiry_controller_api.dart';
import 'package:avtoline_mobile_api/src/api/mobile_listings_api.dart';
import 'package:avtoline_mobile_api/src/api/mobile_media_api.dart';
import 'package:avtoline_mobile_api/src/api/mobile_notifications_api.dart';
import 'package:avtoline_mobile_api/src/api/mobile_search_controller_api.dart';
import 'package:avtoline_mobile_api/src/api/mobile_team_api.dart';

class AvtolineMobileApi {
  static const String basePath = r'http://localhost';

  final Dio dio;
  AvtolineMobileApi({
    Dio? dio,
    String? basePathOverride,
    List<Interceptor>? interceptors,
  }) : this.dio =
           dio ??
           Dio(
             BaseOptions(
               baseUrl: basePathOverride ?? basePath,
               connectTimeout: const Duration(milliseconds: 5000),
               receiveTimeout: const Duration(milliseconds: 3000),
             ),
           ) {
    if (interceptors == null) {
      this.dio.interceptors.addAll([
        OAuthInterceptor(),
        BasicAuthInterceptor(),
        BearerAuthInterceptor(),
        ApiKeyAuthInterceptor(),
      ]);
    } else {
      this.dio.interceptors.addAll(interceptors);
    }
  }

  void setOAuthToken(String name, String token) {
    if (this.dio.interceptors.any((i) => i is OAuthInterceptor)) {
      (this.dio.interceptors.firstWhere((i) => i is OAuthInterceptor)
                  as OAuthInterceptor)
              .tokens[name] =
          token;
    }
  }

  void setBearerAuth(String name, String token) {
    if (this.dio.interceptors.any((i) => i is BearerAuthInterceptor)) {
      (this.dio.interceptors.firstWhere((i) => i is BearerAuthInterceptor)
                  as BearerAuthInterceptor)
              .tokens[name] =
          token;
    }
  }

  void setBasicAuth(String name, String username, String password) {
    if (this.dio.interceptors.any((i) => i is BasicAuthInterceptor)) {
      (this.dio.interceptors.firstWhere((i) => i is BasicAuthInterceptor)
              as BasicAuthInterceptor)
          .authInfo[name] = BasicAuthInfo(
        username,
        password,
      );
    }
  }

  void setApiKey(String name, String apiKey) {
    if (this.dio.interceptors.any((i) => i is ApiKeyAuthInterceptor)) {
      (this.dio.interceptors.firstWhere(
                    (element) => element is ApiKeyAuthInterceptor,
                  )
                  as ApiKeyAuthInterceptor)
              .apiKeys[name] =
          apiKey;
    }
  }

  /// Get MobileAccountApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  MobileAccountApi getMobileAccountApi() {
    return MobileAccountApi(dio);
  }

  /// Get MobileAuthApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  MobileAuthApi getMobileAuthApi() {
    return MobileAuthApi(dio);
  }

  /// Get MobileBootstrapApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  MobileBootstrapApi getMobileBootstrapApi() {
    return MobileBootstrapApi(dio);
  }

  /// Get MobileCatalogControllerApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  MobileCatalogControllerApi getMobileCatalogControllerApi() {
    return MobileCatalogControllerApi(dio);
  }

  /// Get MobileDashboardApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  MobileDashboardApi getMobileDashboardApi() {
    return MobileDashboardApi(dio);
  }

  /// Get MobileDealerApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  MobileDealerApi getMobileDealerApi() {
    return MobileDealerApi(dio);
  }

  /// Get MobileDealerSalonApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  MobileDealerSalonApi getMobileDealerSalonApi() {
    return MobileDealerSalonApi(dio);
  }

  /// Get MobileDevicesApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  MobileDevicesApi getMobileDevicesApi() {
    return MobileDevicesApi(dio);
  }

  /// Get MobileFavoritesControllerApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  MobileFavoritesControllerApi getMobileFavoritesControllerApi() {
    return MobileFavoritesControllerApi(dio);
  }

  /// Get MobileInquiryControllerApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  MobileInquiryControllerApi getMobileInquiryControllerApi() {
    return MobileInquiryControllerApi(dio);
  }

  /// Get MobileListingsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  MobileListingsApi getMobileListingsApi() {
    return MobileListingsApi(dio);
  }

  /// Get MobileMediaApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  MobileMediaApi getMobileMediaApi() {
    return MobileMediaApi(dio);
  }

  /// Get MobileNotificationsApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  MobileNotificationsApi getMobileNotificationsApi() {
    return MobileNotificationsApi(dio);
  }

  /// Get MobileSearchControllerApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  MobileSearchControllerApi getMobileSearchControllerApi() {
    return MobileSearchControllerApi(dio);
  }

  /// Get MobileTeamApi instance, base route and serializer can be overridden by a given but be careful,
  /// by doing that all interceptors will not be executed
  MobileTeamApi getMobileTeamApi() {
    return MobileTeamApi(dio);
  }
}
