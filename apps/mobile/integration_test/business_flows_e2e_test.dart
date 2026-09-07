import 'dart:async';
import 'dart:io';
import 'dart:math';

import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:dio/dio.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets(
    'mobile business cases match web: salon, no-salon, official, listings',
    (tester) async {
      const origin = String.fromEnvironment(
        'QA_API_ORIGIN',
        defaultValue: 'http://127.0.0.1:8080',
      );
      final uploadDio = Dio();
      addTearDown(uploadDio.close);

      final admin = await _AdminClient.connect(origin);
      addTearDown(admin.close);

      final salon = await _newSession(origin, 'salon');
      final noSalon = await _newSession(origin, 'nosalon');
      final official = await _newSession(origin, 'official');
      addTearDown(salon.dio.close);
      addTearDown(noSalon.dio.close);
      addTearDown(official.dio.close);

      final noSalonDealer = MobileDealerApi(noSalon.dio);
      final pendingNoSalon = (await noSalonDealer.submitImporterApplication(
        importerApplicationRequest: _application(noSalon, operatesSalon: false),
      )).data!;
      expect(
        pendingNoSalon.businessType,
        ImporterApplicationResponseBusinessTypeEnum.SHOWROOM,
      );
      expect(pendingNoSalon.operatesSalon, isFalse);

      await admin.rejectApplication(
        pendingNoSalon.id!,
        'Sənədlər natamamdır. VÖEN şəhadətnaməsini yenidən yükləyin.',
      );
      final rejected = (await noSalonDealer.getImporterApplication()).data!;
      expect(rejected.status, ImporterApplicationResponseStatusEnum.REJECTED);
      expect(
        rejected.reviewNote,
        'Sənədlər natamamdır. VÖEN şəhadətnaməsini yenidən yükləyin.',
      );

      final resubmitted = (await noSalonDealer.submitImporterApplication(
        importerApplicationRequest: _application(
          noSalon,
          operatesSalon: false,
          website: 'https://nosalon-qa.avtoline.az',
        ),
      )).data!;
      await admin.approveApplication(resubmitted.id!);

      final salonDealer = MobileDealerApi(salon.dio);
      final salonApp = (await salonDealer.submitImporterApplication(
        importerApplicationRequest: _application(salon, operatesSalon: true),
      )).data!;
      await admin.approveApplication(salonApp.id!);

      final officialDealer = MobileDealerApi(official.dio);
      final officialApp = (await officialDealer.submitImporterApplication(
        importerApplicationRequest: _application(
          official,
          operatesSalon: false,
          officialRequested: true,
          makes: const ['Toyota'],
        ),
      )).data!;
      await admin.approveApplication(officialApp.id!);

      final noSalonAccount = (await MobileAccountApi(
        noSalon.dio,
      ).profile()).data!;
      expect(noSalonAccount.role, AccountSummaryResponseRoleEnum.DEALER);
      expect(
        noSalonAccount.businessType,
        AccountSummaryResponseBusinessTypeEnum.SHOWROOM,
      );

      final noSalonPolicy = (await MobileListingsApi(
        noSalon.dio,
      ).policy()).data!;
      expect(noSalonPolicy.orderListingRequired, isFalse);
      expect(noSalonPolicy.listingCreationAllowed, isTrue);
      expect(
        noSalonPolicy.sellerType,
        isNot(MobileListingPolicyResponseSellerTypeEnum.PERSONAL),
      );

      final salonPolicy = (await MobileListingsApi(salon.dio).policy()).data!;
      expect(salonPolicy.orderListingRequired, isFalse);

      final salonApi = MobileDealerSalonApi(salon.dio);
      await expectLater(
        salonApi.submit(
          salonProfileRequest: SalonProfileRequest(companyName: ''),
        ),
        throwsA(
          isA<DioException>().having(
            (e) => e.response?.statusCode,
            'status',
            400,
          ),
        ),
      );
      await expectLater(
        salonApi.submit(
          salonProfileRequest: SalonProfileRequest(
            companyName: salon.companyName,
          ),
        ),
        throwsA(
          isA<DioException>().having(
            (e) => e.response?.statusCode,
            'status',
            400,
          ),
        ),
      );

      final logo = await _uploadAsset(
        salon.dio,
        uploadDio,
        'assets/qa/unrelated-app-icon.png',
        'salon-logo.png',
        'IMAGE',
      );
      final cover = await _uploadAsset(
        salon.dio,
        uploadDio,
        'assets/qa/toyota-corolla-2022-front.png',
        'salon-cover.png',
        'IMAGE',
      );
      final profile = SalonProfileRequest(
        companyName: salon.companyName,
        description: 'Bakı şəhərində yoxlama məqsədli tam xidmət avtosalonu.',
        tagline: 'Avtomobil satışı',
        logoUrl: logo,
        coverPhotoUrls: [cover],
        website: 'https://salon-qa.avtoline.az',
        addresses: const ['Nərimanov rayonu, Təbriz küçəsi 42'],
        city: 'Bakı',
        phone: salon.phone,
        email: salon.email,
        whatsapp: salon.phone,
        workingHours: 'B.e.–Ş. 09:00–19:00',
        taxId: salon.taxId,
        offersFinancing: true,
        offersTradeIn: true,
        offersWarranty: true,
        offersTestDrive: true,
      );
      expect(
        (await salonApi.saveDraft(
          salonProfileRequest: profile,
        )).data!.canSubmit,
        isTrue,
      );
      final pendingSalon = (await salonApi.submit(
        salonProfileRequest: profile,
      )).data!;
      expect(
        pendingSalon.salonStatus,
        DealerSalonResponseSalonStatusEnum.PENDING_REVIEW,
      );

      await admin.rejectSalon(
        pendingSalon.dealerId!,
        'Loqo oxunmur. Daha aydın loqo yükləyin.',
      );
      final rejectedSalon = (await salonApi.getSalon()).data!;
      expect(rejectedSalon.profileRejectReason, contains('Loqo oxunmur'));

      final resubmittedSalon = (await salonApi.submit(
        salonProfileRequest: SalonProfileRequest(
          companyName: salon.companyName,
          description:
              'Bakı şəhərində yoxlama məqsədli tam xidmət avtosalonu. Servis də var.',
          logoUrl: logo,
          coverPhotoUrls: [cover],
          website: 'https://salon-qa.avtoline.az',
          addresses: const ['Nərimanov rayonu, Təbriz küçəsi 42'],
          city: 'Bakı',
          phone: salon.phone,
          email: salon.email,
          whatsapp: salon.phone,
          workingHours: 'B.e.–Ş. 09:00–19:00',
          taxId: salon.taxId,
          offersFinancing: true,
          offersTradeIn: true,
          offersWarranty: true,
          offersTestDrive: true,
        ),
      )).data!;
      expect(
        resubmittedSalon.salonStatus,
        DealerSalonResponseSalonStatusEnum.PENDING_REVIEW,
      );
      await admin.approveSalon(resubmittedSalon.dealerId!);
      final ready = (await salonApi.getSalon()).data!;
      expect(ready.canActivate, isTrue);
      final active = (await salonApi.activate()).data!;
      expect(active.salonStatus, DealerSalonResponseSalonStatusEnum.ACTIVE);

      final stockPhotos = await _uploadListingPhotos(salon.dio, uploadDio, 3);
      final salonStock = (await MobileListingsApi(salon.dio).createListing(
        idempotencyKey:
            'qa-salon-stock-${DateTime.now().microsecondsSinceEpoch}',
        createCarRequest: _listingRequest(salon.phone, stockPhotos),
      )).data!;
      expect(salonStock.hasShowroom, isTrue);
      expect(salonStock.availableByOrder, isFalse);
      expect(salonStock.isOfficial, isNot(true));

      final orderPhotos = await _uploadListingPhotos(salon.dio, uploadDio, 7);
      final salonOrder = (await MobileListingsApi(salon.dio).createListing(
        idempotencyKey:
            'qa-salon-order-${DateTime.now().microsecondsSinceEpoch}',
        createCarRequest: _listingRequest(
          salon.phone,
          orderPhotos,
          availableByOrder: true,
        ),
      )).data!;
      expect(salonOrder.availableByOrder, isTrue);
      expect(salonOrder.hasShowroom, isNot(true));

      await _publishDealerProfile(noSalon, admin);
      await _publishDealerProfile(official, admin);

      final noSalonStock = (await MobileListingsApi(noSalon.dio).createListing(
        idempotencyKey:
            'qa-nosalon-stock-${DateTime.now().microsecondsSinceEpoch}',
        createCarRequest: _listingRequest(
          noSalon.phone,
          await _uploadListingPhotos(noSalon.dio, uploadDio, 3),
        ),
      )).data!;
      expect(noSalonStock.hasShowroom, isTrue);
      expect(noSalonStock.availableByOrder, isFalse);
      expect(noSalonStock.isOfficial, isNot(true));

      final noSalonOrder = (await MobileListingsApi(noSalon.dio).createListing(
        idempotencyKey:
            'qa-nosalon-order-${DateTime.now().microsecondsSinceEpoch}',
        createCarRequest: _listingRequest(
          noSalon.phone,
          await _uploadListingPhotos(noSalon.dio, uploadDio, 7),
          availableByOrder: true,
        ),
      )).data!;
      expect(noSalonOrder.availableByOrder, isTrue);
      expect(noSalonOrder.hasShowroom, isNot(true));

      final officialStock =
          (await MobileListingsApi(official.dio).createListing(
            idempotencyKey:
                'qa-official-stock-${DateTime.now().microsecondsSinceEpoch}',
            createCarRequest: _listingRequest(
              official.phone,
              await _uploadListingPhotos(official.dio, uploadDio, 3),
            ),
          )).data!;
      expect(officialStock.isOfficial, isTrue);
      expect(officialStock.hasShowroom, isTrue);
      expect(officialStock.availableByOrder, isFalse);

      await admin.approveListing(salonStock.id!);
      final buyer = await _newSession(origin, 'buyer');
      addTearDown(buyer.dio.close);
      final thread = (await MobileInquiryControllerApi(buyer.dio).create(
        listingId: salonStock.id!,
        sendInquiryRequest: SendInquiryRequest(
          message: 'Salam, bu maşın hələ satılırmı?',
        ),
      )).data!;
      expect(thread.id, isNotNull);
      for (var i = 2; i <= 8; i++) {
        await MobileInquiryControllerApi(buyer.dio).send(
          id: thread.id!,
          idempotencyKey:
              'qa-buyer-$i-${DateTime.now().microsecondsSinceEpoch}',
          sendInquiryRequest: SendInquiryRequest(message: 'Alıcı mesajı $i'),
        );
      }
      final dealerReply = (await MobileInquiryControllerApi(salon.dio).send(
        id: thread.id!,
        idempotencyKey:
            'qa-dealer-reply-${DateTime.now().microsecondsSinceEpoch}',
        sendInquiryRequest: SendInquiryRequest(message: 'Bəli, hələ satılır.'),
      )).data!;
      expect(
        dealerReply.messages?.any((m) => m.body == 'Bəli, hələ satılır.'),
        isTrue,
      );
      expect((dealerReply.messages?.length ?? 0) >= 9, isTrue);
    },
    timeout: const Timeout(Duration(minutes: 12)),
  );
}

