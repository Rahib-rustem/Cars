import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/core/media/dealer_image_file.dart';

/// Logo/cover: the type from the bytes, and every media refusal shown with its own reason
/// (docs/flows/media/CASES.md MEDIA-MOB-03x) instead of the screen's general error.
void main() {
  test('sniff: JPEG, PNG, WebP by their bytes; anything else → null', () {
    expect(sniffImageContentType([0xFF, 0xD8, 0xFF, 0xE0]), 'image/jpeg');
    expect(
      sniffImageContentType([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]),
      'image/png',
    );
    expect(
      sniffImageContentType([
        ...'RIFF'.codeUnits,
        0,
        0,
        0,
        0,
        ...'WEBP'.codeUnits,
      ]),
      'image/webp',
    );
    expect(sniffImageContentType('%PDF-1.7'.codeUnits), isNull);
    expect(
      sniffImageContentType([
        ...'RIFF'.codeUnits,
        0,
        0,
        0,
        0,
        ...'AVI '.codeUnits,
      ]),
      isNull,
    );
    expect(sniffImageContentType(const []), isNull);
  });

  for (final locale in const ['az', 'en', 'ru']) {
    test(
      '$locale: every media code has its own message; other codes fall through',
      () {
        final l10n = lookupAppLocalizations(Locale(locale));
        const codes = [
          'media.image_too_large',
          'media.unsupported_type',
          'media.decode_failed',
          'media.image_dimensions',
          'media.cover_dimensions',
          'media.cover_ratio',
          'media.duplicate_image',
        ];
        final messages = codes
            .map((c) => dealerImageErrorMessage(l10n, c))
            .toList();
        expect(messages, everyElement(isNotNull));
        expect(
          messages.toSet(),
          hasLength(codes.length),
          reason: 'each reason reads differently',
        );
        expect(dealerImageErrorMessage(l10n, 'network.unavailable'), isNull);
      },
    );
  }

  // the same numbers as the server and web (UPLOAD-INVENTORY INV-010) — before 2026-10-31 the app
  // sent every logo/cover and only the server's answer told the dealer it was too small
  test('logo: short edge ≥ 120, ≤ 10000 per edge, ≤ 40 MP', () {
    expect(logoSizeRefusal(120, 120), isNull);
    expect(logoSizeRefusal(1200, 120), isNull);
    expect(logoSizeRefusal(119, 400), 'media.image_dimensions');
    expect(logoSizeRefusal(10001, 500), 'media.image_dimensions');
    expect(logoSizeRefusal(8000, 5001), 'media.image_dimensions');
  });

  test(
    'cover: ≥ 1010×323, the 2020:646 banner ± 5 %, either way round (EXIF turn)',
    () {
      for (final (w, h) in const [
        (1010, 323),
        (2020, 646),
        (2216, 709),
        (2120, 646),
        (1924, 646),
        (646, 2020),
      ]) {
        expect(coverSizeRefusal(w, h), isNull, reason: '$w×$h');
      }
      expect(coverSizeRefusal(1009, 323), 'media.cover_dimensions');
      expect(coverSizeRefusal(1010, 322), 'media.cover_dimensions');
      expect(coverSizeRefusal(10001, 3200), 'media.cover_dimensions');
      for (final (w, h) in const [
        (1508, 401),
        (2020, 1000),
        (3000, 646),
        (1010, 1010),
      ]) {
        expect(coverSizeRefusal(w, h), 'media.cover_ratio', reason: '$w×$h');
      }
    },
  );
}
