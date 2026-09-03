import 'package:flutter/foundation.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/business/domain/business_application.dart';
import 'package:avtoline_mobile/src/features/business/domain/business_application_repository.dart';

final class BusinessApplicationController extends ChangeNotifier {
  BusinessApplicationController(this._repository, {String? accountName})
    : _applicantName = accountName?.trim() ?? '';

  final BusinessApplicationRepository _repository;

  bool loading = false;
  bool submitting = false;
  AppFailure? failure;
  BusinessApplication? application;

  // Form state — only meaningful while there's no existing application yet
  // (or the applicant is amending a rejected one). Each text field notifies so
  // the submit button's enabled state tracks what's been typed, live.
  String _applicantName;
  String _companyName = '';
  String _tagline = '';
  String _taxId = '';
  String _address = '';
  String _whatsapp = '';
  bool officialRequested = false;
  List<String> makes = [];

  String get applicantName => _applicantName;
  set applicantName(String value) => _setField(() => _applicantName = value);

  String get companyName => _companyName;
  set companyName(String value) => _setField(() => _companyName = value);

  String get tagline => _tagline;
  set tagline(String value) => _setField(() => _tagline = value);

  String get taxId => _taxId;
  set taxId(String value) => _setField(() => _taxId = value);

  String get address => _address;
  set address(String value) => _setField(() => _address = value);

  String get whatsapp => _whatsapp;
  set whatsapp(String value) => _setField(() => _whatsapp = value);

  void _setField(VoidCallback apply) {
    apply();
    notifyListeners();
  }

  BusinessApplicationDraft get draft => BusinessApplicationDraft(
    applicantName: applicantName,
    companyName: companyName,
    tagline: tagline,
    taxId: taxId,
    address: address,
    makes: makes,
    officialRequested: officialRequested,
    whatsapp: whatsapp,
  );

  bool get canSubmit => !submitting && draft.isValid;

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
          address = value.address ?? '';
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
