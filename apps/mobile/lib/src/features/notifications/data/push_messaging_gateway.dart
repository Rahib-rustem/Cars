import 'dart:async';

import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';

import 'package:avtoline_mobile/src/features/notifications/domain/push_permission.dart';

abstract interface class PushMessagingGateway {
  Future<bool> initialize();
  Future<PushPermission> permission();
  Future<PushPermission> requestPermission();
  Future<String?> token();
  Stream<String> get tokenRefreshes;
}

final class FirebasePushMessagingGateway implements PushMessagingGateway {
  FirebasePushMessagingGateway([this._messaging]);

  FirebaseMessaging? _messaging;

  @override
  Future<bool> initialize() async {
    try {
      await Firebase.initializeApp();
      _messaging ??= FirebaseMessaging.instance;
      return true;
    } on FirebaseException {
      // Firebase config is provisioned per flavor outside source control.
      return false;
    }
  }

  @override
  Future<PushPermission> permission() async => _map(
    (await _requireMessaging().getNotificationSettings()).authorizationStatus,
  );

  @override
  Future<PushPermission> requestPermission() async => _map(
    (await _requireMessaging().requestPermission(
      alert: true,
      badge: true,
      sound: true,
      provisional: false,
    )).authorizationStatus,
  );

  @override
  Future<String?> token() => _requireMessaging().getToken();

  @override
  Stream<String> get tokenRefreshes => _requireMessaging().onTokenRefresh;

  FirebaseMessaging _requireMessaging() {
    final messaging = _messaging;
    if (messaging == null) {
      throw StateError('Push messaging is not initialized');
    }
    return messaging;
  }

  PushPermission _map(AuthorizationStatus status) => switch (status) {
    AuthorizationStatus.authorized => PushPermission.authorized,
    AuthorizationStatus.provisional => PushPermission.provisional,
    AuthorizationStatus.denied => PushPermission.denied,
    AuthorizationStatus.notDetermined => PushPermission.notDetermined,
  };
}
