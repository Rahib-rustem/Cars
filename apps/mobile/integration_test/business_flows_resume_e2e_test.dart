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
    'resume approved importer and showroom lifecycle',
    (tester) async {
      const origin = String.fromEnvironment(
        'QA_API_ORIGIN',
        defaultValue: 'http://127.0.0.1:8080',
      );
      final importer = await _session(origin, '+994556298857', 'importer');
      final showroom = await _session(origin, '+994552031626', 'showroom');
      final uploadDio = Dio();
      addTearDown(importer.close);
      addTearDown(showroom.close);
      addTearDown(uploadDio.close);

      final importerAccount = (await MobileAccountApi(
        importer,
      ).profile()).data!;
      expect(importerAccount.role, AccountSummaryResponseRoleEnum.DEALER);
      expect(
        importerAccount.businessType,
        AccountSummaryResponseBusinessTypeEnum.IMPORTER,
      );
      expect(importerAccount.dealerVerified, isTrue);
      final policy = (await MobileListingsApi(importer).policy()).data!;
      expect(policy.listingCreationAllowed, isTrue);
      expect(policy.orderListingRequired, isTrue);
      expect(
        policy.eligibleOrderMakes,
        containsAll(['Toyota', 'Mercedes-Benz']),
      );

      final salonApi = MobileDealerSalonApi(showroom);
      final initial = (await salonApi.getSalon()).data!;
      expect(initial.dealerId, 1333);
      expect(initial.salonStatus, DealerSalonResponseSalonStatusEnum.DRAFT);

      await expectLater(
        salonApi.submit(
          salonProfileRequest: SalonProfileRequest(
            companyName: 'Baku Motors Salon QA 1787232050536670',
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
        showroom,
        uploadDio,
        'assets/qa/unrelated-app-icon.png',
        'salon-logo.png',
        'IMAGE',
      );
      final cover = await _uploadAsset(
        showroom,
        uploadDio,
        'assets/qa/toyota-corolla-2022-front.png',
        'salon-cover.png',
        'IMAGE',
      );
      final profile = SalonProfileRequest(
        companyName: 'Baku Motors Salon QA 1787232050536670',
        description: 'Bakı şəhərində yoxlama məqsədli tam xidmət avtosalonu.',
        logoUrl: logo,
        coverPhotoUrls: [cover],
        website: 'https://salon-qa.avtoline.az',
        addresses: const ['Nərimanov rayonu, Təbriz küçəsi 42'],
        city: 'Bakı',
        phone: '+994552031626',
        email: 'salon-1787232050536670@qa.avtoline.az',
        whatsapp: '+994552031626',
        workingHours: 'B.e.–Ş. 09:00–19:00',
        taxId: '1072809327',
        offersFinancing: true,
        offersTradeIn: true,
        offersWarranty: true,
        offersTestDrive: true,
      );
      final draft = (await salonApi.saveDraft(
        salonProfileRequest: profile,
      )).data!;
      expect(draft.canSubmit, isTrue);
      final pending = (await salonApi.submit(
        salonProfileRequest: profile,
      )).data!;
      expect(
        pending.salonStatus,
        DealerSalonResponseSalonStatusEnum.PENDING_REVIEW,
      );
      print('QA_SHOWROOM_DEALER_ID=${pending.dealerId}');
      print('QA_WAITING_FOR_SALON_APPROVAL=1');

      final ready = await _waitForSalonReady(salonApi);
      expect(ready.canActivate, isTrue);
      final active = (await salonApi.activate()).data!;
      expect(active.salonStatus, DealerSalonResponseSalonStatusEnum.ACTIVE);
      expect(active.verified, isTrue);
      final publicProfile = (await MobileDealerApi(
        showroom,
      ).getProfile(slug: active.slug!)).data!;
      expect(publicProfile.companyName, profile.companyName);
      final directory = (await MobileDealerApi(showroom).getDealers(
        pageable: Pageable(page: 0, size: 20),
        search: profile.companyName,
      )).data!;
      expect(directory.items?.any((item) => item.id == 1333), isTrue);
      print('QA_SHOWROOM_SLUG=${active.slug}');
      print('QA_BUSINESS_RESUME_COMPLETE=1');
    },
    timeout: const Timeout(Duration(minutes: 6)),
  );
}

Future<Dio> _session(String origin, String phone, String label) async {
  final dio = Dio(BaseOptions(baseUrl: '$origin/'));
  final auth = MobileAuthApi(dio);
  final otp = (await auth.sendOtp(otpRequest: OtpRequest(phone: phone))).data!;
  final tokens = (await auth.verifyOtp(
    mobileOtpVerifyRequest: MobileOtpVerifyRequest(
      phone: phone,
      code: otp.code!,
      deviceId: 'qa-resume-$label-${Random().nextInt(999999)}',
      platform: 'IOS',
      appVersion: '1.0.0',
    ),
  )).data!;
  dio.options.headers['Authorization'] = 'Bearer ${tokens.accessToken!}';
  return dio;
}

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
