import 'dart:io';

import 'package:flutter/foundation.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/media/image_hash.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/business/domain/business_application.dart';
import 'package:avtoline_mobile/src/features/business/domain/business_application_repository.dart';

final class BusinessApplicationController extends ChangeNotifier {
  BusinessApplicationController(this._repository, {String? accountName})
    : _applicantName = accountName?.trim() ?? '';

  final BusinessApplicationRepository _repository;

  /// Same UX guard as the salon profile's own limit — the backend itself
  /// doesn't cap the list.
  static const maxCovers = 5;

  bool loading = false;
  bool submitting = false;
  bool uploadingLogo = false;
  bool uploadingCover = false;
  AppFailure? failure;
  BusinessApplication? application;

  // Form state — only meaningful while there's no existing application yet
  // (or the applicant is amending a rejected one). Each text field notifies so
  // the submit button's enabled state tracks what's been typed, live.
  String _applicantName;
  String _companyName = '';
  String _tagline = '';
  String _taxId = '';
  String _phone = '';
  String _address = '';
  List<String> _addresses = [];
  String _city = '';
  String _website = '';
  String _contactEmail = '';
  String _workingHours = '';
  String _about = '';
  String _whatsapp = '';
  String? _logoUrl;
  List<String> _coverPhotoUrls = [];

  // Content hashes of whatever's been picked *this session* — remote URLs
  // are meaningless for spotting a duplicate (each upload gets its own
  // filename even for identical bytes), so the check runs on the local
  // file before it's ever sent (2026-09-05, istifadəçi: "eyni şəkili
  // duplicate örtük şəkili kimi upload etməyə icazə vermə"). Pre-existing
  // remote images from a loaded application aren't hashed retroactively.
  String? _logoHash;
  final Map<String, String> _coverHashesByUrl = {};
  bool officialRequested = false;
  bool offersFinancing = false;
  bool offersTradeIn = false;
  bool offersWarranty = false;
  bool offersTestDrive = false;
  List<String> makes = [];

  String get applicantName => _applicantName;
  set applicantName(String value) => _setField(() => _applicantName = value);

  String get companyName => _companyName;
  set companyName(String value) => _setField(() => _companyName = value);

  String get tagline => _tagline;
  set tagline(String value) => _setField(() => _tagline = value);

  String get taxId => _taxId;
  set taxId(String value) => _setField(() => _taxId = value);

  String get phone => _phone;
  set phone(String value) => _setField(() => _phone = value);

  String get address => _address;
  set address(String value) => _setField(() => _address = value);

  List<String> get addresses => _addresses;

  String get city => _city;
  set city(String value) => _setField(() => _city = value);

  String get website => _website;
  set website(String value) => _setField(() => _website = value);

  String get contactEmail => _contactEmail;
  set contactEmail(String value) => _setField(() => _contactEmail = value);

  String get workingHours => _workingHours;
  set workingHours(String value) => _setField(() => _workingHours = value);

  String get about => _about;
  set about(String value) => _setField(() => _about = value);

  String get whatsapp => _whatsapp;
  set whatsapp(String value) => _setField(() => _whatsapp = value);

  String? get logoUrl => _logoUrl;

  List<String> get coverPhotoUrls => _coverPhotoUrls;

  bool get hasValidEmail => draft.hasValidEmail;

  void _setField(VoidCallback apply) {
    apply();
    notifyListeners();
  }

  void setOffersFinancing(bool value) =>
      _setField(() => offersFinancing = value);
  void setOffersTradeIn(bool value) => _setField(() => offersTradeIn = value);
  void setOffersWarranty(bool value) => _setField(() => offersWarranty = value);
  void setOffersTestDrive(bool value) =>
      _setField(() => offersTestDrive = value);

  void addAddress(String value) {
    final trimmed = value.trim();
    if (trimmed.isEmpty || _addresses.contains(trimmed)) return;
    _setField(() => _addresses = [..._addresses, trimmed]);
  }

