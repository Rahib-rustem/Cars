/// Mirrors backend `SalonStatus` — see `DealerSalonService`'s state machine
/// (NONE → DRAFT → PENDING_REVIEW → READY → ACTIVE; deactivate goes
/// ACTIVE → READY, never back to DRAFT).
enum SalonStatus { none, draft, pendingReview, ready, active }

/// Mirrors backend `ProfileChangeStatus` — an orthogonal dimension tracking
/// an edit made *after* the salon is already READY/ACTIVE (re-review of a
/// change, not the original approval).
enum SalonProfileChangeStatus { none, pending, rejected }

/// Mirrors backend `DealerTier`.
enum SalonTier { tier1, tier2 }

/// The editable salon profile body — mirrors backend `SalonProfile`.
/// `address`/`coverPhotoUrl` (singular) are deliberately omitted here: both
/// web and the backend always derive them as `addresses[0]`/
/// `coverPhotoUrls[0]`, so this client only ever deals with the plural
/// lists.
final class SalonProfile {
  const SalonProfile({
    this.companyName,
    this.description,
    this.tagline,
    this.logoUrl,
    this.coverPhotoUrls = const [],
    this.website,
    this.addresses = const [],
    this.city,
    this.phone,
    this.email,
    this.whatsapp,
    this.workingHours,
    this.taxId,
    this.offersFinancing = false,
    this.offersTradeIn = false,
    this.offersWarranty = false,
    this.offersTestDrive = false,
  });

  final String? companyName;
  final String? description;
  final String? tagline;
  final String? logoUrl;
  final List<String> coverPhotoUrls;
  final String? website;
  final List<String> addresses;
  final String? city;
  final String? phone;
  final String? email;
  final String? whatsapp;
  final String? workingHours;
  final String? taxId;
  final bool offersFinancing;
  final bool offersTradeIn;
  final bool offersWarranty;
  final bool offersTestDrive;

  /// Same minimal "go live" gate as backend `requirePublishable()`
  /// (2026-09-05, replacing the old company+logo+cover check) — a name.
  /// The salon phone is optional: buyers reach the owner's sign-in phone
  /// when it is blank, and the server accepts that (2026-11-14; before, the
  /// app demanded a salon phone that web and the server did not). Logo,
  /// cover, address, hours and description fall back gracefully too.
  bool get isPublishable => _hasText(companyName);

  /// Same optional-but-must-be-valid-if-present rule as web's
  /// `isValidOptionalEmail` — an empty email is fine, a malformed one isn't.
  bool get hasValidEmail {
    final value = email?.trim() ?? '';
    if (value.isEmpty) return true;
    return RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$').hasMatch(value);
  }

  static bool _hasText(String? value) =>
      value != null && value.trim().isNotEmpty;
}

/// A dealer's salon profile and its review/activation state — mirrors
/// backend `DealerSalonResponse`.
final class DealerSalon {
  const DealerSalon({
    required this.dealerId,
    required this.status,
    required this.profileChangeStatus,
    this.profileRejectReason,
    required this.verified,
    required this.tier,
    this.slug,
    required this.published,
    this.pending,
    required this.canActivate,
    required this.canDeactivate,
    required this.canSubmit,
    required this.canEdit,
  });

  final int dealerId;
  final SalonStatus status;
  final SalonProfileChangeStatus profileChangeStatus;
  final String? profileRejectReason;
  final bool verified;
  final SalonTier tier;
  final String? slug;
  final SalonProfile published;
  final SalonProfile? pending;
  final bool canActivate;
  final bool canDeactivate;
  final bool canSubmit;
  final bool canEdit;

  /// The profile currently shown for editing — an in-flight draft when one
  /// exists, else what's already published. Same source priority as web's
  /// `SalonVerificationView` init (`salon.pending ?? salon.published`).
  SalonProfile get editable => pending ?? published;

  bool get isPendingReview =>
      status == SalonStatus.pendingReview ||
      profileChangeStatus == SalonProfileChangeStatus.pending;
}
