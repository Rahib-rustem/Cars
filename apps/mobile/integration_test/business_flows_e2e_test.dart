import 'dart:async';
import 'dart:math';

import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:dio/dio.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets(
    'real mobile showroom and importer lifecycle',
    (tester) async {
      const origin = String.fromEnvironment(
        'QA_API_ORIGIN',
        defaultValue: 'http://127.0.0.1:8080',
      );
      final uploadDio = Dio();
      addTearDown(uploadDio.close);

      final importer = await _newSession(origin, 'idxal');
      final showroom = await _newSession(origin, 'salon');
      addTearDown(importer.dio.close);
      addTearDown(showroom.dio.close);

      final importerDealer = MobileDealerApi(importer.dio);
      final showroomDealer = MobileDealerApi(showroom.dio);
      expect((await importerDealer.getImporterApplication()).statusCode, 204);
      expect((await showroomDealer.getImporterApplication()).statusCode, 204);

      final importerDocument = await _uploadPdf(
        importer.dio,
        uploadDio,
        'idxal-lisenziyasi.pdf',
      );
      final showroomDocument = await _uploadPdf(
        showroom.dio,
        uploadDio,
        'salon-qeydiyyat.pdf',
      );

      await expectLater(
        importerDealer.submitImporterApplication(
          importerApplicationRequest: _application(
            importer,
            BusinessKind.importer,
            importerDocument,
            makes: const [],
          ),
        ),
        throwsA(
          isA<DioException>().having(
            (error) => error.response?.statusCode,
            'status',
            400,
          ),
        ),
      );

      final importerApplication =
          (await importerDealer.submitImporterApplication(
            importerApplicationRequest: _application(
              importer,
              BusinessKind.importer,
              importerDocument,
              makes: const ['Toyota', 'Mercedes-Benz'],
            ),
          )).data!;
      final resubmittedImporter =
          (await importerDealer.submitImporterApplication(
            importerApplicationRequest: _application(
              importer,
              BusinessKind.importer,
              importerDocument,
              makes: const ['Toyota', 'Mercedes-Benz', 'Toyota'],
              website: 'https://idxal-qa.avtoline.az/updated',
            ),
          )).data!;
      expect(resubmittedImporter.id, importerApplication.id);
      expect(resubmittedImporter.makes, const ['Toyota', 'Mercedes-Benz']);

      final showroomApplication =
          (await showroomDealer.submitImporterApplication(
            importerApplicationRequest: _application(
              showroom,
              BusinessKind.showroom,
              showroomDocument,
              makes: const [],
            ),
          )).data!;

      print('QA_IMPORTER_APPLICATION_ID=${importerApplication.id}');
      print('QA_SHOWROOM_APPLICATION_ID=${showroomApplication.id}');
      print('QA_IMPORTER_PHONE=${importer.phone}');
      print('QA_SHOWROOM_PHONE=${showroom.phone}');
      print('QA_WAITING_FOR_BUSINESS_APPROVAL=1');

      final importerApproved = await _waitForApplicationApproval(
        importerDealer,
      );
      final showroomApproved = await _waitForApplicationApproval(
        showroomDealer,
      );
      expect(importerApproved.dealerId, isNotNull);
      expect(showroomApproved.dealerId, isNotNull);

      final importerAccount = (await MobileAccountApi(
        importer.dio,
      ).profile()).data!;
      expect(importerAccount.role, AccountSummaryResponseRoleEnum.DEALER);
      expect(
        importerAccount.businessType,
        AccountSummaryResponseBusinessTypeEnum.IMPORTER,
      );
      expect(importerAccount.dealerVerified, isTrue);

      final importerPolicy = (await MobileListingsApi(
        importer.dio,
      ).policy()).data!;
      expect(
        importerPolicy.sellerType,
        MobileListingPolicyResponseSellerTypeEnum.IMPORTER,
      );
      expect(importerPolicy.orderListingRequired, isTrue);
      expect(importerPolicy.listingCreationAllowed, isTrue);
      expect(
        importerPolicy.eligibleOrderMakes,
        containsAll(['Toyota', 'Mercedes-Benz']),
      );

      await expectLater(
        importerDealer.submitImporterApplication(
          importerApplicationRequest: _application(
            importer,
            BusinessKind.importer,
            importerDocument,
            makes: const ['Toyota'],
          ),
        ),
        throwsA(
          isA<DioException>().having(
            (error) => error.response?.statusCode,
            'status',
            403,
          ),
        ),
      );

      final salonApi = MobileDealerSalonApi(showroom.dio);
      final initialSalon = (await salonApi.getSalon()).data!;
      expect(
        initialSalon.businessType,
        DealerSalonResponseBusinessTypeEnum.SHOWROOM,
      );
      expect(
        initialSalon.salonStatus,
        DealerSalonResponseSalonStatusEnum.DRAFT,
      );

      await expectLater(
        salonApi.submit(
          salonProfileRequest: SalonProfileRequest(
            companyName: showroom.companyName,
          ),
        ),
        throwsA(
          isA<DioException>().having(
            (error) => error.response?.statusCode,
            'status',
            400,
          ),
        ),
      );

      final logo = await _uploadAsset(
        showroom.dio,
        uploadDio,
        'assets/qa/unrelated-app-icon.png',
        'salon-logo.png',
        'IMAGE',
      );
      final cover = await _uploadAsset(
        showroom.dio,
        uploadDio,
        'assets/qa/toyota-corolla-2022-front.png',
        'salon-cover.png',
        'IMAGE',
      );
      final completeProfile = SalonProfileRequest(
        companyName: showroom.companyName,
        description: 'Bakı şəhərində yoxlama məqsədli tam xidmət avtosalonu.',
        logoUrl: logo,
        coverPhotoUrls: [cover],
        website: 'https://salon-qa.avtoline.az',
        addresses: const ['Nərimanov rayonu, Təbriz küçəsi 42'],
        city: 'Bakı',
        phone: showroom.phone,
        email: showroom.email,
        whatsapp: showroom.phone,
        workingHours: 'B.e.–Ş. 09:00–19:00',
        taxId: showroom.taxId,
        offersFinancing: true,
        offersTradeIn: true,
        offersWarranty: true,
        offersTestDrive: true,
      );

      final draft = (await salonApi.saveDraft(
        salonProfileRequest: completeProfile,
      )).data!;
      expect(draft.canSubmit, isTrue);
      final pendingSalon = (await salonApi.submit(
        salonProfileRequest: completeProfile,
      )).data!;
      expect(
        pendingSalon.salonStatus,
        DealerSalonResponseSalonStatusEnum.PENDING_REVIEW,
      );
      print('QA_SHOWROOM_DEALER_ID=${pendingSalon.dealerId}');
      print('QA_WAITING_FOR_SALON_APPROVAL=1');

      final readySalon = await _waitForSalonReady(salonApi);
      expect(readySalon.canActivate, isTrue);
      final activeSalon = (await salonApi.activate()).data!;
      expect(
        activeSalon.salonStatus,
        DealerSalonResponseSalonStatusEnum.ACTIVE,
      );
      expect(activeSalon.verified, isTrue);
      expect(activeSalon.slug, isNotEmpty);

      final publicProfile = (await showroomDealer.getProfile(
        slug: activeSalon.slug!,
      )).data!;
      expect(publicProfile.companyName, showroom.companyName);
      expect(publicProfile.verified, isTrue);

      final directory = (await showroomDealer.getDealers(
        pageable: Pageable(page: 0, size: 20),
        search: showroom.companyName,
      )).data!;
      expect(
        directory.items?.any((item) => item.id == activeSalon.dealerId),
        isTrue,
      );

      print('QA_IMPORTER_DEALER_ID=${importerApproved.dealerId}');
      print('QA_IMPORTER_COMPANY=${importer.companyName}');
      print('QA_SHOWROOM_COMPANY=${showroom.companyName}');
      print('QA_SHOWROOM_SLUG=${activeSalon.slug}');
      print('QA_BUSINESS_E2E_COMPLETE=1');
    },
    timeout: const Timeout(Duration(minutes: 10)),
  );
}

