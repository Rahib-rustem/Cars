import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/business/data/business_application_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/business/data/business_application_repository_impl.dart';
import 'package:avtoline_mobile/src/features/business/domain/business_application.dart';

void main() {
  BusinessApplicationRepositoryImpl repository(_FakeRemote remote) =>
      BusinessApplicationRepositoryImpl(remote, const FailureMapper());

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

    final value = ((await repository(remote).getApplication()) as Success).value
        as BusinessApplication;

    expect(value.status, BusinessApplicationStatus.approved);
    expect(value.tagline, 'Avtomobillərin xaricdən gətirilməsi');
    expect(value.officialRequested, isTrue);
    expect(value.makes, ['Toyota']);
  });

  test('submit sends applicantName/companyName/tagline and drops makes for a Diler', () async {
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
  });

  test('submit forwards the full (optional) salon profile, trimming blanks to null', () async {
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
  });

  test('submit keeps makes for a Distributor and normalizes an entered WhatsApp', () async {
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
  });

  test('submit maps a network error to a Failure', () async {
    final result = await repository(
      _FakeRemote(submitError: const SocketExceptionStub()),
    ).submit(const BusinessApplicationDraft(applicantName: 'A', companyName: 'B'));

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
  String? lastCity;
  String? lastWorkingHours;
  String? lastAbout;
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
    String? city,
    String? workingHours,
    String? about,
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
    lastCity = city;
    lastWorkingHours = workingHours;
    lastAbout = about;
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
