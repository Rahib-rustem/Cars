import 'package:avtoline_mobile/src/features/listings/domain/az_phone.dart';

final class ListingContactDetails {
  const ListingContactDetails({
    this.colorId,
    this.colorName,
    this.contactName = '',
    this.contactPhone = '',
    this.contactEmail = '',
    this.location = '',
    this.description = '',
  });

  static final _emailPattern = RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$');

  final String? colorId;
  final String? colorName;
  final String contactName;
  final String contactPhone;
  final String contactEmail;
  final String location;
  final String description;

  /// Color isn't part of this check — it's answered in its own "Görünüş"
  /// card earlier in the flow (see
  /// [ListingFormController.canContinueAppearanceStep]), not alongside
  /// name/phone/email here.
  ///
  /// The phone check goes through [normalizeAzPhone] rather than matching
  /// [contactPhone] against a strict `+994XXXXXXXXX` pattern directly:
  /// the field stores whatever the user actually typed (spaces, a
  /// leading 0, with or without +994 — see [listing_contact_section]'s
  /// onChanged), and normalizing here is what makes any of those forms
  /// actually validate instead of getting stuck invalid forever with no
  /// visible reason.
  bool get isValid =>
      contactName.trim().isNotEmpty &&
      contactName.trim().length <= 120 &&
      normalizeAzPhone(contactPhone).isNotEmpty &&
      contactEmail.trim().length <= 255 &&
      (contactEmail.trim().isEmpty ||
          _emailPattern.hasMatch(contactEmail.trim())) &&
      description.length <= 4000;

  ListingContactDetails copyWith({
    String? colorId,
    String? colorName,
    String? contactName,
    String? contactPhone,
    String? contactEmail,
    String? location,
    String? description,
    bool clearColor = false,
  }) => ListingContactDetails(
    colorId: clearColor ? null : colorId ?? this.colorId,
    colorName: clearColor ? null : colorName ?? this.colorName,
    contactName: contactName ?? this.contactName,
    contactPhone: contactPhone ?? this.contactPhone,
    contactEmail: contactEmail ?? this.contactEmail,
    location: location ?? this.location,
    description: description ?? this.description,
  );

  Map<String, Object?> toJson() => {
    'colorId': colorId,
    'colorName': colorName,
    'contactName': contactName,
    'contactPhone': contactPhone,
    'contactEmail': contactEmail,
    'location': location,
    'description': description,
  };

  factory ListingContactDetails.fromJson(Map<String, Object?> json) =>
      ListingContactDetails(
        colorId: json['colorId'] as String?,
        colorName: json['colorName'] as String?,
        contactName: json['contactName'] as String? ?? '',
        contactPhone: json['contactPhone'] as String? ?? '',
        contactEmail: json['contactEmail'] as String? ?? '',
        location: json['location'] as String? ?? '',
        description: json['description'] as String? ?? '',
      );
}
