import 'dart:async';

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
      status: BusinessApplicationStatus.pending,
    );
    final controller = BusinessApplicationController(
      _FakeRepository(application: application),
    );

    await controller.load();

    expect(controller.loading, isFalse);
    expect(controller.application, application);
    expect(controller.companyName, 'Avtoline Motors');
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

  test('the applicant name is seeded from the account', () {
    final controller = BusinessApplicationController(
      _FakeRepository(),
      accountName: 'Rəşad Məmmədov',
    );
    expect(controller.applicantName, 'Rəşad Məmmədov');
  });

  test('turning off official requested clears already-picked makes', () {
    final controller = BusinessApplicationController(_FakeRepository());
    controller.setOfficialRequested(true);
    controller.toggleMake('BMW');
    expect(controller.makes, ['BMW']);

    controller.setOfficialRequested(false);

    expect(controller.makes, isEmpty);
    expect(controller.officialRequested, isFalse);
  });

  test('toggleMake adds and removes a make from the selection', () {
    final controller = BusinessApplicationController(_FakeRepository());

    controller.toggleMake('BMW');
    controller.toggleMake('Audi');
    expect(controller.makes, ['BMW', 'Audi']);

    controller.toggleMake('BMW');
    expect(controller.makes, ['Audi']);
  });

  group('canSubmit', () {
    BusinessApplicationController validController() =>
        BusinessApplicationController(_FakeRepository())
          ..applicantName = 'Rəşad Məmmədov'
          ..companyName = 'Avtoline Motors';

    test('true with just the applicant name and company name', () {
      expect(validController().canSubmit, isTrue);
    });

    test('false without a company name', () {
      expect((validController()..companyName = '').canSubmit, isFalse);
    });

    test('true when the WhatsApp field is left blank (it is optional)', () {
      expect((validController()..whatsapp = '').canSubmit, isTrue);
    });

    test('false when a filled WhatsApp number is not a valid mobile', () {
      expect((validController()..whatsapp = '123').canSubmit, isFalse);
    });

    test('false for a Distributor with no make picked', () {
      final controller = validController()..setOfficialRequested(true);
      expect(controller.canSubmit, isFalse);
      controller.toggleMake('BMW');
      expect(controller.canSubmit, isTrue);
    });

    test('false while a submission is already in flight', () async {
      final repository = _FakeRepository(submitDelay: true);
      final controller = BusinessApplicationController(repository)
        ..applicantName = 'Rəşad'
        ..companyName = 'Avtoline Motors';

      final submission = controller.submit();
      expect(controller.canSubmit, isFalse);
      repository.completeSubmit();
      await submission;
    });
  });

  test('submit returns true and stores the created application on success', () async {
    const created = BusinessApplication(
      companyName: 'Avtoline Motors',
      status: BusinessApplicationStatus.pending,
    );
    final controller = BusinessApplicationController(
      _FakeRepository(submitResult: created),
    )
      ..applicantName = 'Rəşad'
      ..companyName = 'Avtoline Motors';

    final submitted = await controller.submit();

    expect(submitted, isTrue);
    expect(controller.application, created);
    expect(controller.submitting, isFalse);
  });

  test('submit returns false when the draft is invalid', () async {
    final submitted = await BusinessApplicationController(_FakeRepository()).submit();
    expect(submitted, isFalse);
  });

  test('submit returns false and surfaces the failure on a remote error', () async {
    final controller = BusinessApplicationController(
      _FakeRepository(submitFailure: const NetworkFailure()),
    )
      ..applicantName = 'Rəşad'
      ..companyName = 'Avtoline Motors';

    final submitted = await controller.submit();

    expect(submitted, isFalse);
    expect(controller.failure, isA<NetworkFailure>());
    expect(controller.submitting, isFalse);
  });
}

final class _FakeRepository implements BusinessApplicationRepository {
  _FakeRepository({
    this.application,
    this.getFailure,
    this.submitResult,
    this.submitFailure,
    this.submitDelay = false,
  });

  final BusinessApplication? application;
  final AppFailure? getFailure;
  final BusinessApplication? submitResult;
  final AppFailure? submitFailure;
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
            status: BusinessApplicationStatus.pending,
          ),
    );
  }
}
