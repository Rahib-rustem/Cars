// ignore_for_file: avoid_print

import 'dart:io';
import 'dart:ui' as ui;

import 'package:avtoline_mobile/src/features/listings/data/api_listing_media_uploader.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_asset.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_uploader.dart';
import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:dio/dio.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets(
    'trusted real listing is AI-approved with bounded gallery photos',
    (tester) async {
      const apiOrigin = String.fromEnvironment(
        'QA_API_ORIGIN',
        defaultValue: 'http://192.168.88.114:8080',
      );
      const phone = String.fromEnvironment(
        'QA_TRUSTED_PHONE',
        defaultValue: '+994559876543',
      );
      const dataset = String.fromEnvironment(
        'QA_VEHICLE_DATASET',
        defaultValue: 'toyota-corolla-2022',
      );
      const replaceListingId = int.fromEnvironment(
        'QA_REPLACE_LISTING_ID',
        defaultValue: 0,
      );
      const cleanupListingId = int.fromEnvironment(
        'QA_CLEANUP_LISTING_ID',
        defaultValue: 0,
      );
      const deleteAfterTest = bool.fromEnvironment(
        'QA_DELETE_AFTER_TEST',
        defaultValue: false,
      );
      const cleanupDelaySeconds = int.fromEnvironment(
        'QA_CLEANUP_DELAY_SECONDS',
        defaultValue: 0,
      );
      final dio = Dio(BaseOptions(baseUrl: '$apiOrigin/'));
      final uploadDio = Dio();
      addTearDown(dio.close);
      addTearDown(uploadDio.close);

      final auth = MobileAuthApi(dio);
      final otp = (await auth.sendOtp(
        otpRequest: OtpRequest(phone: phone),
      )).data;
      expect(otp?.code, isNotNull, reason: 'OTP_EXPOSE_CODE must be enabled');
      final tokens = (await auth.verifyOtp(
        mobileOtpVerifyRequest: MobileOtpVerifyRequest(
          phone: phone,
          code: otp!.code!,
          deviceId: 'qa-trusted-image-optimization',
          platform: 'IOS',
          appVersion: '1.0.0',
        ),
      )).data;
      expect(tokens?.accessToken, isNotNull);
      dio.options.headers['Authorization'] = 'Bearer ${tokens!.accessToken!}';

      final listings = MobileListingsApi(dio);
      if (replaceListingId > 0) {
        await listings.deleteListing(id: replaceListingId);
        print('QA_REPLACED_LISTING_ID=$replaceListingId');
      }
      if (cleanupListingId > 0 && cleanupListingId != replaceListingId) {
        await listings.deleteListing(id: cleanupListingId);
        print('QA_CLEANED_LISTING_ID=$cleanupListingId');
      }

      final uploader = ApiListingMediaUploader(MobileMediaApi(dio), uploadDio, dio, isAnonymous: false);
      final uploaded = <UploadedListingMedia>[];
      final filenames = dataset == 'audi-a4-2020-long'
          ? const [
              'audi-a4-2020-4635210416.jpg',
              'audi-a4-2020-4635210790.jpg',
              'audi-a4-2020-4635212684.jpg',
              'audi-a4-2020-4635210417.jpg',
              'audi-a4-2020-4635210791.jpg',
              'audi-a4-2020-4635210512.jpg',
              'audi-a4-2020-4635210418.jpg',
              'audi-a4-2020-4635212685.jpg',
              'audi-a4-2020-4635210419.jpg',
              'audi-a4-2020-4635210513.jpg',
              'audi-a4-2020-4635212686.jpg',
              'audi-a4-2020-4635210420.jpg',
            ]
          : [
              '$dataset-front.jpg',
              '$dataset-rear.jpg',
              '$dataset-interior.jpg',
            ];
      for (final name in filenames) {
        final data = await rootBundle.load('assets/qa/$name');
        final bytes = data.buffer.asUint8List();
        final file = File('${Directory.systemTemp.path}/$name');
        await file.writeAsBytes(bytes, flush: true);
        addTearDown(() => file.delete().catchError((_) => file));
        print('QA_SOURCE_IMAGE=$name bytes=${bytes.length}');
        uploaded.add(
          await uploader.upload(
            ListingMediaAsset(
              localId:
                  'qa-trusted-$name-${DateTime.now().microsecondsSinceEpoch}',
              path: file.path,
              filename: name,
              contentType: 'image/jpeg',
              sizeBytes: bytes.length,
              type: ListingMediaType.image,
            ),
            onProgress: (_) {},
            cancellation: ListingUploadCancellation(),
          ),
        );
      }

      final created = (await listings.createListing(
        idempotencyKey:
            'qa-trusted-optimized-${DateTime.now().microsecondsSinceEpoch}',
        createCarRequest: _request(
          phone: phone,
          uploaded: uploaded,
          dataset: dataset,
          mileageOverride: 140000,
        ),
      )).data;
      expect(created?.id, isNotNull);
      final listingId = created!.id!;
      print('QA_TRUSTED_OPTIMIZED_LISTING_ID=$listingId');

      CarResponse? current;
      for (var attempt = 0; attempt < 60; attempt++) {
        current = (await listings.listingForEditing(id: listingId)).data;
        if (current?.status?.value == 'ACTIVE' ||
            current?.status?.value == 'REJECTED') {
          break;
        }
        await Future<void>.delayed(const Duration(seconds: 2));
      }
      print('QA_TRUSTED_OPTIMIZED_STATUS=${current?.status?.value}');
      expect(current?.status?.value, 'ACTIVE');

      // Watermark/storage optimization is asynchronous and can finish just after moderation.
      await Future<void>.delayed(const Duration(seconds: 5));
      current = (await listings.listingForEditing(id: listingId)).data;
      final images =
          current?.media
              ?.where((item) => item.mediaType?.value == 'IMAGE')
              .toList() ??
          const [];
      expect(images, hasLength(uploaded.length));
      for (final image in images) {
        final response = await uploadDio.get<List<int>>(
          image.url!,
          options: Options(responseType: ResponseType.bytes),
        );
        final bytes = Uint8List.fromList(response.data!);
        final codec = await ui.instantiateImageCodec(bytes);
        final frame = await codec.getNextFrame();
        final width = frame.image.width;
        final height = frame.image.height;
        frame.image.dispose();
        codec.dispose();
        print(
          'QA_OPTIMIZED_IMAGE=${image.url} bytes=${bytes.length} dimensions=${width}x$height',
        );
        expect(bytes.length, lessThanOrEqualTo(250 * 1024));
        expect(width, lessThanOrEqualTo(1024));
        expect(height, lessThanOrEqualTo(1024));
        expect(image.width, width);
        expect(image.height, height);
      }

      // A platform-watermarked object is allowed only when it remains attached to the
      // listing that earned that provenance. Reusing the same URLs in a fresh listing must
      // be treated as user-supplied watermarked media, even for a trusted seller.
      final copied = (await listings.createListing(
        idempotencyKey:
            'qa-watermark-copy-${DateTime.now().microsecondsSinceEpoch}',
        createCarRequest: _request(
          phone: phone,
          uploaded: uploaded,
          dataset: dataset,
        ),
      )).data;
      expect(copied?.id, isNotNull);
      final copiedId = copied!.id!;
      addTearDown(() => listings.deleteListing(id: copiedId));
      print('QA_WATERMARK_COPY_LISTING_ID=$copiedId');
      CarResponse? copiedCurrent;
      for (var attempt = 0; attempt < 60; attempt++) {
        copiedCurrent = (await listings.listingForEditing(id: copiedId)).data;
        if (copiedCurrent?.status?.value == 'ACTIVE' ||
            copiedCurrent?.status?.value == 'REJECTED' ||
            (attempt >= 5 &&
                copiedCurrent?.status?.value == 'PENDING_REVIEW')) {
          break;
        }
        await Future<void>.delayed(const Duration(seconds: 2));
      }
      print('QA_WATERMARK_COPY_STATUS=${copiedCurrent?.status?.value}');
      print('QA_WATERMARK_COPY_REASON=${copiedCurrent?.rejectionReason}');
      expect(copiedCurrent?.status?.value, isNot('ACTIVE'));

      if (deleteAfterTest) {
        if (cleanupDelaySeconds > 0) {
          print('QA_CLEANUP_DELAY_SECONDS=$cleanupDelaySeconds');
          await Future<void>.delayed(Duration(seconds: cleanupDelaySeconds));
        }
        await listings.deleteListing(id: listingId);
        print('QA_DELETED_LISTING_ID=$listingId');
      }
    },
    timeout: const Timeout(Duration(minutes: 8)),
  );
}

