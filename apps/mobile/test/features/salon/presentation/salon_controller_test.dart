import 'dart:io';

import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/salon/domain/salon_profile.dart';
import 'package:avtoline_mobile/src/features/salon/domain/salon_repository.dart';
import 'package:avtoline_mobile/src/features/salon/presentation/salon_controller.dart';

/// A real file with distinct byte content per `label` — `setLogo`/
/// `addCoverPhoto` hash the file's actual bytes to catch duplicates, so a
/// bare fake path (the old fixture style) throws instead of exercising
/// that logic; two calls with the same label return files with identical
/// content, on purpose, for the duplicate-rejection tests.
File _tempImage(String label) {
  final file = File('${Directory.systemTemp.path}/salon_test_$label.jpg');
  file.writeAsStringSync('content-$label');
  return file;
}

void main() {
  DealerSalon salon({
    SalonStatus status = SalonStatus.draft,
    SalonProfile published = const SalonProfile(),
    SalonProfile? pending,
    bool canActivate = false,
    bool canDeactivate = false,
    bool canEdit = true,
  }) => DealerSalon(
    dealerId: 169,
    status: status,
    profileChangeStatus: SalonProfileChangeStatus.none,
    verified: false,
    tier: SalonTier.tier1,
    published: published,
    pending: pending,
    canActivate: canActivate,
    canDeactivate: canDeactivate,
    canSubmit: true,
    canEdit: canEdit,
  );

  test(
    'load seeds the form from the published profile when there is no draft',
    () async {
      final controller = SalonController(
        _FakeRepository(
          salonResult: salon(
            published: const SalonProfile(
              companyName: 'Berlin Avto Test',
              city: 'Bakı',
              addresses: ['Bakı, Nərimanov'],
            ),
          ),
        ),
      );

      await controller.load();

      expect(controller.companyName, 'Berlin Avto Test');
      expect(controller.city, 'Bakı');
      expect(controller.addresses, ['Bakı, Nərimanov']);
    },
  );

  test(
    'load seeds from the pending draft when one exists, not the published profile',
    () async {
      final controller = SalonController(
        _FakeRepository(
          salonResult: salon(
            published: const SalonProfile(companyName: 'Published Name'),
            pending: const SalonProfile(companyName: 'Draft Name'),
          ),
        ),
      );

      await controller.load();

      expect(controller.companyName, 'Draft Name');
    },
  );

  test(
    'tagline is optional and is sent even when cleared so the published line can be wiped',
    () async {
      final controller = SalonController(_FakeRepository(salonResult: salon()));
      await controller.load();
      controller.companyName = 'Berlin Avto Test';
      controller.tagline = '  Lizing  ';

      expect(controller.isPublishable, isFalse);
      expect(controller.draft.tagline, 'Lizing');

      controller.phone = '+994501234567';
      expect(controller.isPublishable, isTrue);

      controller.tagline = '   ';
      expect(controller.draft.tagline, '');
      expect(controller.isPublishable, isTrue);
    },
  );

  test(
    'isPublishable mirrors the backend requirePublishable() gate exactly',
    () async {
      final controller = SalonController(_FakeRepository(salonResult: salon()));
      await controller.load();

      expect(controller.isPublishable, isFalse);

      controller.companyName = 'Berlin Avto Test';
      expect(controller.isPublishable, isFalse);

      controller.phone = '+994501234567';
      expect(controller.isPublishable, isTrue);
    },
  );

  test('addAddress ignores blanks and duplicates', () async {
    final controller = SalonController(_FakeRepository(salonResult: salon()));
    await controller.load();

    controller.addAddress('Bakı, Nərimanov');
    controller.addAddress('Bakı, Nərimanov');
    controller.addAddress('   ');

    expect(controller.addresses, ['Bakı, Nərimanov']);
  });

  test('removeAddress removes only the matching entry', () async {
    final controller = SalonController(_FakeRepository(salonResult: salon()));
    await controller.load();
    controller.addAddress('A');
    controller.addAddress('B');

    controller.removeAddress('A');

    expect(controller.addresses, ['B']);
  });

  test(
    'addCoverPhoto stops at maxCovers and appends the uploaded URL otherwise',
    () async {
      final repository = _FakeRepository(
        salonResult: salon(),
        stubUploadImage: (file, {required isLogo}) async =>
            Success('https://cdn/${file.path}'),
      );
      final controller = SalonController(repository);
      await controller.load();

      for (var i = 0; i < SalonController.maxCovers; i++) {
        await controller.addCoverPhoto(_tempImage('cover$i'));
      }
      expect(controller.coverPhotoUrls.length, SalonController.maxCovers);

      await controller.addCoverPhoto(_tempImage('overflow'));
      expect(controller.coverPhotoUrls.length, SalonController.maxCovers);
    },
  );

  test('setLogo surfaces an upload failure instead of throwing', () async {
    final controller = SalonController(
      _FakeRepository(
        salonResult: salon(),
        stubUploadImage: (file, {required isLogo}) async =>
            const Failure(UnexpectedFailure()),
      ),
    );
    await controller.load();

    await controller.setLogo(_tempImage('logo'));

    expect(controller.logoUrl, isNull);
    expect(controller.failure, isA<UnexpectedFailure>());
  });

  group('duplicate image detection', () {
    test('rejects the same image being added as a cover twice', () async {
      final controller = SalonController(_FakeRepository(salonResult: salon()));
      await controller.load();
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
      final controller = SalonController(_FakeRepository(salonResult: salon()));
      await controller.load();
      await controller.setLogo(_tempImage('shared'));

      await controller.addCoverPhoto(_tempImage('shared'));

      expect(controller.coverPhotoUrls, isEmpty);
      expect(controller.failure, isA<ValidationFailure>());
    });

    test('rejects a logo identical to an already-added cover photo', () async {
      final controller = SalonController(_FakeRepository(salonResult: salon()));
      await controller.load();
      await controller.addCoverPhoto(_tempImage('shared'));

      await controller.setLogo(_tempImage('shared'));

      expect(controller.logoUrl, isNull);
      expect(controller.failure, isA<ValidationFailure>());
    });
  });

  test('removeLogo clears the currently-set logo', () async {
    final controller = SalonController(
      _FakeRepository(
        salonResult: salon(
          published: const SalonProfile(logoUrl: 'https://cdn/logo.png'),
        ),
      ),
    );
    await controller.load();
    expect(controller.logoUrl, 'https://cdn/logo.png');

    controller.removeLogo();

    expect(controller.logoUrl, isNull);
  });

  test(
    'taxId round-trips through load and draft without affecting completeness',
    () async {
      final controller = SalonController(
        _FakeRepository(
          salonResult: salon(
            published: const SalonProfile(taxId: '1234567890'),
          ),
        ),
      );

      await controller.load();

      expect(controller.taxId, '1234567890');
      expect(controller.draft.taxId, '1234567890');
    },
  );

  test(
    'submit is a no-op when the email is malformed, even if otherwise complete',
    () async {
      final repository = _FakeRepository(salonResult: salon());
      final controller = SalonController(repository);
      await controller.load();
      controller.companyName = 'Berlin Avto Test';
      controller.description = 'Etibarlı avtosalon';
      controller.phone = '+994501234567';
      controller.addAddress('Bakı, Nərimanov');
      controller.setCity('Bakı');
      controller.workingHours = '09:00 - 18:00';
      controller.email = 'not-an-email';

      expect(controller.isPublishable, isTrue);
      expect(controller.hasValidEmail, isFalse);
      final submitted = await controller.submit();

      expect(submitted, isFalse);
      expect(repository.submitCallCount, 0);
    },
  );

  test('submit is a no-op when the profile is incomplete', () async {
    final repository = _FakeRepository(salonResult: salon());
    final controller = SalonController(repository);
    await controller.load();

    final submitted = await controller.submit();

    expect(submitted, isFalse);
    expect(repository.submitCallCount, 0);
  });

  test(
    'submit sends the completed draft and applies the returned salon',
    () async {
      final repository = _FakeRepository(
        salonResult: salon(),
        submitResult: salon(status: SalonStatus.pendingReview),
      );
      final controller = SalonController(repository);
      await controller.load();
      controller.companyName = 'Berlin Avto Test';
      controller.description = 'Etibarlı avtosalon';
      controller.phone = '+994501234567';
      controller.addAddress('Bakı, Nərimanov');
      controller.setCity('Bakı');
      controller.workingHours = '09:00 - 18:00';

      final submitted = await controller.submit();

      expect(submitted, isTrue);
      expect(repository.submitCallCount, 1);
      expect(controller.salon?.status, SalonStatus.pendingReview);
    },
  );

  test(
    'saveDraft and submit apply the returned salon and reseed the form',
    () async {
      final repository = _FakeRepository(
        salonResult: salon(),
        saveDraftResult: salon(
          published: const SalonProfile(companyName: 'Saved Name'),
        ),
      );
      final controller = SalonController(repository);
      await controller.load();
      controller.companyName = 'Draft in progress';

      final saved = await controller.saveDraft();

      expect(saved, isTrue);
      expect(controller.companyName, 'Saved Name');
      expect(controller.saving, isFalse);
    },
  );

  test('activate and deactivate delegate and apply the result', () async {
    final repository = _FakeRepository(
      salonResult: salon(canActivate: true),
      activateResult: salon(status: SalonStatus.active, canDeactivate: true),
      deactivateResult: salon(status: SalonStatus.ready, canActivate: true),
    );
    final controller = SalonController(repository);
    await controller.load();

    expect(await controller.activate(), isTrue);
    expect(controller.salon?.status, SalonStatus.active);

    expect(await controller.deactivate(), isTrue);
    expect(controller.salon?.status, SalonStatus.ready);
  });

  test('clearFailure resets the failure state', () async {
    final controller = SalonController(
      _FakeRepository(getError: const UnexpectedFailure()),
    );
    await controller.load();
    expect(controller.failure, isNotNull);

    controller.clearFailure();

    expect(controller.failure, isNull);
  });
}

