import 'package:avtoline_mobile/src/core/phone/az_phone.dart';

enum BusinessType { showroom, importer }

enum BusinessApplicationStatus { pending, approved, rejected }

/// An applicant's salon application and its review state — mirrors
/// `ImporterApplicationResponse` on web. Official-dealer is a checkbox on
/// the same form, not a separate business type.
final class BusinessApplication {
  const BusinessApplication({
    required this.companyName,
    required this.businessType,
    required this.status,
    this.taxId,
    this.businessRegNo,
    this.website,
    this.notes,
    this.makes = const [],
    this.officialRequested = false,
    this.operatesSalon = true,
    this.whatsapp,
    this.documents = const [],
    this.reviewNote,
    this.reviewedAt,
    this.createdAt,
  });

  final String companyName;
  final BusinessType businessType;
  final BusinessApplicationStatus status;
  final String? taxId;
  final String? businessRegNo;
  final String? website;
  final String? notes;
  final List<String> makes;
  final bool officialRequested;
  final bool operatesSalon;
  final String? whatsapp;
  final List<String> documents;
  final String? reviewNote;
  final DateTime? reviewedAt;
  final DateTime? createdAt;
}

/// What the applicant fills in and submits — name/email land on the user's
/// account (see `ImporterApplicationService.submit`), not just the
/// application record.
final class BusinessApplicationDraft {
  const BusinessApplicationDraft({
    required this.firstName,
    required this.lastName,
    required this.email,
    required this.companyName,
    required this.taxId,
    required this.notes,
    required this.businessType,
    this.businessRegNo,
    this.website,
    this.makes = const [],
    this.officialRequested = false,
    this.operatesSalon,
    this.whatsapp = '',
    this.documents = const [],
  });

  final String firstName;
  final String lastName;
  final String email;
  final String companyName;
  final String taxId;
  final String notes;
  final BusinessType businessType;
  final String? businessRegNo;
  final String? website;
  final List<String> makes;
  final bool officialRequested;
  final bool? operatesSalon;
  final String whatsapp;
  final List<String> documents;

  bool get isValid =>
      firstName.trim().isNotEmpty &&
      lastName.trim().isNotEmpty &&
      email.trim().isNotEmpty &&
      companyName.trim().isNotEmpty &&
      taxId.trim().isNotEmpty &&
      notes.trim().isNotEmpty &&
      normalizeAzPhone(whatsapp).isNotEmpty &&
      operatesSalon != null &&
      (!officialRequested || makes.isNotEmpty);
}
