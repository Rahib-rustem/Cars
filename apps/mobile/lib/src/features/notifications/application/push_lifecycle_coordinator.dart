import 'dart:async';

import 'package:flutter/foundation.dart';

import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/notifications/data/push_messaging_gateway.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/push_device_repository.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/push_permission.dart';

final class PushLifecycleCoordinator {
  PushLifecycleCoordinator({
    required SessionController session,
    required PushMessagingGateway messaging,
    required PushDeviceRepository devices,
    required String Function() locale,
  }) : this._(session, messaging, devices, locale);

  PushLifecycleCoordinator._(
    this._session,
    this._messaging,
    this._devices,
    this._locale,
  );

  final SessionController _session;
  final PushMessagingGateway _messaging;
  final PushDeviceRepository _devices;
  final String Function() _locale;
  StreamSubscription<String>? _refreshSubscription;
  bool _ready = false;
  bool _syncing = false;

  /// Last known OS permission state, for UI branching (granted/denied/not
  /// yet asked). Null until the first [sync] completes.
  final ValueNotifier<PushPermission?> status = ValueNotifier(null);

  Future<void> start() async {
    if (_ready || !await _messaging.initialize()) return;
    _ready = true;
    _session.addListener(_sessionChanged);
    _refreshSubscription = _messaging.tokenRefreshes.listen(_registerToken);
    await sync();
  }

  Future<void> sync({bool requestPermission = false}) async {
    if (!_ready || _syncing || _session.status != SessionStatus.authenticated) {
      return;
    }
    _syncing = true;
    try {
      var permission = await _messaging.permission();
      if (permission == PushPermission.notDetermined && requestPermission) {
        permission = await _messaging.requestPermission();
      }
      status.value = permission;
      if (permission != PushPermission.authorized &&
          permission != PushPermission.provisional) {
        return;
      }
      final token = await _messaging.token();
      if (token != null && token.isNotEmpty) await _registerToken(token);
    } finally {
      _syncing = false;
    }
  }

  Future<void> enable() => sync(requestPermission: true);

  Future<void> revoke() async {
    if (_session.status == SessionStatus.authenticated) {
      await _devices.revoke();
    }
  }

  void _sessionChanged() {
    if (_session.status == SessionStatus.authenticated) {
      unawaited(sync());
    }
  }

  Future<void> _registerToken(String token) async {
    if (_session.status != SessionStatus.authenticated || token.isEmpty) return;
    await _devices.register(token: token, locale: _normalizedLocale());
  }

  String _normalizedLocale() {
    final value = _locale().toLowerCase();
    return const {'az', 'ru', 'en'}.contains(value) ? value : 'az';
  }

  Future<void> dispose() async {
    _session.removeListener(_sessionChanged);
    await _refreshSubscription?.cancel();
    status.dispose();
  }
}
