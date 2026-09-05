import 'dart:async';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/business/domain/business_application.dart';
import 'package:avtoline_mobile/src/features/business/domain/business_application_repository.dart';
import 'package:avtoline_mobile/src/features/business/presentation/business_application_controller.dart';

/// A real file with distinct byte content per `label` — `setLogo`/
/// `addCoverPhoto` hash the file's actual bytes to catch duplicates, so a
/// bare fake path (the old fixture style) throws instead of exercising
/// that logic; two calls with the same label return files with identical
/// content, on purpose, for the duplicate-rejection tests.
File _tempImage(String label) {
  final file = File(
    '${Directory.systemTemp.path}/business_app_test_$label.jpg',
  );
  file.writeAsStringSync('content-$label');
  return file;
}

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

  test('setMakes replaces the whole selection at once', () {
    final controller = BusinessApplicationController(_FakeRepository())
      ..toggleMake('BMW');

    controller.setMakes(['Audi', 'Toyota']);

    expect(controller.makes, ['Audi', 'Toyota']);
  });

  test('addAddress ignores blanks and duplicates', () {
    final controller = BusinessApplicationController(_FakeRepository());

    controller.addAddress('Nizami küç. 10');
    controller.addAddress('Nizami küç. 10');
    controller.addAddress('   ');

    expect(controller.addresses, ['Nizami küç. 10']);
  });

  test('removeAddress removes only the matching entry', () {
    final controller = BusinessApplicationController(_FakeRepository());
    controller.addAddress('A');
    controller.addAddress('B');

    controller.removeAddress('A');

    expect(controller.addresses, ['B']);
  });

  test(
    'addCoverPhoto stops at maxCovers and appends the uploaded URL otherwise',
    () async {
      final repository = _FakeRepository(
        stubUploadImage: (file, {required isLogo}) async =>
            Success('https://cdn/${file.path}'),
      );
      final controller = BusinessApplicationController(repository);

      for (var i = 0; i < BusinessApplicationController.maxCovers; i++) {
        await controller.addCoverPhoto(_tempImage('cover$i'));
      }
      expect(
        controller.coverPhotoUrls.length,
        BusinessApplicationController.maxCovers,
      );

      await controller.addCoverPhoto(_tempImage('overflow'));
      expect(
        controller.coverPhotoUrls.length,
        BusinessApplicationController.maxCovers,
      );
    },
  );

  test('setLogo surfaces an upload failure instead of throwing', () async {
    final controller = BusinessApplicationController(
      _FakeRepository(
        stubUploadImage: (file, {required isLogo}) async =>
            const Failure(UnexpectedFailure()),
      ),
    );

    await controller.setLogo(_tempImage('logo'));

    expect(controller.logoUrl, isNull);
    expect(controller.failure, isA<UnexpectedFailure>());
  });

  test('removeLogo clears the currently-set logo', () async {
    final controller = BusinessApplicationController(_FakeRepository());
    await controller.setLogo(_tempImage('logo'));
    expect(controller.logoUrl, isNotNull);

    controller.removeLogo();

    expect(controller.logoUrl, isNull);
  });

  group('duplicate image detection', () {
    test('rejects the same image being added as a cover twice', () async {
      final controller = BusinessApplicationController(_FakeRepository());
      await controller.addCoverPhoto(_tempImage('beach'));
      expect(controller.coverPhotoUrls.length, 1);

      await controller.addCoverPhoto(_tempImage('beach'));

      expect(controller.coverPhotoUrls.length, 1);
      expect(controller.failure, isA<ValidationFailure>());
      expect(
        (controller.failure as ValidationFailure).code,
        'media.duplicate_image',
      );
    });

    test('rejects a cover photo identical to the already-set logo', () async {
      final controller = BusinessApplicationController(_FakeRepository());
      await controller.setLogo(_tempImage('shared'));

      await controller.addCoverPhoto(_tempImage('shared'));

      expect(controller.coverPhotoUrls, isEmpty);
      expect(controller.failure, isA<ValidationFailure>());
    });

    test('rejects a logo identical to an already-added cover photo', () async {
      final controller = BusinessApplicationController(_FakeRepository());
      await controller.addCoverPhoto(_tempImage('shared'));

      await controller.setLogo(_tempImage('shared'));

      expect(controller.logoUrl, isNull);
      expect(controller.failure, isA<ValidationFailure>());
    });

    test(
      'removing a cover photo frees its hash up for reuse elsewhere',
      () async {
        final controller = BusinessApplicationController(_FakeRepository());
        await controller.addCoverPhoto(_tempImage('reusable'));
        final url = controller.coverPhotoUrls.single;

        controller.removeCoverPhoto(url);
        await controller.addCoverPhoto(_tempImage('reusable'));

        expect(controller.coverPhotoUrls.length, 1);
        expect(controller.failure, isNull);
      },
    );

    test('does not reject two different images', () async {
      final controller = BusinessApplicationController(_FakeRepository());

      await controller.setLogo(_tempImage('logo-only'));
      await controller.addCoverPhoto(_tempImage('cover-only'));

      expect(controller.logoUrl, isNotNull);
      expect(controller.coverPhotoUrls, hasLength(1));
      expect(controller.failure, isNull);
    });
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

    test('true when the contact email is left blank (it is optional)', () {
      expect((validController()..contactEmail = '').canSubmit, isTrue);
    });

    test('false when a filled contact email is malformed', () {
      expect(
        (validController()..contactEmail = 'not-an-email').canSubmit,
        isFalse,
      );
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

  test(
    'submit returns true and stores the created application on success',
    () async {
      const created = BusinessApplication(
        companyName: 'Avtoline Motors',
        status: BusinessApplicationStatus.pending,
      );
      final controller =
          BusinessApplicationController(_FakeRepository(submitResult: created))
            ..applicantName = 'Rəşad'
            ..companyName = 'Avtoline Motors';

      final submitted = await controller.submit();

      expect(submitted, isTrue);
      expect(controller.application, created);
      expect(controller.submitting, isFalse);
    },
  );

  test('submit returns false when the draft is invalid', () async {
    final submitted = await BusinessApplicationController(
      _FakeRepository(),
    ).submit();
    expect(submitted, isFalse);
  });

  test(
    'submit returns false and surfaces the failure on a remote error',
    () async {
      final controller =
          BusinessApplicationController(
              _FakeRepository(submitFailure: const NetworkFailure()),
            )
            ..applicantName = 'Rəşad'
            ..companyName = 'Avtoline Motors';

      final submitted = await controller.submit();

      expect(submitted, isFalse);
      expect(controller.failure, isA<NetworkFailure>());
      expect(controller.submitting, isFalse);
    },
  );
}

final class _FakeRepository implements BusinessApplicationRepository {
  _FakeRepository({
    this.application,
    this.getFailure,
    this.submitResult,
    this.submitFailure,
    this.submitDelay = false,
    this.stubUploadImage,
  });

  final BusinessApplication? application;
  final AppFailure? getFailure;
  final BusinessApplication? submitResult;
  final AppFailure? submitFailure;
  final bool submitDelay;
  final Future<Result<String>> Function(File file, {required bool isLogo})?
  stubUploadImage;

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

  @override
  Future<Result<String>> uploadImage(File file, {required bool isLogo}) =>
      stubUploadImage != null
      ? stubUploadImage!(file, isLogo: isLogo)
      : Future.value(Success('https://cdn/${file.path}'));
}
