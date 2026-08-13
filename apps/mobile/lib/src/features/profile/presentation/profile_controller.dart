import 'package:flutter/foundation.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/profile/domain/account_profile.dart';
import 'package:avtoline_mobile/src/features/profile/domain/profile_repository.dart';

final class ProfileController extends ChangeNotifier {
  ProfileController(this._repository);

  final ProfileRepository _repository;
  AccountProfile? profile;
  AppFailure? failure;
  bool loading = false;
  bool saving = false;
  bool saved = false;
  bool sendingDeletionOtp = false;
  bool deleting = false;

  Future<void> load() async {
    if (loading) return;
    loading = true;
    failure = null;
    notifyListeners();
    final result = await _repository.getProfile();
    loading = false;
    switch (result) {
      case Success(value: final value):
        profile = value;
      case Failure(failure: final value):
        failure = value;
    }
    notifyListeners();
  }

  Future<bool> save(AccountProfileDraft draft) async {
    if (saving) return false;
    saving = true;
    saved = false;
    failure = null;
    notifyListeners();
    final result = await _repository.updateProfile(draft);
    saving = false;
    switch (result) {
      case Success(value: final value):
        profile = value;
        saved = true;
      case Failure(failure: final value):
        failure = value;
    }
    notifyListeners();
    return saved;
  }

  Future<bool> sendDeletionOtp() async {
    if (sendingDeletionOtp || deleting) return false;
    sendingDeletionOtp = true;
    failure = null;
    notifyListeners();
    final result = await _repository.sendDeletionOtp();
    sendingDeletionOtp = false;
    final success = result is Success<void>;
    if (result case Failure(failure: final value)) failure = value;
    notifyListeners();
    return success;
  }

  Future<bool> deleteAccount(String code) async {
    if (deleting || code.length != 6) return false;
    deleting = true;
    failure = null;
    notifyListeners();
    final result = await _repository.deleteAccount(code);
    deleting = false;
    final success = result is Success<void>;
    if (result case Failure(failure: final value)) failure = value;
    notifyListeners();
    return success;
  }
}
