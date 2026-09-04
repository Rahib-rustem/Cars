//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'business_application_request.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class BusinessApplicationRequest {
  /// Returns a new [BusinessApplicationRequest] instance.
  BusinessApplicationRequest({
    this.firstName,

    this.lastName,

    this.email,

    this.applicantName,

    required this.companyName,

    this.taxId,

    this.businessRegNo,

    this.website,

    this.tagline,

    this.notes,

    this.makes,

    this.documents,

    this.officialRequested,

    this.whatsapp,

    this.phone,

    this.addresses,

    this.city,

    this.workingHours,

    this.logoUrl,

    this.coverPhotoUrls,

    this.offersFinancing,

    this.offersTradeIn,

    this.offersWarranty,

    this.offersTestDrive,

    this.contactEmail,
  });

  @JsonKey(name: r'firstName', required: false, includeIfNull: false)
  final String? firstName;

  @JsonKey(name: r'lastName', required: false, includeIfNull: false)
  final String? lastName;

  @JsonKey(name: r'email', required: false, includeIfNull: false)
  final String? email;

  @JsonKey(name: r'applicantName', required: false, includeIfNull: false)
  final String? applicantName;

  @JsonKey(name: r'companyName', required: true, includeIfNull: false)
  final String companyName;

  @JsonKey(name: r'taxId', required: false, includeIfNull: false)
  final String? taxId;

  @JsonKey(name: r'businessRegNo', required: false, includeIfNull: false)
  final String? businessRegNo;

  @JsonKey(name: r'website', required: false, includeIfNull: false)
  final String? website;

  @JsonKey(name: r'tagline', required: false, includeIfNull: false)
  final String? tagline;

  @JsonKey(name: r'notes', required: false, includeIfNull: false)
  final String? notes;

  @JsonKey(name: r'makes', required: false, includeIfNull: false)
  final List<String>? makes;

  @JsonKey(name: r'documents', required: false, includeIfNull: false)
  final List<String>? documents;

  @JsonKey(name: r'officialRequested', required: false, includeIfNull: false)
  final bool? officialRequested;

  @JsonKey(name: r'whatsapp', required: false, includeIfNull: false)
  final String? whatsapp;

  @JsonKey(name: r'phone', required: false, includeIfNull: false)
  final String? phone;

  @JsonKey(name: r'addresses', required: false, includeIfNull: false)
  final List<String>? addresses;

  @JsonKey(name: r'city', required: false, includeIfNull: false)
  final String? city;

  @JsonKey(name: r'workingHours', required: false, includeIfNull: false)
  final String? workingHours;

  @JsonKey(name: r'logoUrl', required: false, includeIfNull: false)
  final String? logoUrl;

  @JsonKey(name: r'coverPhotoUrls', required: false, includeIfNull: false)
  final List<String>? coverPhotoUrls;

  @JsonKey(name: r'offersFinancing', required: false, includeIfNull: false)
  final bool? offersFinancing;

  @JsonKey(name: r'offersTradeIn', required: false, includeIfNull: false)
  final bool? offersTradeIn;

  @JsonKey(name: r'offersWarranty', required: false, includeIfNull: false)
  final bool? offersWarranty;

  @JsonKey(name: r'offersTestDrive', required: false, includeIfNull: false)
  final bool? offersTestDrive;

  @JsonKey(name: r'contactEmail', required: false, includeIfNull: false)
  final String? contactEmail;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is BusinessApplicationRequest &&
          other.firstName == firstName &&
          other.lastName == lastName &&
          other.email == email &&
          other.applicantName == applicantName &&
          other.companyName == companyName &&
          other.taxId == taxId &&
          other.businessRegNo == businessRegNo &&
          other.website == website &&
          other.tagline == tagline &&
          other.notes == notes &&
          other.makes == makes &&
          other.documents == documents &&
          other.officialRequested == officialRequested &&
          other.whatsapp == whatsapp &&
          other.phone == phone &&
          other.addresses == addresses &&
          other.city == city &&
          other.workingHours == workingHours &&
          other.logoUrl == logoUrl &&
          other.coverPhotoUrls == coverPhotoUrls &&
          other.offersFinancing == offersFinancing &&
          other.offersTradeIn == offersTradeIn &&
          other.offersWarranty == offersWarranty &&
          other.offersTestDrive == offersTestDrive &&
          other.contactEmail == contactEmail;

  @override
  int get hashCode =>
      firstName.hashCode +
      lastName.hashCode +
      email.hashCode +
      applicantName.hashCode +
      companyName.hashCode +
      taxId.hashCode +
      businessRegNo.hashCode +
      website.hashCode +
      tagline.hashCode +
      notes.hashCode +
      makes.hashCode +
      documents.hashCode +
      officialRequested.hashCode +
      whatsapp.hashCode +
      phone.hashCode +
      addresses.hashCode +
      city.hashCode +
      workingHours.hashCode +
      logoUrl.hashCode +
      coverPhotoUrls.hashCode +
      offersFinancing.hashCode +
      offersTradeIn.hashCode +
      offersWarranty.hashCode +
      offersTestDrive.hashCode +
      contactEmail.hashCode;

  factory BusinessApplicationRequest.fromJson(Map<String, dynamic> json) =>
      _$BusinessApplicationRequestFromJson(json);

  Map<String, dynamic> toJson() => _$BusinessApplicationRequestToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
