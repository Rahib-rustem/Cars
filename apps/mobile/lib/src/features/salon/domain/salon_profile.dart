import 'package:avtoline_mobile/src/features/business/domain/business_application.dart';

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
    this.logoUrl,
    this.coverPhotoUrls = const [],
    this.website,
    this.addresses = const [],
    this.city,
    this.phone,
    this.email,
    this.whatsapp,
    this.workingHours,
    this.offersFinancing = false,
    this.offersTradeIn = false,
    this.offersWarranty = false,
    this.offersTestDrive = false,
  });

  final String? companyName;
  final String? description;
  final String? logoUrl;
  final List<String> coverPhotoUrls;
  final String? website;
  final List<String> addresses;
  final String? city;
  final String? phone;
  final String? email;
  final String? whatsapp;
  final String? workingHours;
  final bool offersFinancing;
  final bool offersTradeIn;
  final bool offersWarranty;
  final bool offersTestDrive;

  /// Same completeness gate as `DealerSalonResponse.isProfileComplete` on
  /// the backend — phone/whatsapp are deliberately NOT required (the
  /// backend falls back to the dealer's account login phone for a public
  /// profile's contact number).
  bool get isComplete =>
      _hasText(companyName) &&
      addresses.isNotEmpty &&
      _hasText(city) &&
      _hasText(workingHours) &&
      _hasText(description) &&
      _hasText(logoUrl) &&
      coverPhotoUrls.isNotEmpty;

  SalonProfile copyWith({
    String? companyName,
    String? description,
    String? logoUrl,
    bool clearLogo = false,
    List<String>? coverPhotoUrls,
    String? website,
    List<String>? addresses,
    String? city,
    String? phone,
    String? email,
    String? whatsapp,
    String? workingHours,
    bool? offersFinancing,
    bool? offersTradeIn,
    bool? offersWarranty,
    bool? offersTestDrive,
  }) => SalonProfile(
    companyName: companyName ?? this.companyName,
    description: description ?? this.description,
    logoUrl: clearLogo ? null : (logoUrl ?? this.logoUrl),
    coverPhotoUrls: coverPhotoUrls ?? this.coverPhotoUrls,
    website: website ?? this.website,
    addresses: addresses ?? this.addresses,
    city: city ?? this.city,
    phone: phone ?? this.phone,
    email: email ?? this.email,
    whatsapp: whatsapp ?? this.whatsapp,
    workingHours: workingHours ?? this.workingHours,
    offersFinancing: offersFinancing ?? this.offersFinancing,
    offersTradeIn: offersTradeIn ?? this.offersTradeIn,
    offersWarranty: offersWarranty ?? this.offersWarranty,
    offersTestDrive: offersTestDrive ?? this.offersTestDrive,
  );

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
    required this.businessType,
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
  final BusinessType businessType;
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
