import 'dart:io';

import 'package:flutter/foundation.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/media/image_hash.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/salon/domain/salon_profile.dart';
import 'package:avtoline_mobile/src/features/salon/domain/salon_repository.dart';

/// Drives the salon profile form — mirrors `SalonVerificationView`'s field
/// state on web, minus the deferred-upload flush dance (mobile has a native
/// picker, so images upload immediately on pick, same as the business
/// application's document upload).
final class SalonController extends ChangeNotifier {
  SalonController(this._repository);

  final SalonRepository _repository;

  bool loading = false;
  bool saving = false;
  bool submitting = false;
  bool activating = false;
  bool deactivating = false;
  bool uploadingLogo = false;
  bool uploadingCover = false;
  AppFailure? failure;
  DealerSalon? salon;

  // Editable form fields — seeded from `salon.editable` on load.
  String companyName = '';
  String description = '';
  String tagline = '';
  String? logoUrl;
  List<String> coverPhotoUrls = [];

  // See BusinessApplicationController's identical fields for why this has
  // to be a local-file content hash, not a URL comparison (2026-09-05,
  // istifadəçi: "eyni şəkili duplicate örtük şəkili kimi upload etməyə
  // icazə vermə").
  String? _logoHash;
  final Map<String, String> _coverHashesByUrl = {};
  String website = '';
  List<String> addresses = [];
  String? city;
  String phone = '';
  String email = '';
  String whatsapp = '';
  String workingHours = '';
  String taxId = '';
  bool offersFinancing = false;
  bool offersTradeIn = false;
  bool offersWarranty = false;
  bool offersTestDrive = false;

  SalonProfile get draft => SalonProfile(
    companyName: companyName.trim(),
    description: description.trim(),
    tagline: tagline.trim(),
    logoUrl: logoUrl,
    coverPhotoUrls: coverPhotoUrls,
    website: website.trim().isEmpty ? null : website.trim(),
    addresses: addresses,
    city: city,
    phone: phone.trim().isEmpty ? null : phone.trim(),
    email: email.trim().isEmpty ? null : email.trim(),
    whatsapp: whatsapp.trim().isEmpty ? null : whatsapp.trim(),
    workingHours: workingHours.trim().isEmpty ? null : workingHours.trim(),
    taxId: taxId.trim().isEmpty ? null : taxId.trim(),
    offersFinancing: offersFinancing,
    offersTradeIn: offersTradeIn,
    offersWarranty: offersWarranty,
    offersTestDrive: offersTestDrive,
  );

  bool get isPublishable => draft.isPublishable;

  bool get hasValidEmail => draft.hasValidEmail;

  bool get canEditForm => salon?.canEdit ?? true;

  bool get canSubmitForm => salon?.canSubmit ?? true;

  Future<void> load() async {
    loading = true;
    failure = null;
    notifyListeners();
    final result = await _repository.getSalon();
    loading = false;
    switch (result) {
      case Success(value: final value):
        salon = value;
        _seedFrom(value.editable);
      case Failure(failure: final value):
        failure = value;
    }
    notifyListeners();
  }

  void _seedFrom(SalonProfile profile) {
    companyName = profile.companyName ?? '';
    description = profile.description ?? '';
    tagline = profile.tagline ?? '';
    logoUrl = profile.logoUrl;
    coverPhotoUrls = List.of(profile.coverPhotoUrls);
    website = profile.website ?? '';
    addresses = List.of(profile.addresses);
    city = profile.city;
    phone = profile.phone ?? '';
    email = profile.email ?? '';
    whatsapp = profile.whatsapp ?? '';
    workingHours = profile.workingHours ?? '';
    taxId = profile.taxId ?? '';
    offersFinancing = profile.offersFinancing;
    offersTradeIn = profile.offersTradeIn;
    offersWarranty = profile.offersWarranty;
    offersTestDrive = profile.offersTestDrive;
  }