Future<String> _uploadPdf(Dio dio, Dio uploadDio, String filename) async {
  final bytes = Uint8List.fromList(
    '%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\n%%EOF\n'.codeUnits,
  );
  final media = MobileMediaApi(dio);
  final presigned = (await media.presign(
    presignRequest: PresignRequest(
      filename: filename,
      contentType: 'application/pdf',
      mediaType: 'DOCUMENT',
      fileSize: bytes.length,
    ),
  )).data!;
  await uploadDio.putUri<void>(
    Uri.parse(presigned.uploadUrl!),
    data: Stream.value(bytes),
    options: Options(
      headers: {
        Headers.contentTypeHeader: 'application/pdf',
        Headers.contentLengthHeader: bytes.length,
      },
    ),
  );
  return (await media.confirm(
    confirmUploadRequest: ConfirmUploadRequest(
      publicUrl: presigned.publicUrl!,
      mediaType: 'DOCUMENT',
    ),
  )).data!.publicUrl!;
}

enum BusinessKind { showroom, importer }

final class _Session {
  const _Session({
    required this.dio,
    required this.phone,
    required this.email,
    required this.firstName,
    required this.lastName,
    required this.companyName,
    required this.taxId,
  });

  final Dio dio;
  final String phone;
  final String email;
  final String firstName;
  final String lastName;
  final String companyName;
  final String taxId;
}

