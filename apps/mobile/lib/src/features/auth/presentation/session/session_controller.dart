import 'package:flutter/foundation.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_repository.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';

enum SessionStatus { restoring, anonymous, authenticated }

final class SessionController extends ChangeNotifier {
  SessionController(this._repository);

  final AuthRepository _repository;
  SessionStatus status = SessionStatus.restoring;
  AuthUser? user;
  AppFailure? failure;
  bool _disposed = false;

  Future<void> restore() async {
    status = SessionStatus.restoring;
    failure = null;
    _notify();
    final result = await _repository.restoreSession();
    if (_disposed) return;
    switch (result) {
      case Success(value: final restored):
        user = restored;
        status = restored == null
            ? SessionStatus.anonymous
            : SessionStatus.authenticated;
      case Failure(failure: final nextFailure):
        user = null;
        failure = nextFailure;
        status = SessionStatus.anonymous;
    }
    _notify();
  }

  void authenticated(AuthUser nextUser) {
    user = nextUser;
    failure = null;
    status = SessionStatus.authenticated;
    _notify();
  }

  Future<void> resume() async {
    if (status != SessionStatus.authenticated) return;
    final result = await _repository.validateSession();
    if (_disposed) return;
    switch (result) {
      case Success(value: final validated):
        user = validated;
        failure = null;
      case Failure(failure: final nextFailure):
        user = null;
        failure = nextFailure;
        status = SessionStatus.anonymous;
    }
    _notify();
  }

  Future<void> logout() async {
    final result = await _repository.logout();
    if (_disposed) return;
    user = null;
    status = SessionStatus.anonymous;
    failure = switch (result) {
      Success() => null,
      Failure(failure: final nextFailure) => nextFailure,
    };
    _notify();
  }

  /// Every session of this account on every device ends, this one included.
  /// Returns the failure when the server did not confirm — the user then stays
  /// signed in here, since the other devices are still signed in too.
  Future<AppFailure?> logoutAll() async {
    final result = await _repository.logoutAll();
    if (_disposed) return null;
    switch (result) {
      case Success():
        user = null;
        failure = null;
        status = SessionStatus.anonymous;
        _notify();
        return null;
      case Failure(failure: final nextFailure):
        return nextFailure;
    }
  }

  Future<void> accountDeleted() async {
    await _repository.clearLocalSession();
    if (_disposed) return;
    user = null;
    failure = null;
    status = SessionStatus.anonymous;
    _notify();
  }

  void _notify() {
    if (!_disposed) notifyListeners();
  }

  @override
  void dispose() {
    _disposed = true;
    super.dispose();
  }
}
