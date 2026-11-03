import 'package:dio/dio.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_asset.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_uploader.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_media_controller.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_media_failure_text.dart';

/// MEDIA-MOB-020: every server code a listing upload can answer with gets web's words.
void main() {
  late AppLocalizations az;

  setUpAll(() async {
    az = await AppLocalizations.delegate.load(const Locale('az'));
  });

  DioException refused(int status, Map<String, Object?> body) {
    final options = RequestOptions(path: '/api/mobile/v1/media/photos');
    return DioException(
      requestOptions: options,
      type: DioExceptionType.badResponse,
      response: Response(
        requestOptions: options,
        statusCode: status,
        data: body,
      ),
    );
  }

  test('each listing media code has its own text, as on web', () {
    final expected = {
      'media.unsupported_type': 'Dəstəklənməyən fayl formatı',
      'media.image_too_large': 'Şəkil çox böyükdür (maks. 10 MB)',
      'media.video_too_large': 'Video çox böyükdür (maks. 200 MB)',
      'media.image_blurry': 'Şəkil çox bulanıqdır — daha aydın şəkil yükləyin',
      'media.image_framed': 'Çərçivəli və ya bəzəkli şəkillər qəbul edilmir',
      'media.image_screenshot': 'Skrinşot və ekran şəkilləri qəbul edilmir',
      'media.decode_failed':
          'Fayl oxuna bilmədi — zədəli ola bilər. Başqa fayl sınayın.',
      'media.storage_read_failed':
          'Fayl yoxlanıla bilmədi. Bir az sonra yenidən cəhd edin.',
      'media.probe_failed':
          'Faylın keyfiyyəti yoxlanıla bilmədi. Başqa fayl sınayın.',
      'media.not_found': 'Media tapılmadı',
      'media.video_duration': az.listingMediaDurationError,
      'media.video_trim_required': az.listingMediaTrimFailed,
      'media.video_trim_invalid': az.listingMediaTrimFailed,
      'media.video_trim_failed': az.listingMediaTrimFailed,
      'media.presign_rate_limit': az.listingMediaErrorRateLimit,
      'media.draft_rate_limit': az.listingMediaErrorRateLimit,
      'network.unavailable':
          'İnternet bağlantısı kəsildi. Bağlantınızı yoxlayıb yenidən cəhd edin.',
    };
    expected.forEach((code, text) {
      expect(
        listingMediaFailureText(az, ListingMediaFailure(code: code)),
        text,
        reason: code,
      );
    });
  });

  test('no failure, or an unknown code, is the general line', () {
    expect(listingMediaFailureText(az, null), az.listingMediaFailed);
    expect(
      listingMediaFailureText(
        az,
        const ListingMediaFailure(code: 'unexpected'),
      ),
      az.listingMediaFailed,
    );
  });

  test('the code and params are read from the server answer', () {
    final failure = ListingMediaFailure.from(
      refused(400, {
        'status': 400,
        'code': 'media.image_dimensions',
        'params': {'width': 500, 'height': 375, 'min': 640, 'max': 10000},
      }),
    );
    expect(failure.code, 'media.image_dimensions');
    expect(failure.params, {
      'width': 500,
      'height': 375,
      'min': 640,
      'max': 10000,
    });
  });

  test(
    'a dropped connection is a network failure, anything else unexpected',
    () {
      final options = RequestOptions(path: '/x');
      expect(
        ListingMediaFailure.from(
          DioException(
            requestOptions: options,
            type: DioExceptionType.connectionError,
          ),
        ).code,
        'network.unavailable',
      );
      expect(
        ListingMediaFailure.from(const FormatException('bad')).code,
        'unexpected',
      );
    },
  );

  group('controller', () {
    const asset = ListingMediaAsset(
      localId: '1',
      path: '/tmp/1.jpg',
      filename: '1.jpg',
      contentType: 'image/jpeg',
      sizeBytes: 1024,
      type: ListingMediaType.image,
    );

    test('a refused upload keeps its reason; a retry clears it', () async {
      final uploader = _ScriptedUploader([
        refused(400, {'code': 'media.image_blurry'}),
        null,
      ]);
      final controller = ListingMediaController(uploader)..add(asset);

      await controller.upload('1');
      expect(controller.items.single.status, ListingMediaUploadStatus.failed);
      expect(controller.items.single.failure?.code, 'media.image_blurry');

      await controller.upload('1');
      expect(controller.items.single.status, ListingMediaUploadStatus.uploaded);
      expect(controller.items.single.failure, isNull);
    });

    test('a cancelled upload carries no reason', () async {
      final uploader = _ScriptedUploader([], cancelFirst: true);
      final controller = ListingMediaController(uploader)..add(asset);
      final upload = controller.upload('1');
      controller.cancel('1');
      await upload;
      expect(
        controller.items.single.status,
        ListingMediaUploadStatus.cancelled,
      );
      expect(controller.items.single.failure, isNull);
    });
  });
}

/// Throws the scripted errors in order; null means succeed.
final class _ScriptedUploader implements ListingMediaUploader {
  _ScriptedUploader(this.script, {this.cancelFirst = false});
  final List<Object?> script;
  final bool cancelFirst;
  var _call = 0;

  @override
  Future<UploadedListingMedia> upload(
    ListingMediaAsset asset, {
    required void Function(double progress) onProgress,
    required ListingUploadCancellation cancellation,
  }) async {
    if (cancelFirst) {
      await Future<void>.delayed(Duration.zero);
      throw StateError('cancelled');
    }
    final step = script[_call++];
    if (step != null) throw step;
    return const UploadedListingMedia(publicUrl: 'https://media.example/1.jpg');
  }

  @override
  Future<void> discard(String publicUrl) async {}

  @override
  Future<bool> isStored(String publicUrl) async => true;
}