class _AdminClient {
  _AdminClient(this._dio);

  final Dio _dio;
  final Map<String, String> _cookies = {};

  static Future<_AdminClient> connect(String origin) async {
    final env = _adminEnv();
    final email = env['CARS_ADMIN_EMAIL'];
    final password = env['CARS_ADMIN_PASSWORD'];
    if (email == null ||
        password == null ||
        email.isEmpty ||
        password.isEmpty) {
      throw StateError(
        'Set CARS_ADMIN_EMAIL / CARS_ADMIN_PASSWORD for mobile business e2e.',
      );
    }
    final dio = Dio(
      BaseOptions(
        baseUrl: '$origin/',
        followRedirects: false,
        validateStatus: (status) => status != null && status < 500,
      ),
    );
    final client = _AdminClient(dio);
    dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) {
          if (client._cookies.isNotEmpty) {
            options.headers['Cookie'] = client._cookies.entries
                .map((e) => '${e.key}=${e.value}')
                .join('; ');
          }
          handler.next(options);
        },
        onResponse: (response, handler) {
          client._storeCookies(response.headers);
          handler.next(response);
        },
      ),
    );
    await client._login(email, password);
    return client;
  }

  Future<void> _login(String email, String password) async {
    final csrf = await _csrf();
    final res = await _dio.post<void>(
      '/api/auth/login',
      data: {'email': email, 'password': password},
      options: Options(headers: {csrf.headerName: csrf.token}),
    );
    if (res.statusCode != 200) {
      throw StateError('Admin login failed (${res.statusCode})');
    }
  }

  Future<void> approveApplication(int id) async {
    final csrf = await _csrf();
    final res = await _dio.patch<void>(
      '/api/admin/importer-applications/$id/approve',
      options: Options(headers: {csrf.headerName: csrf.token}),
    );
    if (res.statusCode != 200) {
      throw StateError('approve application $id failed (${res.statusCode})');
    }
  }

  Future<void> rejectApplication(int id, String reason) async {
    final csrf = await _csrf();
    final res = await _dio.patch<void>(
      '/api/admin/importer-applications/$id/reject',
      data: {'reason': reason},
      options: Options(headers: {csrf.headerName: csrf.token}),
    );
    if (res.statusCode != 200) {
      throw StateError('reject application $id failed (${res.statusCode})');
    }
  }

  Future<void> approveSalon(int dealerId) async {
    final csrf = await _csrf();
    final res = await _dio.patch<void>(
      '/api/admin/salon-reviews/$dealerId/approve',
      options: Options(headers: {csrf.headerName: csrf.token}),
    );
    if (res.statusCode != 200) {
      throw StateError('approve salon $dealerId failed (${res.statusCode})');
    }
  }

  Future<void> rejectSalon(int dealerId, String reason) async {
    final csrf = await _csrf();
    final res = await _dio.patch<void>(
      '/api/admin/salon-reviews/$dealerId/reject',
      data: {'reason': reason},
      options: Options(headers: {csrf.headerName: csrf.token}),
    );
    if (res.statusCode != 200) {
      throw StateError('reject salon $dealerId failed (${res.statusCode})');
    }
  }

  Future<void> approveListing(int listingId) async {
    final csrf = await _csrf();
    final res = await _dio.patch<void>(
      '/api/admin/cars/$listingId/approve',
      options: Options(headers: {csrf.headerName: csrf.token}),
    );
    if (res.statusCode != 200) {
      throw StateError('approve listing $listingId failed (${res.statusCode})');
    }
  }

  Future<({String headerName, String token})> _csrf() async {
    final res = await _dio.get<Map<String, dynamic>>('/api/auth/csrf');
    return (
      headerName: res.data!['headerName'] as String,
      token: res.data!['token'] as String,
    );
  }

  void _storeCookies(Headers headers) {
    for (final header in headers.map['set-cookie'] ?? const <String>[]) {
      final part = header.split(';').first;
      final index = part.indexOf('=');
      if (index <= 0) continue;
      _cookies[part.substring(0, index)] = part.substring(index + 1);
    }
  }

  void close() => _dio.close();
}

