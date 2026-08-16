import 'dart:async';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/business/domain/business_application.dart';
import 'package:avtoline_mobile/src/features/business/domain/business_application_repository.dart';
import 'package:avtoline_mobile/src/features/business/presentation/business_application_controller.dart';

void main() {
  test('load populates the existing application from the repository', () async {
    const application = BusinessApplication(
      companyName: 'Avtoline Motors',
      businessType: BusinessType.showroom,
      status: BusinessApplicationStatus.pending,
    );
    final controller = BusinessApplicationController(
      _FakeRepository(application: application),
    );

    await controller.load();

    expect(controller.loading, isFalse);
    expect(controller.application, application);
    expect(controller.failure, isNull);
  });

  test('load surfaces a repository failure without throwing', () async {
    final controller = BusinessApplicationController(
      _FakeRepository(getFailure: const NetworkFailure()),
    );

    await controller.load();

    expect(controller.failure, isA<NetworkFailure>());
    expect(controller.application, isNull);
  });

  test(
    'switching to Showroom clears any already-picked import makes — they '
    'only apply to the Importer type',
    () async {
      final controller = BusinessApplicationController(_FakeRepository());
      controller.setBusinessType(BusinessType.importer);
      controller.toggleMake('BMW');
      expect(controller.makes, ['BMW']);

      controller.setBusinessType(BusinessType.showroom);

      expect(controller.makes, isEmpty);
    },
  );

  test('toggleMake adds and removes a make from the selection', () {
    final controller = BusinessApplicationController(_FakeRepository())
      ..setBusinessType(BusinessType.importer);

    controller.toggleMake('BMW');
    controller.toggleMake('Audi');
    expect(controller.makes, ['BMW', 'Audi']);

    controller.toggleMake('BMW');
    expect(controller.makes, ['Audi']);
  });

  group('canSubmit', () {
    BusinessApplicationController validShowroomController() =>
        BusinessApplicationController(_FakeRepository())
          ..firstName = 'Rahib'
          ..lastName = 'Rustemzade'
          ..email = 'rahib@example.com'
          ..companyName = 'Avtoline Motors'
          ..taxId = '1234567890'
          ..notes = 'Salon proqramına qoşulmaq istəyirik.'
          ..documents = ['https://cdn/doc1.pdf'];

    test('true once every required field and a document are present', () {
      expect(validShowroomController().canSubmit, isTrue);
    });

    test('false without a document, even with every other field filled', () {
      final controller = validShowroomController()..documents = [];
      expect(controller.canSubmit, isFalse);
    });

    test(
      'false for an Importer application with no make picked, even though '
      'Showroom would be valid with the same fields',
      () {
        final controller = validShowroomController()
          ..setBusinessType(BusinessType.importer);
        expect(controller.canSubmit, isFalse);

        controller.toggleMake('BMW');
        expect(controller.canSubmit, isTrue);
      },
    );

    test('false while a submission is already in flight', () async {
      final repository = _FakeRepository(submitDelay: true);
      final controller = BusinessApplicationController(repository)
        ..firstName = 'Rahib'
        ..lastName = 'Rustemzade'
        ..email = 'rahib@example.com'
        ..companyName = 'Avtoline Motors'
        ..taxId = '1234567890'
        ..notes = 'Salon proqramına qoşulmaq istəyirik.'
        ..documents = ['https://cdn/doc1.pdf'];

      final submission = controller.submit();
      expect(controller.canSubmit, isFalse);
      repository.completeSubmit();
      await submission;
    });
  });

  test('addDocument appends the uploaded URL and tracks upload state', () async {
    final repository = _FakeRepository(uploadUrl: 'https://cdn/doc1.pdf');
    final controller = BusinessApplicationController(repository);

    final upload = controller.addDocument(File('irrelevant.jpg'));
    expect(controller.uploadingDocument, isTrue);
    await upload;

    expect(controller.uploadingDocument, isFalse);
    expect(controller.documents, ['https://cdn/doc1.pdf']);
  });

  test('addDocument surfaces an upload failure without adding a document', () async {
    final controller = BusinessApplicationController(
      _FakeRepository(uploadFailure: const NetworkFailure()),
    );

    await controller.addDocument(File('irrelevant.jpg'));

    expect(controller.documents, isEmpty);
    expect(controller.failure, isA<NetworkFailure>());
  });

  test('removeDocument removes exactly the given URL', () {
    final controller = BusinessApplicationController(_FakeRepository())
      ..documents = ['https://cdn/a.pdf', 'https://cdn/b.pdf'];

    controller.removeDocument('https://cdn/a.pdf');

    expect(controller.documents, ['https://cdn/b.pdf']);
  });

  test('submit returns true and stores the created application on success', () async {
    const created = BusinessApplication(
      companyName: 'Avtoline Motors',
      businessType: BusinessType.showroom,
      status: BusinessApplicationStatus.pending,
    );
    final controller = BusinessApplicationController(
      _FakeRepository(submitResult: created),
    )
      ..firstName = 'Rahib'
      ..lastName = 'Rustemzade'
      ..email = 'rahib@example.com'
      ..companyName = 'Avtoline Motors'
      ..taxId = '1234567890'
      ..notes = 'Salon proqramına qoşulmaq istəyirik.'
      ..documents = ['https://cdn/doc1.pdf'];

    final submitted = await controller.submit();

    expect(submitted, isTrue);
    expect(controller.application, created);
    expect(controller.submitting, isFalse);
  });

  test('submit returns false and keeps the failure when the draft is invalid', () async {
    final controller = BusinessApplicationController(_FakeRepository());

    final submitted = await controller.submit();

    expect(submitted, isFalse);
    expect(controller.application, isNull);
  });

  test('submit returns false and surfaces the failure on a remote error', () async {
    final controller = BusinessApplicationController(
      _FakeRepository(submitFailure: const NetworkFailure()),
    )
      ..firstName = 'Rahib'
      ..lastName = 'Rustemzade'
      ..email = 'rahib@example.com'
      ..companyName = 'Avtoline Motors'
      ..taxId = '1234567890'
      ..notes = 'Salon proqramına qoşulmaq istəyirik.'
      ..documents = ['https://cdn/doc1.pdf'];

    final submitted = await controller.submit();

    expect(submitted, isFalse);
    expect(controller.failure, isA<NetworkFailure>());
    expect(controller.application, isNull);
    expect(
      controller.submitting,
      isFalse,
      reason: 'the loading flag must clear even on failure',
    );
  });
}

