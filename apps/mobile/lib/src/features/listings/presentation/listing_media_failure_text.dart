import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_media_controller.dart';

/// The reason a listing photo/video upload failed, in the same words web shows
/// (packages/shared errorMessages.ts). A code with no text of its own — or no code —
/// falls back to the general "upload failed" line.
String listingMediaFailureText(
  AppLocalizations l10n,
  ListingMediaFailure? failure,
) {
  final params = failure?.params ?? const {};
  String param(String key) => '${params[key] ?? '?'}';
  return switch (failure?.code) {
    'media.unsupported_type' => l10n.listingMediaErrorUnsupportedType,
    'media.image_too_large' => l10n.listingMediaErrorImageTooLarge,
    'media.video_too_large' => l10n.listingMediaErrorVideoTooLarge,
    'media.image_dimensions' => l10n.listingMediaErrorImageDimensions(
      param('width'),
      param('height'),
      param('min'),
      param('max'),
    ),
    'media.image_blurry' => l10n.listingMediaErrorImageBlurry,
    'media.image_framed' => l10n.listingMediaErrorImageFramed,
    'media.image_screenshot' => l10n.listingMediaErrorImageScreenshot,
    'media.decode_failed' => l10n.listingMediaErrorDecodeFailed,
    'media.storage_read_failed' => l10n.listingMediaErrorStorageReadFailed,
    'media.probe_failed' => l10n.listingMediaErrorProbeFailed,
    'media.not_found' => l10n.listingMediaErrorNotFound,
    'media.video_duration' => l10n.listingMediaDurationError,
    'media.video_trim_required' ||
    'media.video_trim_invalid' ||
    'media.video_trim_failed' => l10n.listingMediaTrimFailed,
    'media.presign_rate_limit' ||
    'media.draft_rate_limit' => l10n.listingMediaErrorRateLimit,
    'network.unavailable' => l10n.listingMediaErrorNetwork,
    _ => l10n.listingMediaFailed,
  };
}