Future<_Session> _newSession(String origin, String prefix) async {
  final suffix =
      '${DateTime.now().millisecondsSinceEpoch}${Random().nextInt(999)}';
  final phone = '+99455${List.generate(7, (_) => Random().nextInt(10)).join()}';
  final dio = Dio(BaseOptions(baseUrl: '$origin/'));
  final auth = MobileAuthApi(dio);
  final otp = (await auth.sendOtp(otpRequest: OtpRequest(phone: phone))).data!;
  final tokens = (await auth.verifyOtp(
    mobileOtpVerifyRequest: MobileOtpVerifyRequest(
      phone: phone,
      code: otp.code!,
      deviceId: 'qa-business-$prefix-$suffix',
      platform: 'IOS',
      appVersion: '1.0.0',
    ),
  )).data!;
  dio.options.headers['Authorization'] = 'Bearer ${tokens.accessToken!}';
  return _Session(
    dio: dio,
    phone: phone,
    email: '$prefix-$suffix@qa.avtoline.az',
    firstName: prefix == 'idxal' ? 'İlkin' : 'Samir',
    lastName: 'MobilQA',
    companyName: prefix == 'idxal'
        ? 'Caspian Import QA $suffix'
        : 'Baku Motors Salon QA $suffix',
    taxId: '${1000000000 + Random().nextInt(899999999)}',
  );
}

ImporterApplicationRequest _application(
  _Session session,
  BusinessKind kind,
  String document, {
  required List<String> makes,
  String? website,
}) => ImporterApplicationRequest(
  firstName: session.firstName,
  lastName: session.lastName,
  email: session.email,
  companyName: session.companyName,
  taxId: session.taxId,
  businessRegNo: 'AZ-QA-${session.taxId}',
  website: website ?? 'https://qa.avtoline.az',
  notes: kind == BusinessKind.importer
      ? 'Toyota və Mercedes-Benz avtomobillərinin sifarişlə idxalı üzrə test şirkəti.'
      : 'Bakı şəhərində yeni və işlənmiş avtomobillərin satışı üzrə test avtosalonu.',
  businessType: kind == BusinessKind.importer
      ? ImporterApplicationRequestBusinessTypeEnum.IMPORTER
      : ImporterApplicationRequestBusinessTypeEnum.SHOWROOM,
  makes: makes,
  documents: [document],
);

Future<String> _uploadAsset(
  Dio dio,
  Dio uploadDio,
  String assetPath,
  String filename,
  String mediaType,
) async {
  final data = await rootBundle.load(assetPath);
  final bytes = data.buffer.asUint8List();
  final contentType = filename.endsWith('.png') ? 'image/png' : 'image/jpeg';
  final media = MobileMediaApi(dio);
  final presigned = (await media.presign(
    presignRequest: PresignRequest(
      filename: filename,
      contentType: contentType,
      mediaType: mediaType,
      fileSize: bytes.length,
    ),
  )).data!;
  await uploadDio.putUri<void>(
    Uri.parse(presigned.uploadUrl!),
    data: Stream.value(bytes),
    options: Options(
      headers: {
        Headers.contentTypeHeader: contentType,
        Headers.contentLengthHeader: bytes.length,
      },
    ),
  );
  return (await media.confirm(
    confirmUploadRequest: ConfirmUploadRequest(
      publicUrl: presigned.publicUrl!,
      mediaType: mediaType,
    ),
  )).data!.publicUrl!;
}

Future<ImporterApplicationResponse> _waitForApplicationApproval(
  MobileDealerApi api,
) async {
  for (var attempt = 0; attempt < 120; attempt++) {
    final value = (await api.getImporterApplication()).data;
    if (value?.status == ImporterApplicationResponseStatusEnum.APPROVED) {
      return value!;
    }
    await Future<void>.delayed(const Duration(seconds: 2));
  }
  throw TimeoutException('Business application was not approved');
}

Future<DealerSalonResponse> _waitForSalonReady(MobileDealerSalonApi api) async {
  for (var attempt = 0; attempt < 120; attempt++) {
    final value = (await api.getSalon()).data;
    if (value?.salonStatus == DealerSalonResponseSalonStatusEnum.READY) {
      return value!;
    }
    await Future<void>.delayed(const Duration(seconds: 2));
  }
  throw TimeoutException('Salon review was not approved');
}
