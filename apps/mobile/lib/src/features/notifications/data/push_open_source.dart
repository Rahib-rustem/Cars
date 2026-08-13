import 'dart:async';

import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';

abstract interface class PushOpenSource {
  Future<Map<String, dynamic>?> initialData();
  Stream<Map<String, dynamic>> get opened;
}

final class FirebasePushOpenSource implements PushOpenSource {
  FirebasePushOpenSource._(this._initial, this._opened);

  final Map<String, dynamic>? _initial;
  final Stream<Map<String, dynamic>> _opened;

  static Future<FirebasePushOpenSource?> create() async {
    try {
      await Firebase.initializeApp();
      final messaging = FirebaseMessaging.instance;
      final initial = await messaging.getInitialMessage();
      return FirebasePushOpenSource._(
        initial?.data,
        FirebaseMessaging.onMessageOpenedApp.map((message) => message.data),
      );
    } on FirebaseException {
      // Flavor-specific Firebase files are provisioned outside source control.
      return null;
    }
  }

  @override
  Future<Map<String, dynamic>?> initialData() async => _initial;

  @override
  Stream<Map<String, dynamic>> get opened => _opened;
}

@pragma('vm:entry-point')
Future<void> firebaseMessagingBackgroundHandler(RemoteMessage message) async {
  await Firebase.initializeApp();
  // Navigation occurs only after the user taps the system notification.
}
