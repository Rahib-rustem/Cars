import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';

/// Why sending a listing (create or edit) failed, in the same words web shows
/// (packages/shared errorMessages.ts). Before 2026-11-28 every failure — a
/// quota, a duplicate, a blocked salon — read the same "check your data and
/// internet connection" line (FLOW §9 #19). A code with no text of its own —
/// or no failure at all — falls back to that general line.
String listingSubmitFailureText(AppLocalizations l10n, AppFailure? failure) {
  return switch (failure?.code) {
    'listing.create_rate_limit' => l10n.listingSubmitErrorRateLimit,
    'listing.pending_limit' => l10n.listingSubmitErrorPendingLimit,
    'listing.duplicate' => l10n.listingSubmitErrorDuplicate,
    'auth.account_disabled' => l10n.listingSubmitErrorAccountDisabled,
    'dealer.disabled' => l10n.listingSubmitErrorDealerDisabled,
    'dealer.permission_denied' => l10n.listingSubmitErrorDealerPermission,
    'listing.order_not_authorized' => l10n.listingSubmitErrorOrderNotAuthorized,
    'listing.order_disabled' => l10n.listingSubmitErrorOrderDisabled,
    'listing.order_min_photos' => l10n.listingSubmitErrorOrderMinPhotos,
    'listing.new_condition_conflict' =>
      l10n.listingSubmitErrorNewConditionConflict,
    'validation.name_profane' => l10n.listingSubmitErrorNameProfane,
    'listing.not_owned' => l10n.listingSubmitErrorNotOwned,
    'media.not_authorized' => l10n.listingSubmitErrorMediaNotAuthorized,
    'validation.failed' => l10n.listingSubmitErrorInvalid,
    'network.unavailable' => l10n.listingSubmitErrorNetwork,
    'auth.unauthorized' => l10n.listingSubmitErrorSessionExpired,
    _ => l10n.listingSubmitError,
  };
}
