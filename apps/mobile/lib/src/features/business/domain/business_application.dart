import 'package:avtoline_mobile/src/core/phone/az_phone.dart';

enum BusinessApplicationStatus { pending, approved, rejected }

/// An applicant's Avtosalon application and its review state — mirrors
/// `BusinessApplicationResponse` on web. Every business is an Avtosalon; the
/// Diler / Distributor distinction is the "Rəsmi nümayəndə" checkbox
/// (`officialRequested`), not a separate business type.
final class BusinessApplication {
  const BusinessApplication({
    required this.companyName,
    required this.status,
    this.tagline,
    this.taxId,
    this.businessRegNo,
    this.phone,
    this.address,
    this.addresses,
    this.city,
    this.website,
    this.notes,
    this.workingHours,
    this.logoUrl,
    this.coverPhotoUrls,
    this.contactEmail,
    this.offersFinancing = false,
    this.offersTradeIn = false,
    this.offersWarranty = false,
    this.offersTestDrive = false,
    this.makes = const [],
    this.officialRequested = false,
    this.whatsapp,
    this.reviewNote,
    this.reviewedAt,
    this.createdAt,
  });

  final String companyName;
  final BusinessApplicationStatus status;
  final String? tagline;
  final String? taxId;
  final String? businessRegNo;

  /// Public salon contact number (buyer-facing) — not the applicant's account phone.
  final String? phone;

  /// First of [addresses] — kept for older readers; [addresses] is the source of truth.
  final String? address;
  final List<String>? addresses;
  final String? city;
  final String? website;
  final String? notes;
  final String? workingHours;
  final String? logoUrl;
  final List<String>? coverPhotoUrls;

  /// Public salon email (buyer-facing) — not the applicant's account email.
  final String? contactEmail;
  final bool offersFinancing;
  final bool offersTradeIn;
  final bool offersWarranty;
  final bool offersTestDrive;
  final List<String> makes;
  final bool officialRequested;
  final String? whatsapp;
  final String? reviewNote;
  final DateTime? reviewedAt;
  final DateTime? createdAt;
}

/// What the applicant fills in and submits. The applicant name is written to
/// the account on submit; the phone comes from the account (OTP).
final class BusinessApplicationDraft {
  const BusinessApplicationDraft({
    required this.applicantName,
    required this.companyName,
    this.tagline = '',
    this.taxId = '',
    this.phone = '',
    this.address = '',
    this.addresses = const [],
    this.city = '',
    this.website = '',
    this.contactEmail = '',
    this.workingHours = '',
    this.about = '',
    this.logoUrl,
    this.coverPhotoUrls = const [],
    this.offersFinancing = false,
    this.offersTradeIn = false,
    this.offersWarranty = false,
    this.offersTestDrive = false,
    this.makes = const [],
    this.officialRequested = false,
    this.whatsapp = '',
  });

  final String applicantName;
  final String companyName;
  final String tagline;

  /// No longer collected on the form (VÖEN — separate verified-trust flow) —
  /// stays here, always empty, only so an older saved draft round-trips.
  final String taxId;

  /// Public salon contact number (buyer-facing) — not the applicant's account phone.
  final String phone;

  /// First of [addresses] — kept only as a fallback if [addresses] is empty.
  final String address;
  final List<String> addresses;
  final String city;
  final String website;

  /// Public salon email (buyer-facing) — not the applicant's account email.
  final String contactEmail;
  final String workingHours;
  final String about;
  final String? logoUrl;
  final List<String> coverPhotoUrls;
  final bool offersFinancing;
  final bool offersTradeIn;
  final bool offersWarranty;
  final bool offersTestDrive;
  final List<String> makes;
  final bool officialRequested;
  final String whatsapp;

  bool get isValid =>
      applicantName.trim().isNotEmpty &&
      companyName.trim().isNotEmpty &&
      (phone.trim().isEmpty || normalizeAzPhone(phone).isNotEmpty) &&
      (whatsapp.trim().isEmpty || normalizeAzPhone(whatsapp).isNotEmpty) &&
      (!officialRequested || makes.isNotEmpty);

  /// Same optional-but-must-be-valid-if-present rule as the salon profile's
  /// `hasValidEmail` — an empty email is fine, a malformed one isn't.
  bool get hasValidEmail {
    final value = contactEmail.trim();
    if (value.isEmpty) return true;
    return RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$').hasMatch(value);
  }
}
