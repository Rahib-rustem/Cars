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
    this.companyName,

    this.description,

    this.tagline,

    this.logoUrl,

    this.coverPhotoUrl,

    this.coverPhotoUrls,

    this.website,

    this.address,

    this.addresses,

    this.city,

    this.phone,

    this.email,

    this.whatsapp,

    this.workingHours,

    this.offersFinancing,

    this.offersTradeIn,

    this.offersWarranty,

    this.offersTestDrive,

    this.businessRegNo,

    this.taxId,

    this.documents,
  });

  @JsonKey(name: r'companyName', required: false, includeIfNull: false)
  final String? companyName;

  @JsonKey(name: r'description', required: false, includeIfNull: false)
  final String? description;

  @JsonKey(name: r'tagline', required: false, includeIfNull: false)
  final String? tagline;

  @JsonKey(name: r'logoUrl', required: false, includeIfNull: false)
  final String? logoUrl;

  @JsonKey(name: r'coverPhotoUrl', required: false, includeIfNull: false)
  final String? coverPhotoUrl;

  @JsonKey(name: r'coverPhotoUrls', required: false, includeIfNull: false)
  final List<String>? coverPhotoUrls;

  @JsonKey(name: r'website', required: false, includeIfNull: false)
  final String? website;

  @JsonKey(name: r'address', required: false, includeIfNull: false)
  final String? address;

  @JsonKey(name: r'addresses', required: false, includeIfNull: false)
  final List<String>? addresses;

  @JsonKey(name: r'city', required: false, includeIfNull: false)
  final String? city;

  @JsonKey(name: r'phone', required: false, includeIfNull: false)
  final String? phone;

  @JsonKey(name: r'email', required: false, includeIfNull: false)
  final String? email;

  @JsonKey(name: r'whatsapp', required: false, includeIfNull: false)
  final String? whatsapp;

  @JsonKey(name: r'workingHours', required: false, includeIfNull: false)
  final String? workingHours;

  @JsonKey(name: r'offersFinancing', required: false, includeIfNull: false)
  final bool? offersFinancing;

  @JsonKey(name: r'offersTradeIn', required: false, includeIfNull: false)
  final bool? offersTradeIn;

  @JsonKey(name: r'offersWarranty', required: false, includeIfNull: false)
  final bool? offersWarranty;

  @JsonKey(name: r'offersTestDrive', required: false, includeIfNull: false)
  final bool? offersTestDrive;

  @JsonKey(name: r'businessRegNo', required: false, includeIfNull: false)
  final String? businessRegNo;

  @JsonKey(name: r'taxId', required: false, includeIfNull: false)
  final String? taxId;

  @JsonKey(name: r'documents', required: false, includeIfNull: false)
  final List<String>? documents;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is SalonProfileRequest &&
          other.companyName == companyName &&
          other.description == description &&
          other.tagline == tagline &&
          other.logoUrl == logoUrl &&
          other.coverPhotoUrl == coverPhotoUrl &&
          other.coverPhotoUrls == coverPhotoUrls &&
          other.website == website &&
          other.address == address &&
          other.addresses == addresses &&
          other.city == city &&
          other.phone == phone &&
          other.email == email &&
          other.whatsapp == whatsapp &&
          other.workingHours == workingHours &&
          other.offersFinancing == offersFinancing &&
          other.offersTradeIn == offersTradeIn &&
          other.offersWarranty == offersWarranty &&
          other.offersTestDrive == offersTestDrive &&
          other.businessRegNo == businessRegNo &&
          other.taxId == taxId &&
          other.documents == documents;

  @override
  int get hashCode =>
      companyName.hashCode +
      description.hashCode +
      tagline.hashCode +
      logoUrl.hashCode +
      coverPhotoUrl.hashCode +
      coverPhotoUrls.hashCode +
      website.hashCode +
      address.hashCode +
      addresses.hashCode +
      city.hashCode +
      phone.hashCode +
      email.hashCode +
      whatsapp.hashCode +
      workingHours.hashCode +
      offersFinancing.hashCode +
      offersTradeIn.hashCode +
      offersWarranty.hashCode +
      offersTestDrive.hashCode +
      businessRegNo.hashCode +
      taxId.hashCode +
      documents.hashCode;

  factory SalonProfileRequest.fromJson(Map<String, dynamic> json) =>
      _$SalonProfileRequestFromJson(json);

  Map<String, dynamic> toJson() => _$SalonProfileRequestToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
