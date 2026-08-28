import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/business/data/business_application_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/business/data/business_application_repository_impl.dart';
import 'package:avtoline_mobile/src/features/business/domain/business_application.dart';

// uploadDocument's HTTP flow isn't unit-tested here, same call as
// ApiListingMediaUploader (test/features/listings/data/api_listing_media_uploader_test.dart)
// — a real presigned PUT against Dio isn't meaningfully fakeable without a
// full HTTP adapter stub, and the codebase's existing convention leaves that
// transport layer to real device/integration testing while unit tests cover
// the deterministic mapping/error-handling logic instead.
void main() {
  BusinessApplicationRepositoryImpl repository(_FakeRemote remote) =>
      BusinessApplicationRepositoryImpl(
        remote,
        MobileMediaApi(Dio()),
        Dio(),
        const FailureMapper(),
      );

  test('getApplication maps null (no prior application) to a null domain value', () async {
    final result = await repository(_FakeRemote(application: null)).getApplication();

    expect(result, isA<Success<BusinessApplication?>>());
    expect((result as Success<BusinessApplication?>).value, isNull);
  });

  test('getApplication maps every field, including the IMPORTER business type', () async {
    final response = ImporterApplicationResponse(
      companyName: 'Avtoline Motors',
      taxId: '1234567890',
      businessRegNo: 'REG-1',
      website: 'https://avtoline.az',
      notes: 'Salon proqramına qoşulmaq istəyirik.',
      businessType: ImporterApplicationResponseBusinessTypeEnum.IMPORTER,
      makes: const ['BMW', 'Audi'],
      documents: const ['https://cdn/doc1.pdf'],
      status: ImporterApplicationResponseStatusEnum.PENDING,
      createdAt: DateTime(2026, 1, 15),
    );

    final result = await repository(
      _FakeRemote(application: response),
    ).getApplication();

    final application = (result as Success<BusinessApplication?>).value!;
    expect(application.companyName, 'Avtoline Motors');
    expect(application.businessType, BusinessType.importer);
    expect(application.status, BusinessApplicationStatus.pending);
    expect(application.makes, ['BMW', 'Audi']);
    expect(application.documents, ['https://cdn/doc1.pdf']);
    expect(application.createdAt, DateTime(2026, 1, 15));
  });

  test('getApplication maps APPROVED and REJECTED statuses distinctly', () async {
    Future<BusinessApplicationStatus> statusFor(
      ImporterApplicationResponseStatusEnum status,
    ) async {
      final response = ImporterApplicationResponse(
        companyName: 'X',
        businessType: ImporterApplicationResponseBusinessTypeEnum.SHOWROOM,
        status: status,
      );
      final result = await repository(
        _FakeRemote(application: response),
      ).getApplication();
      return (result as Success<BusinessApplication?>).value!.status;
    }

    expect(
      await statusFor(ImporterApplicationResponseStatusEnum.APPROVED),
      BusinessApplicationStatus.approved,
    );
    expect(
      await statusFor(ImporterApplicationResponseStatusEnum.REJECTED),
      BusinessApplicationStatus.rejected,
    );
  });

  test('getApplication maps a transport error to a typed failure', () async {
    final result = await repository(
      _FakeRemote(getError: const SocketExceptionStub()),
    ).getApplication();

    expect(result, isA<Failure<BusinessApplication?>>());
  });

  test('submit sends the trimmed draft and maps the created application back', () async {
    final remote = _FakeRemote();
    const draft = BusinessApplicationDraft(
      firstName: '  Rahib  ',
      lastName: ' Rustemzade ',
      email: ' rahib@example.com ',
      companyName: ' Avtoline Motors ',
      taxId: ' 1234567890 ',
      notes: ' Salon proqramına qoşulmaq istəyirik. ',
      businessType: BusinessType.showroom,
      documents: ['https://cdn/doc1.pdf'],
    );

    final result = await repository(remote).submit(draft);

    expect(result, isA<Success<BusinessApplication>>());
    expect(remote.lastSubmitFirstName, 'Rahib');
    expect(remote.lastSubmitLastName, 'Rustemzade');
    expect(remote.lastSubmitEmail, 'rahib@example.com');
    expect(remote.lastSubmitCompanyName, 'Avtoline Motors');
    expect(remote.lastSubmitOfficialRequested, isFalse);
    expect(remote.lastSubmitMakes, isEmpty);
  });

  test('submit forwards officialRequested and only then sends makes', () async {
    final remote = _FakeRemote();
    const draft = BusinessApplicationDraft(
      firstName: 'Rahib',
      lastName: 'Rustemzade',
      email: 'rahib@example.com',
      companyName: 'Avtoline Motors',
      taxId: '1234567890',
      notes: 'Rəsmi diler müraciəti.',
      businessType: BusinessType.showroom,
      officialRequested: true,
      makes: ['BMW', 'Audi'],
      documents: ['https://cdn/doc1.pdf'],
    );

    await repository(remote).submit(draft);

    expect(remote.lastSubmitOfficialRequested, isTrue);
    expect(remote.lastSubmitMakes, ['BMW', 'Audi']);
  });

  test('submit drops makes when officialRequested is off', () async {
    final remote = _FakeRemote();
    const draft = BusinessApplicationDraft(
      firstName: 'Rahib',
      lastName: 'Rustemzade',
      email: 'rahib@example.com',
      companyName: 'Avtoline Motors',
      taxId: '1234567890',
      notes: 'Adi salon.',
      businessType: BusinessType.showroom,
      officialRequested: false,
      makes: ['BMW'],
      documents: ['https://cdn/doc1.pdf'],
    );

    await repository(remote).submit(draft);

    expect(remote.lastSubmitOfficialRequested, isFalse);
    expect(remote.lastSubmitMakes, isEmpty);
  });

  test('submit maps a remote failure instead of throwing', () async {
    final result = await repository(
      _FakeRemote(submitError: const SocketExceptionStub()),
    ).submit(
      const BusinessApplicationDraft(
        firstName: 'A',
        lastName: 'B',
        email: 'a@b.com',
        companyName: 'C',
        taxId: 'D',
        notes: 'E',
        businessType: BusinessType.showroom,
        documents: ['https://cdn/doc1.pdf'],
      ),
    );

    expect(result, isA<Failure<BusinessApplication>>());
  });
}