Map<String, String> _adminEnv() {
  final env = Map<String, String>.from(Platform.environment);
  const definedEmail = String.fromEnvironment('CARS_ADMIN_EMAIL');
  const definedPassword = String.fromEnvironment('CARS_ADMIN_PASSWORD');
  if (definedEmail.isNotEmpty) env['CARS_ADMIN_EMAIL'] = definedEmail;
  if (definedPassword.isNotEmpty) env['CARS_ADMIN_PASSWORD'] = definedPassword;
  for (final candidate in [
    File('.env.local'),
    File('../../.env.local'),
    File('../../../.env.local'),
  ]) {
    if (!candidate.existsSync()) continue;
    for (final line in candidate.readAsLinesSync()) {
      final match = RegExp(
        r'^(CARS_ADMIN_EMAIL|CARS_ADMIN_PASSWORD)=(.*)$',
      ).firstMatch(line.trim());
      if (match != null) env[match.group(1)!] = match.group(2)!.trim();
    }
  }
  return env;
}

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
    firstName: prefix,
    lastName: 'MobilQA',
    companyName: 'QA $prefix $suffix',
    taxId: '${1000000000 + Random().nextInt(899999999)}',
  );
}

Future<void> _publishDealerProfile(_Session session, _AdminClient admin) async {
  final api = MobileDealerSalonApi(session.dio);
  final pending = (await api.submit(
    salonProfileRequest: SalonProfileRequest(companyName: session.companyName),
  )).data!;
  await admin.approveSalon(pending.dealerId!);
  final active = (await api.activate()).data!;
  expect(active.salonStatus, DealerSalonResponseSalonStatusEnum.ACTIVE);
}

