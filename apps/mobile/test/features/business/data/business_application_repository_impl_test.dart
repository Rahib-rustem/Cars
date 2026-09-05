import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/business/data/business_application_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/business/data/business_application_repository_impl.dart';
import 'package:avtoline_mobile/src/features/business/domain/business_application.dart';

// uploadImage's HTTP flow isn't unit-tested here — same rationale as
// salon_repository_impl_test.dart: presign/PUT/confirm is a thin,
// unconditional pass-through with nothing this repository branches on.
void main() {
  BusinessApplicationRepositoryImpl repository(_FakeRemote remote) =>
      BusinessApplicationRepositoryImpl(
        remote,
        MobileMediaApi(Dio()),
        Dio(),
        const FailureMapper(),
      );

  test('getApplication maps null to a null domain value', () async {
    final result = await repository(_FakeRemote()).getApplication();

    expect(result, isA<Success<BusinessApplication?>>());
    expect((result as Success<BusinessApplication?>).value, isNull);
  });

  test('getApplication maps an APPROVED response with a tagline', () async {
    final remote = _FakeRemote(
      application: BusinessApplicationResponse(
        companyName: 'Mitsubishi Azerbaijan',
        tagline: 'Avtomobillərin xaricdən gətirilməsi',
        status: BusinessApplicationResponseStatusEnum.APPROVED,
        officialRequested: true,
        makes: const ['Toyota'],
      ),
    );

    final value =
        ((await repository(remote).getApplication()) as Success).value
            as BusinessApplication;

    expect(value.status, BusinessApplicationStatus.approved);
    expect(value.tagline, 'Avtomobillərin xaricdən gətirilməsi');
    expect(value.officialRequested, isTrue);
    expect(value.makes, ['Toyota']);
  });

  test(
    'submit sends applicantName/companyName/tagline and drops makes for a Diler',
    () async {
      final remote = _FakeRemote();
      await repository(remote).submit(
        const BusinessApplicationDraft(
          applicantName: '  Rəşad Məmmədov  ',
          companyName: '  Test Salon  ',
          tagline: 'Bakıda satış',
          taxId: '',
          makes: ['BMW'],
        ),
      );

      expect(remote.lastApplicantName, 'Rəşad Məmmədov');
      expect(remote.lastCompanyName, 'Test Salon');
      expect(remote.lastTagline, 'Bakıda satış');
      expect(remote.lastTaxId, isNull);
      expect(remote.lastOfficialRequested, isFalse);
      expect(remote.lastMakes, isEmpty);
    },
  );

  test(
    'submit forwards the full (optional) salon profile, trimming blanks to null',
    () async {
      final remote = _FakeRemote();
      await repository(remote).submit(
        const BusinessApplicationDraft(
          applicantName: 'Rəşad',
          companyName: 'Prime Auto',
          address: '  Nizami küç. 10  ',
          city: 'Bakı',
          workingHours: '10:00–19:00',
          about: '  Premium salon.  ',
          offersFinancing: true,
          offersTestDrive: true,
        ),
      );

      expect(remote.lastAddress, 'Nizami küç. 10');
      expect(remote.lastCity, 'Bakı');
      expect(remote.lastWorkingHours, '10:00–19:00');
      expect(remote.lastAbout, 'Premium salon.');
      expect(remote.lastOffersFinancing, isTrue);
    },
  );

  test(
    'submit keeps makes for a Distributor and normalizes an entered WhatsApp',
    () async {
      final remote = _FakeRemote();
      await repository(remote).submit(
        const BusinessApplicationDraft(
          applicantName: 'Rauf',
          companyName: 'Nərgiz Motors',
          officialRequested: true,
          makes: ['Changan', 'BYD'],
          whatsapp: '0501234567',
        ),
      );

      expect(remote.lastOfficialRequested, isTrue);
      expect(remote.lastMakes, ['Changan', 'BYD']);
      expect(remote.lastWhatsapp, '+994501234567');
    },
  );

  test(
    'submit forwards multiple addresses, website, contact email and media',
    () async {
      final remote = _FakeRemote();
      await repository(remote).submit(
        const BusinessApplicationDraft(
          applicantName: 'Aygün',
          companyName: 'Prime Auto',
          addresses: ['Nizami küç. 10', 'Nizami küç. 12'],
          website: '  https://prime.az  ',
          contactEmail: '  salon@prime.az  ',
          logoUrl: 'https://cdn/logo.png',
          coverPhotoUrls: ['https://cdn/cover1.jpg', 'https://cdn/cover2.jpg'],
        ),
      );

      expect(remote.lastAddresses, ['Nizami küç. 10', 'Nizami küç. 12']);
      expect(remote.lastWebsite, 'https://prime.az');
      expect(remote.lastContactEmail, 'salon@prime.az');
      expect(remote.lastLogoUrl, 'https://cdn/logo.png');
      expect(remote.lastCoverPhotoUrls, [
        'https://cdn/cover1.jpg',
        'https://cdn/cover2.jpg',
      ]);
    },
  );

  test('submit dedupes and trims addresses, dropping blanks', () async {
    final remote = _FakeRemote();
    await repository(remote).submit(
      const BusinessApplicationDraft(
        applicantName: 'Aygün',
        companyName: 'Prime Auto',
        addresses: ['  Nizami küç. 10  ', 'Nizami küç. 10', '   '],
      ),
    );

    expect(remote.lastAddresses, ['Nizami küç. 10']);
  });

  test('submit maps a network error to a Failure', () async {
    final result =
        await repository(
          _FakeRemote(submitError: const SocketExceptionStub()),
        ).submit(
          const BusinessApplicationDraft(applicantName: 'A', companyName: 'B'),
        );

    expect(result, isA<Failure<BusinessApplication>>());
  });
}