final class _FakeRepository implements BusinessApplicationRepository {
  _FakeRepository({
    this.application,
    this.getFailure,
    this.submitResult,
    this.submitFailure,
    this.uploadUrl,
    this.uploadFailure,
    this.submitDelay = false,
  });

  final BusinessApplication? application;
  final AppFailure? getFailure;
  final BusinessApplication? submitResult;
  final AppFailure? submitFailure;
  final String? uploadUrl;
  final AppFailure? uploadFailure;
  final bool submitDelay;

  final _submitGate = <void Function()>[];

  void completeSubmit() {
    for (final resume in _submitGate) {
      resume();
    }
    _submitGate.clear();
  }

  @override
  Future<Result<BusinessApplication?>> getApplication() async =>
      getFailure != null ? Failure(getFailure!) : Success(application);

  @override
  Future<Result<BusinessApplication>> submit(
    BusinessApplicationDraft draft,
  ) async {
    if (submitDelay) {
      final completer = Completer<void>();
      _submitGate.add(completer.complete);
      await completer.future;
    }
    if (submitFailure != null) return Failure(submitFailure!);
    return Success(
      submitResult ??
          BusinessApplication(
            companyName: draft.companyName,
            businessType: draft.businessType,
            status: BusinessApplicationStatus.pending,
          ),
    );
  }

  @override
  Future<Result<String>> uploadDocument(File file) async =>
      uploadFailure != null ? Failure(uploadFailure!) : Success(uploadUrl!);
}