ImporterApplicationRequest _application(
  _Session session, {
  required bool operatesSalon,
  bool officialRequested = false,
  List<String> makes = const [],
  String? website,
}) => ImporterApplicationRequest(
  firstName: session.firstName,
  lastName: session.lastName,
  email: session.email,
  companyName: session.companyName,
  taxId: session.taxId,
  businessRegNo: 'AZ-QA-${session.taxId}',
  website: website ?? 'https://qa.avtoline.az',
  notes: 'Yoxlama məqsədli biznes müraciəti.',
  businessType: ImporterApplicationRequestBusinessTypeEnum.SHOWROOM,
  operatesSalon: operatesSalon,
  officialRequested: officialRequested,
  makes: makes,
  documents: const [],
  whatsapp: session.phone,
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

Future<List<String>> _uploadListingPhotos(
  Dio dio,
  Dio uploadDio,
  int count,
) async {
  const source = 'assets/qa/toyota-corolla-2022-front.png';
  final urls = <String>[];
  for (var i = 0; i < count; i++) {
    urls.add(
      await _uploadAsset(dio, uploadDio, source, 'listing-$i.png', 'IMAGE'),
    );
  }
  return urls;
}

CreateCarRequest _listingRequest(
  String phone,
  List<String> imageUrls, {
  bool availableByOrder = false,
}) => CreateCarRequest(
  make: 'Toyota',
  model: 'Corolla',
  year: 2022,
  price: 32900,
  priceCurrency: CreateCarRequestPriceCurrencyEnum.AZN,
  mileage: 42000,
  mileageUnit: CreateCarRequestMileageUnitEnum.km,
  color: 'Ağ',
  fuelType: CreateCarRequestFuelTypeEnum.GASOLINE,
  transmission: CreateCarRequestTransmissionEnum.AUTOMATIC,
  condition: CreateCarRequestConditionEnum.USED,
  bodyType: 'Sedan',
  engineSize: 1800,
  horsepower: 139,
  drivetrain: 'Ön',
  description: 'Yoxlama məqsədli elan.',
  location: 'Bakı',
  country: 'AZ',
  contactName: 'Mobil QA',
  contactPhone: phone,
  availableByOrder: availableByOrder,
  hasHit: false,
  painted: false,
  forParts: false,
  imageUrls: imageUrls,
);