  void setCity(String? value) {
    city = value;
    notifyListeners();
  }

  void addAddress(String value) {
    final trimmed = value.trim();
    if (trimmed.isEmpty || addresses.contains(trimmed)) return;
    addresses = [...addresses, trimmed];
    notifyListeners();
  }

  void removeAddress(String value) {
    addresses = addresses.where((item) => item != value).toList();
    notifyListeners();
  }

  void toggleFinancing(bool value) {
    offersFinancing = value;
    notifyListeners();
  }

  void toggleTradeIn(bool value) {
    offersTradeIn = value;
    notifyListeners();
  }

  void toggleWarranty(bool value) {
    offersWarranty = value;
    notifyListeners();
  }

  void toggleTestDrive(bool value) {
    offersTestDrive = value;
    notifyListeners();
  }

  Future<void> setLogo(File file) async {
    final hash = await imageContentHash(file);
    if (_coverHashesByUrl.containsValue(hash)) {
      failure = const ValidationFailure(code: 'media.duplicate_image');
      notifyListeners();
      return;
    }
    uploadingLogo = true;
    failure = null;
    notifyListeners();
    final result = await _repository.uploadImage(file, isLogo: true);
    uploadingLogo = false;
    switch (result) {
      case Success(value: final url):
        logoUrl = url;
        _logoHash = hash;
      case Failure(failure: final value):
        failure = value;
    }
    notifyListeners();
  }

  void removeLogo() {
    logoUrl = null;
    _logoHash = null;
    notifyListeners();
  }

  /// Up to `maxCovers` — same limit as web's `MAX_COVERS`; the backend
  /// itself doesn't cap the list, this is purely a UX guard.
  static const maxCovers = 5;

  Future<void> addCoverPhoto(File file) async {
    if (coverPhotoUrls.length >= maxCovers) return;
    final hash = await imageContentHash(file);
    if (hash == _logoHash || _coverHashesByUrl.containsValue(hash)) {
      failure = const ValidationFailure(code: 'media.duplicate_image');
      notifyListeners();
      return;
    }
    uploadingCover = true;
    failure = null;
    notifyListeners();
    final result = await _repository.uploadImage(file, isLogo: false);
    uploadingCover = false;
    switch (result) {
      case Success(value: final url):
        coverPhotoUrls = [...coverPhotoUrls, url];
        _coverHashesByUrl[url] = hash;
      case Failure(failure: final value):
        failure = value;
    }
    notifyListeners();
  }

  void removeCoverPhoto(String url) {
    _coverHashesByUrl.remove(url);
    coverPhotoUrls = coverPhotoUrls.where((item) => item != url).toList();
    notifyListeners();
  }

  Future<bool> saveDraft() async {
    saving = true;
    failure = null;
    notifyListeners();
    final result = await _repository.saveDraft(draft);
    saving = false;
    return _applyResult(result);
  }

  Future<bool> submit() async {
    if (!isPublishable || !hasValidEmail) return false;
    submitting = true;
    failure = null;
    notifyListeners();
    final result = await _repository.submit(draft);
    submitting = false;
    return _applyResult(result);
  }

  Future<bool> activate() async {
    activating = true;
    failure = null;
    notifyListeners();
    final result = await _repository.activate();
    activating = false;
    return _applyResult(result);
  }

  Future<bool> deactivate() async {
    deactivating = true;
    failure = null;
    notifyListeners();
    final result = await _repository.deactivate();
    deactivating = false;
    return _applyResult(result);
  }

  bool _applyResult(Result<DealerSalon> result) {
    switch (result) {
      case Success(value: final value):
        salon = value;
        _seedFrom(value.editable);
        notifyListeners();
        return true;
      case Failure(failure: final value):
        failure = value;
        notifyListeners();
        return false;
    }
  }

  void clearFailure() {
    failure = null;
    notifyListeners();
  }
}