final class _FakeRepository implements SalonRepository {
  _FakeRepository({
    this.salonResult,
    this.getError,
    this.saveDraftResult,
    this.submitResult,
    this.activateResult,
    this.deactivateResult,
    this.stubUploadImage,
  });

  final DealerSalon? salonResult;
  final AppFailure? getError;
  final DealerSalon? saveDraftResult;
  final DealerSalon? submitResult;
  final DealerSalon? activateResult;
  final DealerSalon? deactivateResult;
  final Future<Result<String>> Function(File file, {required bool isLogo})?
  stubUploadImage;

  int submitCallCount = 0;

  @override
  Future<Result<DealerSalon>> getSalon() async =>
      getError != null ? Failure(getError!) : Success(salonResult!);

  @override
  Future<Result<DealerSalon>> activate() async =>
      Success(activateResult ?? salonResult!);

  @override
  Future<Result<DealerSalon>> deactivate() async =>
      Success(deactivateResult ?? salonResult!);

  @override
  Future<Result<DealerSalon>> saveDraft(SalonProfile data) async =>
      Success(saveDraftResult ?? salonResult!);

  @override
  Future<Result<DealerSalon>> submit(SalonProfile data) async {
    submitCallCount++;
    return Success(submitResult ?? salonResult!);
  }

  @override
  Future<Result<String>> uploadImage(File file, {required bool isLogo}) =>
      stubUploadImage != null
      ? stubUploadImage!(file, isLogo: isLogo)
      : Future.value(Success('https://cdn/${file.path}'));
}