CreateCarRequest _request({
  required String phone,
  required List<UploadedListingMedia> uploaded,
  required String dataset,
  int? mileageOverride,
}) {
  final isBmw = dataset == 'bmw-320d-2019';
  final isMercedes = dataset == 'mercedes-c200-w206';
  final isAudi = dataset == 'audi-a4-2020-long';
  return CreateCarRequest(
    make: isAudi
        ? 'Audi'
        : (isMercedes ? 'Mercedes-Benz' : (isBmw ? 'BMW' : 'Toyota')),
    model: isAudi
        ? 'A4'
        : (isMercedes ? 'C 200' : (isBmw ? '3 Series' : 'Corolla')),
    year: isAudi ? 2020 : (isMercedes ? 2021 : (isBmw ? 2019 : 2022)),
    price: isAudi ? 34900 : (isMercedes ? 65000 : (isBmw ? 48500 : 32900)),
    priceCurrency: CreateCarRequestPriceCurrencyEnum.AZN,
    mileage:
        mileageOverride ??
        (isAudi ? 71880 : (isMercedes ? 35000 : (isBmw ? 89000 : 42000))),
    mileageUnit: CreateCarRequestMileageUnitEnum.km,
    color: isAudi ? 'Göy' : (isMercedes ? 'Ağ' : (isBmw ? 'Boz' : 'Ağ')),
    fuelType: isBmw
        ? CreateCarRequestFuelTypeEnum.DIESEL
        : CreateCarRequestFuelTypeEnum.GASOLINE,
    transmission: CreateCarRequestTransmissionEnum.AUTOMATIC,
    condition: CreateCarRequestConditionEnum.USED,
    bodyType: 'Sedan',
    engineSize: isAudi ? 2000 : (isMercedes ? 1500 : (isBmw ? 2000 : 1800)),
    horsepower: isAudi ? 248 : (isMercedes ? 204 : (isBmw ? 190 : 139)),
    drivetrain: isAudi ? 'Tam' : (isMercedes ? 'Arxa' : (isBmw ? 'Tam' : 'Ön')),
    description:
        'Avtomobil şəxsi istifadə üçün alınıb, vaxtında qulluq olunub və yaxşı vəziyyətdədir.',
    location: 'Bakı',
    country: 'AZ',
    contactName: 'Trusted Mobile QA',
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
}
