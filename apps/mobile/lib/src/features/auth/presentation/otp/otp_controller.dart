import 'package:flutter/foundation.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/phone/az_phone.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_repository.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';

enum OtpStep { phone, code, authenticated }

final class OtpController extends ChangeNotifier {
  OtpController(this._repository, {this.showDevCode = false});

  final AuthRepository _repository;

  /// Whether to surface the backend's dev-only exposed OTP code (see
  /// [AuthRepository.sendOtp]) — the caller gates this to the development
  /// flavor; staging/production never receive a code to show regardless.
  final bool showDevCode;

  OtpStep step = OtpStep.phone;
  String phone = '';
  AppFailure? failure;
  AuthUser? user;
  bool loading = false;
  String? devCode;
  bool _disposed = false;

  Future<void> send(String value) async {
    if (loading) return;
    final normalized = normalizeAzPhone(value);
    if (normalized.isEmpty) {
      failure = const ValidationFailure(code: 'validation.phone');
      _notify();
      return;
    }
    loading = true;
    failure = null;
    _notify();
    final result = await _repository.sendOtp(normalized);
    if (_disposed) return;
    loading = false;
    switch (result) {
      case Success(value: final code):
        phone = normalized;
        step = OtpStep.code;
        devCode = showDevCode ? code : null;
      case Failure(failure: final nextFailure):
        failure = nextFailure;
    }
    _notify();
  }

  Future<void> verify(String code) async {
    if (loading || step != OtpStep.code) return;
    loading = true;
    failure = null;
    _notify();
    final result = await _repository.verifyOtp(phone: phone, code: code.trim());
    if (_disposed) return;
    loading = false;
    switch (result) {
      case Success(value: final authenticatedUser):
        user = authenticatedUser;
        step = OtpStep.authenticated;
      case Failure(failure: final nextFailure):
        failure = nextFailure;
    }
    _notify();
  }

  Future<void> resend() => send(phone);

  void clearFailure() {
    failure = null;
    _notify();
  }

  void editPhone() {
    if (loading) return;
    failure = null;
    step = OtpStep.phone;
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
