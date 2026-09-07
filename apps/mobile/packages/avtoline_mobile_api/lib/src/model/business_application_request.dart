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
    this.addresses,

    this.applicantName,

    this.businessRegNo,

    this.city,

    required this.companyName,

    this.contactEmail,

    this.coverPhotoUrls,

    this.documents,

    this.email,

    this.firstName,

    this.lastName,

    this.logoUrl,

    this.makes,

    this.notes,

    this.offersFinancing,

    this.offersTestDrive,

    this.offersTradeIn,

    this.offersWarranty,

    this.officialRequested,

    this.phone,

    this.tagline,

    this.taxId,

    this.website,

    this.whatsapp,

    this.workingHours,
  });

  @JsonKey(name: r'addresses', required: false, includeIfNull: false)
  final List<String>? addresses;

  @JsonKey(name: r'applicantName', required: false, includeIfNull: false)
  final String? applicantName;

  @JsonKey(name: r'businessRegNo', required: false, includeIfNull: false)
  final String? businessRegNo;

  @JsonKey(name: r'city', required: false, includeIfNull: false)
  final String? city;

  @JsonKey(name: r'companyName', required: true, includeIfNull: false)
  final String companyName;

  @JsonKey(name: r'contactEmail', required: false, includeIfNull: false)
  final String? contactEmail;

  @JsonKey(name: r'coverPhotoUrls', required: false, includeIfNull: false)
  final List<String>? coverPhotoUrls;

  @JsonKey(name: r'documents', required: false, includeIfNull: false)
  final List<String>? documents;

  @JsonKey(name: r'email', required: false, includeIfNull: false)
  final String? email;

  @JsonKey(name: r'firstName', required: false, includeIfNull: false)
  final String? firstName;

  @JsonKey(name: r'lastName', required: false, includeIfNull: false)
  final String? lastName;

  @JsonKey(name: r'logoUrl', required: false, includeIfNull: false)
  final String? logoUrl;

  @JsonKey(name: r'makes', required: false, includeIfNull: false)
  final List<String>? makes;

  @JsonKey(name: r'notes', required: false, includeIfNull: false)
  final String? notes;

  @JsonKey(name: r'offersFinancing', required: false, includeIfNull: false)
  final bool? offersFinancing;

  @JsonKey(name: r'offersTestDrive', required: false, includeIfNull: false)
  final bool? offersTestDrive;

  @JsonKey(name: r'offersTradeIn', required: false, includeIfNull: false)
  final bool? offersTradeIn;

  @JsonKey(name: r'offersWarranty', required: false, includeIfNull: false)
  final bool? offersWarranty;

  @JsonKey(name: r'officialRequested', required: false, includeIfNull: false)
  final bool? officialRequested;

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
      other is BusinessApplicationRequest &&
          other.addresses == addresses &&
          other.applicantName == applicantName &&
          other.businessRegNo == businessRegNo &&
          other.city == city &&
          other.companyName == companyName &&
          other.contactEmail == contactEmail &&
          other.coverPhotoUrls == coverPhotoUrls &&
          other.documents == documents &&
          other.email == email &&
          other.firstName == firstName &&
          other.lastName == lastName &&
          other.logoUrl == logoUrl &&
          other.makes == makes &&
          other.notes == notes &&
          other.offersFinancing == offersFinancing &&
          other.offersTestDrive == offersTestDrive &&
          other.offersTradeIn == offersTradeIn &&
          other.offersWarranty == offersWarranty &&
          other.officialRequested == officialRequested &&
          other.phone == phone &&
          other.tagline == tagline &&
          other.taxId == taxId &&
          other.website == website &&
          other.whatsapp == whatsapp &&
          other.workingHours == workingHours;

  @override
  int get hashCode =>
      addresses.hashCode +
      applicantName.hashCode +
      businessRegNo.hashCode +
      city.hashCode +
      companyName.hashCode +
      contactEmail.hashCode +
      coverPhotoUrls.hashCode +
      documents.hashCode +
      email.hashCode +
      firstName.hashCode +
      lastName.hashCode +
      logoUrl.hashCode +
      makes.hashCode +
      notes.hashCode +
      offersFinancing.hashCode +
      offersTestDrive.hashCode +
      offersTradeIn.hashCode +
      offersWarranty.hashCode +
      officialRequested.hashCode +
      phone.hashCode +
      tagline.hashCode +
      taxId.hashCode +
      website.hashCode +
      whatsapp.hashCode +
      workingHours.hashCode;

  factory BusinessApplicationRequest.fromJson(Map<String, dynamic> json) =>
      _$BusinessApplicationRequestFromJson(json);

  Map<String, dynamic> toJson() => _$BusinessApplicationRequestToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
