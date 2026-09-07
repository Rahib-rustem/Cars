//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'salon_profile_request.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class SalonProfileRequest {
  /// Returns a new [SalonProfileRequest] instance.
  SalonProfileRequest({
    this.address,

    this.addresses,

    this.businessRegNo,

    this.city,

    this.companyName,

    this.coverPhotoUrl,

    this.coverPhotoUrls,

    this.description,

    this.documents,

    this.email,

    this.logoUrl,

    this.offersFinancing,

    this.offersTestDrive,

    this.offersTradeIn,

    this.offersWarranty,

    this.phone,

    this.tagline,

    this.taxId,

    this.website,

    this.whatsapp,

    this.workingHours,
  });

  @JsonKey(name: r'address', required: false, includeIfNull: false)
  final String? address;

  @JsonKey(name: r'addresses', required: false, includeIfNull: false)
  final List<String>? addresses;

  @JsonKey(name: r'businessRegNo', required: false, includeIfNull: false)
  final String? businessRegNo;

  @JsonKey(name: r'city', required: false, includeIfNull: false)
  final String? city;

  @JsonKey(name: r'companyName', required: false, includeIfNull: false)
  final String? companyName;

  @JsonKey(name: r'coverPhotoUrl', required: false, includeIfNull: false)
  final String? coverPhotoUrl;

  @JsonKey(name: r'coverPhotoUrls', required: false, includeIfNull: false)
  final List<String>? coverPhotoUrls;

  @JsonKey(name: r'description', required: false, includeIfNull: false)
  final String? description;

  @JsonKey(name: r'documents', required: false, includeIfNull: false)
  final List<String>? documents;

  @JsonKey(name: r'email', required: false, includeIfNull: false)
  final String? email;

  @JsonKey(name: r'logoUrl', required: false, includeIfNull: false)
  final String? logoUrl;

  @JsonKey(name: r'offersFinancing', required: false, includeIfNull: false)
  final bool? offersFinancing;

  @JsonKey(name: r'offersTestDrive', required: false, includeIfNull: false)
  final bool? offersTestDrive;

  @JsonKey(name: r'offersTradeIn', required: false, includeIfNull: false)
  final bool? offersTradeIn;

  @JsonKey(name: r'offersWarranty', required: false, includeIfNull: false)
  final bool? offersWarranty;

  @JsonKey(name: r'phone', required: false, includeIfNull: false)
  final String? phone;

  @JsonKey(name: r'tagline', required: false, includeIfNull: false)
  final String? tagline;

  @JsonKey(name: r'taxId', required: false, includeIfNull: false)
  final String? taxId;

  @JsonKey(name: r'website', required: false, includeIfNull: false)
  final String? website;

  @JsonKey(name: r'whatsapp', required: false, includeIfNull: false)
  final String? whatsapp;

  @JsonKey(name: r'workingHours', required: false, includeIfNull: false)
  final String? workingHours;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is SalonProfileRequest &&
          other.address == address &&
          other.addresses == addresses &&
          other.businessRegNo == businessRegNo &&
          other.city == city &&
          other.companyName == companyName &&
          other.coverPhotoUrl == coverPhotoUrl &&
          other.coverPhotoUrls == coverPhotoUrls &&
          other.description == description &&
          other.documents == documents &&
          other.email == email &&
          other.logoUrl == logoUrl &&
          other.offersFinancing == offersFinancing &&
          other.offersTestDrive == offersTestDrive &&
          other.offersTradeIn == offersTradeIn &&
          other.offersWarranty == offersWarranty &&
          other.phone == phone &&
          other.tagline == tagline &&
          other.taxId == taxId &&
          other.website == website &&
          other.whatsapp == whatsapp &&
          other.workingHours == workingHours;

  @override
  int get hashCode =>
      address.hashCode +
      addresses.hashCode +
      businessRegNo.hashCode +
      city.hashCode +
      companyName.hashCode +
      coverPhotoUrl.hashCode +
      coverPhotoUrls.hashCode +
      description.hashCode +
      documents.hashCode +
      email.hashCode +
      logoUrl.hashCode +
      offersFinancing.hashCode +
      offersTestDrive.hashCode +
      offersTradeIn.hashCode +
      offersWarranty.hashCode +
      phone.hashCode +
      tagline.hashCode +
      taxId.hashCode +
      website.hashCode +
      whatsapp.hashCode +
      workingHours.hashCode;

  factory SalonProfileRequest.fromJson(Map<String, dynamic> json) =>
      _$SalonProfileRequestFromJson(json);

  Map<String, dynamic> toJson() => _$SalonProfileRequestToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
