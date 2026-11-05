import 'dart:io';
import 'dart:math';

import 'package:avtoline_mobile/src/features/listings/data/api_listing_media_uploader.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_asset.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_uploader.dart';
import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets(
    'real mobile upload, valid listing, and make/model mismatch',
    (tester) async {
      const apiOrigin = String.fromEnvironment(
        'QA_API_ORIGIN',
        defaultValue: 'http://192.168.88.114:8080',
      );
      final dio = Dio(BaseOptions(baseUrl: '$apiOrigin/'));
      final uploadDio = Dio();
      addTearDown(dio.close);
      addTearDown(uploadDio.close);

      final phone =
          '+99455${List.generate(7, (_) => Random().nextInt(10)).join()}';
      final auth = MobileAuthApi(dio);
      final otp = (await auth.sendOtp(
        otpRequest: OtpRequest(phone: phone),
      )).data;
      expect(otp?.code, isNotNull, reason: 'OTP_EXPOSE_CODE must be enabled');
      final tokens = (await auth.verifyOtp(
        mobileOtpVerifyRequest: MobileOtpVerifyRequest(
          phone: phone,
          code: otp!.code!,
          deviceId: 'qa-real-iphone-${DateTime.now().microsecondsSinceEpoch}',
          platform: 'IOS',
          appVersion: '1.0.0',
        ),
      )).data;
      expect(tokens?.accessToken, isNotNull);
      dio.options.headers['Authorization'] = 'Bearer ${tokens!.accessToken!}';

      final uploader = ApiListingMediaUploader(MobileMediaApi(dio), uploadDio, dio, isAnonymous: false);
      final uploaded = <UploadedListingMedia>[];
      for (final name in const [
        'toyota-corolla-2022-front.png',
        'toyota-corolla-2022-rear.png',
        'toyota-corolla-2022-interior.png',
      ]) {
        final bytes = await rootBundle.load('assets/qa/$name');
        final file = File('${Directory.systemTemp.path}/$name');
        await file.writeAsBytes(bytes.buffer.asUint8List(), flush: true);
        addTearDown(() => file.delete().catchError((_) => file));
        uploaded.add(
          await uploader.upload(
            ListingMediaAsset(
              localId: 'qa-$name-${DateTime.now().microsecondsSinceEpoch}',
              path: file.path,
              filename: name,
              contentType: 'image/png',
              sizeBytes: bytes.lengthInBytes,
              type: ListingMediaType.image,
            ),
            onProgress: (_) {},
            cancellation: ListingUploadCancellation(),
          ),
        );
      }
      expect(uploaded, hasLength(3));

      final listings = MobileListingsApi(dio);
      final valid = (await listings.createListing(
        idempotencyKey: 'qa-valid-${DateTime.now().microsecondsSinceEpoch}',
        createCarRequest: _request(
          make: 'Toyota',
          model: 'Corolla',
          phone: phone,
          uploaded: uploaded,
        ),
      )).data;
      expect(valid?.id, isNotNull);
      debugPrint('QA_VALID_LISTING_ID=${valid!.id}');
      debugPrint('QA_VALID_INITIAL_STATUS=${valid.status?.value}');

      final mismatch = (await listings.createListing(
        idempotencyKey: 'qa-mismatch-${DateTime.now().microsecondsSinceEpoch}',
        createCarRequest: _request(
          make: 'Mercedes-Benz',
          model: 'G-Class',
          phone: phone,
          uploaded: uploaded,
        ),
      )).data;
      expect(mismatch?.id, isNotNull);
      debugPrint('QA_MISMATCH_LISTING_ID=${mismatch!.id}');
      debugPrint('QA_MISMATCH_INITIAL_STATUS=${mismatch.status?.value}');

      final hiddenPhone =
          '+99455${List.generate(7, (_) => Random().nextInt(10)).join()}';
      final hiddenOtp = (await auth.sendOtp(
        otpRequest: OtpRequest(phone: hiddenPhone),
      )).data;
      expect(hiddenOtp?.code, isNotNull);
      final hiddenTokens = (await auth.verifyOtp(
        mobileOtpVerifyRequest: MobileOtpVerifyRequest(
          phone: hiddenPhone,
          code: hiddenOtp!.code!,
          deviceId: 'qa-hidden-${DateTime.now().microsecondsSinceEpoch}',
          platform: 'IOS',
          appVersion: '1.0.0',
        ),
      )).data;
      expect(hiddenTokens?.accessToken, isNotNull);
      dio.options.headers['Authorization'] =
          'Bearer ${hiddenTokens!.accessToken!}';

      final unrelatedBytes = await rootBundle.load(
        'assets/qa/unrelated-app-icon.png',
      );
      final unrelatedFile = File(
        '${Directory.systemTemp.path}/unrelated-app-icon.png',
      );
      await unrelatedFile.writeAsBytes(
        unrelatedBytes.buffer.asUint8List(),
        flush: true,
      );
      addTearDown(
        () => unrelatedFile.delete().catchError((_) => unrelatedFile),
      );
      final unrelated = await uploader.upload(
        ListingMediaAsset(
          localId: 'qa-unrelated-${DateTime.now().microsecondsSinceEpoch}',
          path: unrelatedFile.path,
          filename: 'unrelated-app-icon.png',
          contentType: 'image/png',
          sizeBytes: unrelatedBytes.lengthInBytes,
          type: ListingMediaType.image,
        ),
        onProgress: (_) {},
        cancellation: ListingUploadCancellation(),
      );
      final ninthImageUnrelated = <UploadedListingMedia>[];
      for (var index = 0; index < 8; index++) {
        final name = const [
          'toyota-corolla-2022-front.png',
          'toyota-corolla-2022-rear.png',
          'toyota-corolla-2022-interior.png',
        ][index % 3];
        final bytes = await rootBundle.load('assets/qa/$name');
        final copyName = 'extra-$index-$name';
        final file = File('${Directory.systemTemp.path}/$copyName');
        await file.writeAsBytes(bytes.buffer.asUint8List(), flush: true);
        addTearDown(() => file.delete().catchError((_) => file));
        ninthImageUnrelated.add(
          await uploader.upload(
            ListingMediaAsset(
              localId: 'qa-$copyName-${DateTime.now().microsecondsSinceEpoch}',
              path: file.path,
              filename: copyName,
              contentType: 'image/png',
              sizeBytes: bytes.lengthInBytes,
              type: ListingMediaType.image,
            ),
            onProgress: (_) {},
            cancellation: ListingUploadCancellation(),
          ),
        );
      }
      ninthImageUnrelated.add(unrelated);
      final hiddenUnrelated = (await listings.createListing(
        idempotencyKey:
            'qa-hidden-unrelated-${DateTime.now().microsecondsSinceEpoch}',
        createCarRequest: _request(
          make: 'Toyota',
          model: 'Corolla',
          phone: hiddenPhone,
          uploaded: ninthImageUnrelated,
        ),
      )).data;
      expect(hiddenUnrelated?.id, isNotNull);
      debugPrint('QA_NINTH_UNRELATED_LISTING_ID=${hiddenUnrelated!.id}');
      debugPrint(
        'QA_NINTH_UNRELATED_INITIAL_STATUS=${hiddenUnrelated.status?.value}',
      );
    },
    timeout: const Timeout(Duration(minutes: 8)),
  );
}

CreateCarRequest _request({
  required String make,
  required String model,
  required String phone,
  required List<UploadedListingMedia> uploaded,
}) => CreateCarRequest(
  make: make,
  model: model,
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
  description:
      'Avtomobil şəxsi istifadə üçün alınıb, vaxtında qulluq olunub və yaxşı vəziyyətdədir.',
  location: 'Bakı',
  country: 'AZ',
  contactName: 'Mobil QA',
  contactPhone: phone,
  hasHit: false,
  painted: false,
  forParts: false,
  imageUrls: uploaded.map((item) => item.publicUrl).toList(),
  imageDimensions: uploaded
      .map(
        (item) => ImageDimension(
          url: item.publicUrl,
          width: item.width,
          height: item.height,
        ),
      )
      .toList(),
);