final class SocketExceptionStub implements Exception {
  const SocketExceptionStub();
}

final class _FakeRemote implements BusinessApplicationRemoteDataSource {
  _FakeRemote({this.application, this.submitError});

  final BusinessApplicationResponse? application;
  final Object? submitError;

  String? lastApplicantName;
  String? lastCompanyName;
  String? lastTagline;
  String? lastTaxId;
  String? lastPhone;
  String? lastAddress;
  List<String>? lastAddresses;
  String? lastCity;
  String? lastWebsite;
  String? lastContactEmail;
  String? lastWorkingHours;
  String? lastAbout;
  String? lastLogoUrl;
  List<String>? lastCoverPhotoUrls;
  bool? lastOffersFinancing;
  bool? lastOfficialRequested;
  List<String>? lastMakes;
  String? lastWhatsapp;

  @override
  Future<BusinessApplicationResponse?> getApplication() async => application;

  @override
  Future<BusinessApplicationResponse> submit({
    required String applicantName,
    required String companyName,
    String? tagline,
    String? taxId,
    String? businessRegNo,
    String? phone,
    String? address,
    List<String>? addresses,
    String? city,
    String? website,
    String? contactEmail,
    String? workingHours,
    String? about,
    String? logoUrl,
    List<String>? coverPhotoUrls,
    bool offersFinancing = false,
    bool offersTradeIn = false,
    bool offersWarranty = false,
    bool offersTestDrive = false,
    required List<String> makes,
    String? whatsapp,
    bool officialRequested = false,
  }) async {
    if (submitError case final error?) throw error;
    lastApplicantName = applicantName;
    lastCompanyName = companyName;
    lastTagline = tagline;
    lastTaxId = taxId;
    lastPhone = phone;
    lastAddress = address;
    lastAddresses = addresses;
    lastCity = city;
    lastWebsite = website;
    lastContactEmail = contactEmail;
    lastWorkingHours = workingHours;
    lastAbout = about;
    lastLogoUrl = logoUrl;
    lastCoverPhotoUrls = coverPhotoUrls;
    lastOffersFinancing = offersFinancing;
    lastOfficialRequested = officialRequested;
    lastMakes = makes;
    lastWhatsapp = whatsapp;
    return BusinessApplicationResponse(
      companyName: companyName,
      status: BusinessApplicationResponseStatusEnum.PENDING,
      officialRequested: officialRequested,
      whatsapp: whatsapp,
    );
  }
}
