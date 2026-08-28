import 'dart:io';

import 'package:flutter/foundation.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/business/domain/business_application.dart';
import 'package:avtoline_mobile/src/features/business/domain/business_application_repository.dart';

final class BusinessApplicationController extends ChangeNotifier {
  BusinessApplicationController(this._repository);

  final BusinessApplicationRepository _repository;

  bool loading = false;
  bool submitting = false;
  bool uploadingDocument = false;
  AppFailure? failure;
  BusinessApplication? application;

  // Form state — only meaningful while there's no existing application yet
  // (or the applicant is amending a rejected one).
  String firstName = '';
  String lastName = '';
  String email = '';
  String companyName = '';
  String taxId = '';
  String businessRegNo = '';
  String website = '';
  String notes = '';
  BusinessType businessType = BusinessType.showroom;
  bool officialRequested = false;
  List<String> makes = [];
  List<String> documents = [];

  BusinessApplicationDraft get draft => BusinessApplicationDraft(
    firstName: firstName,
    lastName: lastName,
    email: email,
    companyName: companyName,
    taxId: taxId,
    notes: notes,
    businessType: businessType,
    businessRegNo: businessRegNo.trim().isEmpty ? null : businessRegNo,
    website: website.trim().isEmpty ? null : website,
    makes: makes,
    officialRequested: officialRequested,
    documents: documents,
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

  void setBusinessType(BusinessType value) {
    businessType = value;
    if (value == BusinessType.showroom && !officialRequested) makes = [];
    notifyListeners();
  }

  void toggleMake(String make) {
    makes = makes.contains(make)
        ? makes.where((item) => item != make).toList()
        : [...makes, make];
    notifyListeners();
  }

  Future<void> addDocument(File file) async {
    uploadingDocument = true;
    failure = null;
    notifyListeners();
    final result = await _repository.uploadDocument(file);
    uploadingDocument = false;
    switch (result) {
      case Success(value: final url):
        documents = [...documents, url];
      case Failure(failure: final value):
        failure = value;
    }
    notifyListeners();
  }

  void removeDocument(String url) {
    documents = documents.where((item) => item != url).toList();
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
