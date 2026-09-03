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
    this.address,
    this.website,
    this.notes,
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
  final String? address;
  final String? website;
  final String? notes;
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
    this.address = '',
    this.makes = const [],
    this.officialRequested = false,
    this.whatsapp = '',
  });

  final String applicantName;
  final String companyName;
  final String tagline;
  final String taxId;
  final String address;
  final List<String> makes;
  final bool officialRequested;
  final String whatsapp;

  bool get isValid =>
      applicantName.trim().isNotEmpty &&
      companyName.trim().isNotEmpty &&
      (whatsapp.trim().isEmpty || normalizeAzPhone(whatsapp).isNotEmpty) &&
      (!officialRequested || makes.isNotEmpty);
}