  void removeAddress(String value) {
    _setField(() => _addresses = _addresses.where((a) => a != value).toList());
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
        _logoUrl = url;
        _logoHash = hash;
      case Failure(failure: final value):
        failure = value;
    }
    notifyListeners();
  }

  void removeLogo() {
    _logoUrl = null;
    _logoHash = null;
    notifyListeners();
  }

  Future<void> addCoverPhoto(File file) async {
    if (_coverPhotoUrls.length >= maxCovers) return;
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
        _coverPhotoUrls = [..._coverPhotoUrls, url];
        _coverHashesByUrl[url] = hash;
      case Failure(failure: final value):
        failure = value;
    }
    notifyListeners();
  }

  void removeCoverPhoto(String url) {
    _coverHashesByUrl.remove(url);
    _setField(
      () => _coverPhotoUrls = _coverPhotoUrls.where((u) => u != url).toList(),
    );
  }

  BusinessApplicationDraft get draft => BusinessApplicationDraft(
    applicantName: applicantName,
    companyName: companyName,
    tagline: tagline,
    taxId: taxId,
    phone: phone,
    // Mirrors web's toPayload(): the first chip is the legacy singular
    // address, for readers that haven't moved to the list yet.
    address: addresses.isNotEmpty ? addresses.first : address,
    addresses: addresses,
    city: city,
    website: website,
    contactEmail: contactEmail,
    workingHours: workingHours,
    about: about,
    logoUrl: logoUrl,
    coverPhotoUrls: coverPhotoUrls,
    offersFinancing: offersFinancing,
    offersTradeIn: offersTradeIn,
    offersWarranty: offersWarranty,
    offersTestDrive: offersTestDrive,
    makes: makes,
    officialRequested: officialRequested,
    whatsapp: whatsapp,
  );

  bool get canSubmit => !submitting && draft.isValid && hasValidEmail;

  Future<void> load() async {
    loading = true;
    failure = null;
    notifyListeners();
    final result = await _repository.getApplication();
    loading = false;
    switch (result) {
      case Success(value: final value):
        application = value;
        if (value != null) {
          companyName = value.companyName;
          tagline = value.tagline ?? '';
          taxId = value.taxId ?? '';
          phone = value.phone ?? '';
          address = value.address ?? '';
          _addresses = value.addresses?.toList() ?? const [];
          city = value.city ?? '';
          website = value.website ?? '';
          contactEmail = value.contactEmail ?? '';
          workingHours = value.workingHours ?? '';
          about = value.notes ?? '';
          _logoUrl = value.logoUrl;
          _coverPhotoUrls = value.coverPhotoUrls?.toList() ?? const [];
          offersFinancing = value.offersFinancing;
          offersTradeIn = value.offersTradeIn;
          offersWarranty = value.offersWarranty;
          offersTestDrive = value.offersTestDrive;
          officialRequested = value.officialRequested;
          makes = value.makes.toList();
          if (value.whatsapp != null && value.whatsapp!.isNotEmpty) {
            whatsapp = value.whatsapp!;
          }
        }
      case Failure(failure: final value):
        failure = value;
    }
    notifyListeners();
  }

  void setOfficialRequested(bool value) {
    officialRequested = value;
    if (!value) makes = [];
    notifyListeners();
  }

  void toggleMake(String make) {
    makes = makes.contains(make)
        ? makes.where((item) => item != make).toList()
        : [...makes, make];
    notifyListeners();
  }

  /// Replaces the whole selection at once — the multi-select dropdown
  /// sheet only reports its final result on confirm, unlike a chip grid's
  /// per-tap [toggleMake].
  void setMakes(List<String> value) {
    makes = value;
    notifyListeners();
  }

  Future<bool> submit() async {
    if (!canSubmit) return false;
    submitting = true;
    failure = null;
    notifyListeners();
    final result = await _repository.submit(draft);
    submitting = false;
    switch (result) {
      case Success(value: final value):
        application = value;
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
