import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/salon/data/salon_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/salon/data/salon_repository_impl.dart';
import 'package:avtoline_mobile/src/features/salon/domain/salon_profile.dart';

// uploadImage's HTTP flow isn't unit-tested here — same rationale as
// BusinessApplicationRepositoryImpl's uploadDocument test: a real presigned
// PUT against Dio isn't meaningfully fakeable without a full HTTP adapter
// stub, left to real device/integration testing.
void main() {
  SalonRepositoryImpl repository(_FakeRemote remote) => SalonRepositoryImpl(
    remote,
    MobileMediaApi(Dio()),
    Dio(),
    const FailureMapper(),
  );

  DealerSalonResponse activeResponse() => DealerSalonResponse(
    dealerId: 169,
    salonStatus: DealerSalonResponseSalonStatusEnum.ACTIVE,
    profileChangeStatus: DealerSalonResponseProfileChangeStatusEnum.NONE,
    verified: true,
    tier: DealerSalonResponseTierEnum.tIER2,
    slug: 'berlin-avto-test',
    published: SalonProfileData(
      companyName: 'Berlin Avto Test',
      description: 'Etibarlı avtosalon.',
      logoUrl: 'https://cdn/logo.png',
      coverPhotoUrls: const ['https://cdn/cover1.jpg'],
      addresses: const ['Bakı, Nərimanov'],
      city: 'Bakı',
      workingHours: '09:00 - 18:00',
    ),
    canActivate: false,
    canDeactivate: true,
    canSubmit: true,
    canEdit: true,
  );

  test('getSalon maps every field of an active, verified dealer', () async {
    final result = await repository(
      _FakeRemote(response: activeResponse()),
    ).getSalon();

    final salon = (result as Success<DealerSalon>).value;
    expect(salon.dealerId, 169);
    expect(salon.status, SalonStatus.active);
    expect(salon.profileChangeStatus, SalonProfileChangeStatus.none);
    expect(salon.verified, isTrue);
    expect(salon.tier, SalonTier.tier2);
    expect(salon.slug, 'berlin-avto-test');
    expect(salon.published.companyName, 'Berlin Avto Test');
    expect(salon.published.coverPhotoUrls, ['https://cdn/cover1.jpg']);
    expect(salon.pending, isNull);
    expect(salon.canDeactivate, isTrue);
    expect(salon.editable.companyName, 'Berlin Avto Test');
  });

  test('getSalon prefers the pending draft as the editable profile', () async {
    final response = activeResponse();
    final withPending = DealerSalonResponse(
      dealerId: response.dealerId,
      salonStatus: response.salonStatus,
      profileChangeStatus: DealerSalonResponseProfileChangeStatusEnum.PENDING,
      verified: response.verified,
      tier: response.tier,
      slug: response.slug,
      published: response.published,
      pending: SalonProfileData(companyName: 'Berlin Avto Test 2'),
      canActivate: false,
      canDeactivate: true,
      canSubmit: false,
      canEdit: true,
    );

    final result = await repository(
      _FakeRemote(response: withPending),
    ).getSalon();

    final salon = (result as Success<DealerSalon>).value;
    expect(salon.isPendingReview, isTrue);
    expect(salon.editable.companyName, 'Berlin Avto Test 2');
  });

  test('getSalon maps a transport error to a typed failure', () async {
    final result = await repository(
      _FakeRemote(getError: const _TransportError()),
    ).getSalon();

    expect(result, isA<Failure<DealerSalon>>());
  });

  test(
    'saveDraft sends the mapped request and returns the updated salon',
    () async {
      final remote = _FakeRemote(response: activeResponse());
      const draft = SalonProfile(
        companyName: 'Berlin Avto Test',
        description: 'Yeni təsvir',
        tagline: 'Lizing',
        logoUrl: 'https://cdn/logo.png',
        coverPhotoUrls: ['https://cdn/cover1.jpg'],
        addresses: ['Bakı, Nərimanov'],
        city: 'Bakı',
        workingHours: '09:00 - 18:00',
      );

      final result = await repository(remote).saveDraft(draft);

      expect(result, isA<Success<DealerSalon>>());
      expect(remote.lastSaveDraftRequest?.companyName, 'Berlin Avto Test');
      expect(remote.lastSaveDraftRequest?.description, 'Yeni təsvir');
      expect(remote.lastSaveDraftRequest?.tagline, 'Lizing');
    },
  );

  test(
    'a cleared optional field goes out as an empty string so the server removes it',
    () async {
      final remote = _FakeRemote(response: activeResponse());

      await repository(remote).submit(const SalonProfile(companyName: 'Berlin Avto Test'));

      final sent = remote.lastSubmitRequest!;
      // null was dropped from the JSON before 2026-11-14 and the old value stayed
      expect(sent.website, '');
      expect(sent.phone, '');
      expect(sent.email, '');
      expect(sent.whatsapp, '');
      expect(sent.workingHours, '');
      expect(sent.city, '');
      expect(sent.description, '');
      expect(sent.logoUrl, '');
    },
  );

  test('saveDraft maps a remote failure instead of throwing', () async {
    final result = await repository(
      _FakeRemote(saveDraftError: const _TransportError()),
    ).saveDraft(const SalonProfile(companyName: 'X'));

    expect(result, isA<Failure<DealerSalon>>());
  });

  test('submit maps a remote failure instead of throwing', () async {
    final result = await repository(
      _FakeRemote(submitError: const _TransportError()),
    ).submit(const SalonProfile(companyName: 'X'));

    expect(result, isA<Failure<DealerSalon>>());
  });

  test('activate delegates to the remote data source', () async {
    final remote = _FakeRemote(response: activeResponse());

    final result = await repository(remote).activate();

    expect(result, isA<Success<DealerSalon>>());
    expect(remote.activateCalled, isTrue);
  });

  test('deactivate delegates to the remote data source', () async {
    final remote = _FakeRemote(response: activeResponse());

    final result = await repository(remote).deactivate();

    expect(result, isA<Success<DealerSalon>>());
    expect(remote.deactivateCalled, isTrue);
  });
}

final class _TransportError implements Exception {
  const _TransportError();
}

final class _FakeRemote implements SalonRemoteDataSource {
  _FakeRemote({
    this.response,
    this.getError,
    this.saveDraftError,
    this.submitError,
  });

  final DealerSalonResponse? response;
  final Object? getError;
  final Object? saveDraftError;
  final Object? submitError;

  SalonProfileRequest? lastSaveDraftRequest;
  SalonProfileRequest? lastSubmitRequest;
  bool activateCalled = false;
  bool deactivateCalled = false;

  @override
  Future<DealerSalonResponse> getSalon() async {
    if (getError case final error?) throw error;
    return response!;
  }

  @override
  Future<DealerSalonResponse> saveDraft(SalonProfileRequest request) async {
    if (saveDraftError case final error?) throw error;
    lastSaveDraftRequest = request;
    return response!;
  }

  @override
  Future<DealerSalonResponse> submit(SalonProfileRequest request) async {
    if (submitError case final error?) throw error;
    lastSubmitRequest = request;
    return response!;
  }

  @override
  Future<DealerSalonResponse> activate() async {
    activateCalled = true;
    return response!;
  }

  @override
  Future<DealerSalonResponse> deactivate() async {
    deactivateCalled = true;
    return response!;
  }
}