final class SocketExceptionStub implements Exception {
  const SocketExceptionStub();
}

final class _FakeRemote implements BusinessApplicationRemoteDataSource {
  _FakeRemote({this.application, this.getError, this.submitError});

  final ImporterApplicationResponse? application;
  final Object? getError;
  final Object? submitError;

  String? lastSubmitFirstName;
  String? lastSubmitLastName;
  String? lastSubmitEmail;
  String? lastSubmitCompanyName;
  bool? lastSubmitOfficialRequested;
  List<String>? lastSubmitMakes;

  @override
  Future<ImporterApplicationResponse?> getApplication() async {
    if (getError case final error?) throw error;
    return application;
  }

  @override
  Future<ImporterApplicationResponse> submit({
    required String firstName,
    required String lastName,
    required String email,
    required String companyName,
    required String taxId,
    required String notes,
    required BusinessType businessType,
    String? businessRegNo,
    String? website,
    required List<String> makes,
    required List<String> documents,
    bool officialRequested = false,
  }) async {
    if (submitError case final error?) throw error;
    lastSubmitFirstName = firstName;
    lastSubmitLastName = lastName;
    lastSubmitEmail = email;
    lastSubmitCompanyName = companyName;
    lastSubmitOfficialRequested = officialRequested;
    lastSubmitMakes = makes;
    return ImporterApplicationResponse(
      companyName: companyName,
      businessType: businessType == BusinessType.importer
          ? ImporterApplicationResponseBusinessTypeEnum.IMPORTER
          : ImporterApplicationResponseBusinessTypeEnum.SHOWROOM,
      status: ImporterApplicationResponseStatusEnum.PENDING,
    );
  }
}
