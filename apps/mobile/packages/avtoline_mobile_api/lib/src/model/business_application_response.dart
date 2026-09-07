//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'business_application_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class BusinessApplicationResponse {
  /// Returns a new [BusinessApplicationResponse] instance.
  BusinessApplicationResponse({
    this.address,

    this.addresses,

    this.applicantEmail,

    this.applicantName,

    this.applicantPhone,

    this.businessRegNo,

    this.businessType,

    this.city,

    this.companyName,

    this.contactEmail,

    this.contactPersonName,

    this.coverPhotoUrls,

    this.createdAt,

    this.dealerId,

    this.documents,

    this.id,

    this.logoUrl,

    this.makes,

    this.notes,

    this.offersFinancing,

    this.offersTestDrive,

    this.offersTradeIn,

    this.offersWarranty,

    this.officialRequested,

    this.operatesSalon,

    this.phone,

    this.reviewNote,

    this.reviewedAt,

    this.status,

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

  @JsonKey(name: r'applicantEmail', required: false, includeIfNull: false)
  final String? applicantEmail;

  @JsonKey(name: r'applicantName', required: false, includeIfNull: false)
  final String? applicantName;

  @JsonKey(name: r'applicantPhone', required: false, includeIfNull: false)
  final String? applicantPhone;

  @JsonKey(name: r'businessRegNo', required: false, includeIfNull: false)
  final String? businessRegNo;

  @JsonKey(name: r'businessType', required: false, includeIfNull: false)
  final BusinessApplicationResponseBusinessTypeEnum? businessType;

  @JsonKey(name: r'city', required: false, includeIfNull: false)
  final String? city;

  @JsonKey(name: r'companyName', required: false, includeIfNull: false)
  final String? companyName;

  @JsonKey(name: r'contactEmail', required: false, includeIfNull: false)
  final String? contactEmail;

  @JsonKey(name: r'contactPersonName', required: false, includeIfNull: false)
  final String? contactPersonName;

  @JsonKey(name: r'coverPhotoUrls', required: false, includeIfNull: false)
  final List<String>? coverPhotoUrls;

  @JsonKey(name: r'createdAt', required: false, includeIfNull: false)
  final DateTime? createdAt;

  @JsonKey(name: r'dealerId', required: false, includeIfNull: false)
  final int? dealerId;

  @JsonKey(name: r'documents', required: false, includeIfNull: false)
  final List<String>? documents;

  @JsonKey(name: r'id', required: false, includeIfNull: false)
  final int? id;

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

  @JsonKey(name: r'operatesSalon', required: false, includeIfNull: false)
  final bool? operatesSalon;

  @JsonKey(name: r'phone', required: false, includeIfNull: false)
  final String? phone;

  @JsonKey(name: r'reviewNote', required: false, includeIfNull: false)
  final String? reviewNote;

  @JsonKey(name: r'reviewedAt', required: false, includeIfNull: false)
  final DateTime? reviewedAt;

  @JsonKey(name: r'status', required: false, includeIfNull: false)
  final BusinessApplicationResponseStatusEnum? status;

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
      other is BusinessApplicationResponse &&
          other.address == address &&
          other.addresses == addresses &&
          other.applicantEmail == applicantEmail &&
          other.applicantName == applicantName &&
          other.applicantPhone == applicantPhone &&
          other.businessRegNo == businessRegNo &&
          other.businessType == businessType &&
          other.city == city &&
          other.companyName == companyName &&
          other.contactEmail == contactEmail &&
          other.contactPersonName == contactPersonName &&
          other.coverPhotoUrls == coverPhotoUrls &&
          other.createdAt == createdAt &&
          other.dealerId == dealerId &&
          other.documents == documents &&
          other.id == id &&
          other.logoUrl == logoUrl &&
          other.makes == makes &&
          other.notes == notes &&
          other.offersFinancing == offersFinancing &&
          other.offersTestDrive == offersTestDrive &&
          other.offersTradeIn == offersTradeIn &&
          other.offersWarranty == offersWarranty &&
          other.officialRequested == officialRequested &&
          other.operatesSalon == operatesSalon &&
          other.phone == phone &&
          other.reviewNote == reviewNote &&
          other.reviewedAt == reviewedAt &&
          other.status == status &&
          other.tagline == tagline &&
          other.taxId == taxId &&
          other.website == website &&
          other.whatsapp == whatsapp &&
          other.workingHours == workingHours;

  @override
  int get hashCode =>
      address.hashCode +
      addresses.hashCode +
      applicantEmail.hashCode +
      applicantName.hashCode +
      applicantPhone.hashCode +
      businessRegNo.hashCode +
      businessType.hashCode +
      city.hashCode +
      companyName.hashCode +
      contactEmail.hashCode +
      contactPersonName.hashCode +
      coverPhotoUrls.hashCode +
      createdAt.hashCode +
      dealerId.hashCode +
      documents.hashCode +
      id.hashCode +
      logoUrl.hashCode +
      makes.hashCode +
      notes.hashCode +
      offersFinancing.hashCode +
      offersTestDrive.hashCode +
      offersTradeIn.hashCode +
      offersWarranty.hashCode +
      officialRequested.hashCode +
      operatesSalon.hashCode +
      phone.hashCode +
      reviewNote.hashCode +
      reviewedAt.hashCode +
      status.hashCode +
      tagline.hashCode +
      taxId.hashCode +
      website.hashCode +
      whatsapp.hashCode +
      workingHours.hashCode;

  factory BusinessApplicationResponse.fromJson(Map<String, dynamic> json) =>
      _$BusinessApplicationResponseFromJson(json);

  Map<String, dynamic> toJson() => _$BusinessApplicationResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum BusinessApplicationResponseBusinessTypeEnum {
  @JsonValue(r'SHOWROOM')
  SHOWROOM(r'SHOWROOM');

  const BusinessApplicationResponseBusinessTypeEnum(this.value);

  final String value;

  @override
  String toString() => value;
}

enum BusinessApplicationResponseStatusEnum {
  @JsonValue(r'PENDING')
  PENDING(r'PENDING'),
  @JsonValue(r'APPROVED')
  APPROVED(r'APPROVED'),
  @JsonValue(r'REJECTED')
  REJECTED(r'REJECTED');

  const BusinessApplicationResponseStatusEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
