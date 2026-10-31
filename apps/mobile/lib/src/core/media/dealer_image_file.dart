import 'dart:io';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';

/// A dealer logo or cover is at most this big — the server's ListingMediaLimits.MAX_IMAGE_BYTES.
const maxDealerImageBytes = 10 * 1024 * 1024;

/// The image type from the file's own first bytes (never its name): JPEG, PNG or WebP, else null.
String? sniffImageContentType(List<int> header) {
  if (header.length >= 3 &&
      header[0] == 0xFF &&
      header[1] == 0xD8 &&
      header[2] == 0xFF) {
    return 'image/jpeg';
  }
  if (header.length >= 8 &&
      header[0] == 0x89 &&
      header[1] == 0x50 &&
      header[2] == 0x4E &&
      header[3] == 0x47) {
    return 'image/png';
  }
  if (header.length >= 12 &&
      String.fromCharCodes(header.sublist(0, 4)) == 'RIFF' &&
      String.fromCharCodes(header.sublist(8, 12)) == 'WEBP') {
    return 'image/webp';
  }
  return null;
}

/// What the app can tell about a picked logo/cover before any request: an empty, oversized or
/// non-image file answers at once with the server's own error code. Size, ratio and the rest are
/// the server's call (its code is shown as the reason).
sealed class DealerImageCheck {
  const DealerImageCheck();
}

final class DealerImageOk extends DealerImageCheck {
  const DealerImageOk(this.contentType, this.sizeBytes);

  final String contentType;
  final int sizeBytes;
}

final class DealerImageRefused extends DealerImageCheck {
  const DealerImageRefused(this.code);

  final String code;
}

Future<DealerImageCheck> checkDealerImageFile(File file) async {
  final size = await file.length();
  if (size == 0) return const DealerImageRefused('media.decode_failed');
  if (size > maxDealerImageBytes) {
    return const DealerImageRefused('media.image_too_large');
  }
  final header = await file
      .openRead(0, 12)
      .fold<List<int>>(<int>[], (bytes, chunk) => bytes..addAll(chunk));
  final type = sniffImageContentType(header);
  if (type == null) return const DealerImageRefused('media.unsupported_type');
  return DealerImageOk(type, size);
}

/// The reason a logo/cover was refused — by this app's own check or by the server's code — or
/// null when the code is not a media one (the screen then shows its general message).
String? dealerImageErrorMessage(AppLocalizations l10n, String code) =>
    switch (code) {
      'media.image_too_large' => l10n.mediaImageTooLargeError,
      'media.unsupported_type' => l10n.mediaUnsupportedTypeError,
      'media.decode_failed' => l10n.mediaDecodeFailedError,
      'media.image_dimensions' => l10n.mediaLogoDimensionsError,
      'media.cover_dimensions' => l10n.mediaCoverDimensionsError,
      'media.cover_ratio' => l10n.mediaCoverRatioError,
      'media.duplicate_image' => l10n.mediaDuplicateImageError,
      _ => null,
    };
