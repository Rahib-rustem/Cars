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

  static final _phonePattern = RegExp(r'^\+994\d{9}$');
  static final _emailPattern = RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$');

  final String? colorId;
  final String? colorName;
  final String contactName;
  final String contactPhone;
  final String contactEmail;
  final String location;
  final String description;

  bool get isValid =>
      colorName?.trim().isNotEmpty == true &&
      contactName.trim().isNotEmpty &&
      contactName.trim().length <= 120 &&
      _phonePattern.hasMatch(contactPhone.trim()) &&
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
  }) => ListingContactDetails(
    colorId: colorId ?? this.colorId,
    colorName: colorName ?? this.colorName,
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
