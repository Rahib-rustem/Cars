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
    this.id,

    this.dealerId,

    this.companyName,

    this.taxId,

    this.businessRegNo,

    this.city,

    this.address,

    this.website,

    this.tagline,

    this.contactPersonName,

    this.notes,

    this.businessType,

    this.makes,

    this.officialRequested,

    this.operatesSalon,

    this.documents,

    this.status,

    this.reviewNote,

    this.reviewedAt,

    this.createdAt,

    this.applicantName,

    this.applicantPhone,

    this.applicantEmail,

    this.whatsapp,
  });

  @JsonKey(name: r'id', required: false, includeIfNull: false)
  final int? id;

  @JsonKey(name: r'dealerId', required: false, includeIfNull: false)
  final int? dealerId;

  @JsonKey(name: r'companyName', required: false, includeIfNull: false)
  final String? companyName;

  @JsonKey(name: r'taxId', required: false, includeIfNull: false)
  final String? taxId;

  @JsonKey(name: r'businessRegNo', required: false, includeIfNull: false)
  final String? businessRegNo;

  @JsonKey(name: r'city', required: false, includeIfNull: false)
  final String? city;

  @JsonKey(name: r'address', required: false, includeIfNull: false)
  final String? address;

  @JsonKey(name: r'website', required: false, includeIfNull: false)
  final String? website;

  @JsonKey(name: r'tagline', required: false, includeIfNull: false)
  final String? tagline;

  @JsonKey(name: r'contactPersonName', required: false, includeIfNull: false)
  final String? contactPersonName;

  @JsonKey(name: r'notes', required: false, includeIfNull: false)
  final String? notes;

  @JsonKey(name: r'businessType', required: false, includeIfNull: false)
  final BusinessApplicationResponseBusinessTypeEnum? businessType;

  @JsonKey(name: r'makes', required: false, includeIfNull: false)
  final List<String>? makes;

  @JsonKey(name: r'officialRequested', required: false, includeIfNull: false)
  final bool? officialRequested;

  @JsonKey(name: r'operatesSalon', required: false, includeIfNull: false)
  final bool? operatesSalon;

  @JsonKey(name: r'documents', required: false, includeIfNull: false)
  final List<String>? documents;

  @JsonKey(name: r'status', required: false, includeIfNull: false)
  final BusinessApplicationResponseStatusEnum? status;

  @JsonKey(name: r'reviewNote', required: false, includeIfNull: false)
  final String? reviewNote;

  @JsonKey(name: r'reviewedAt', required: false, includeIfNull: false)
  final DateTime? reviewedAt;

  @JsonKey(name: r'createdAt', required: false, includeIfNull: false)
  final DateTime? createdAt;

  @JsonKey(name: r'applicantName', required: false, includeIfNull: false)
  final String? applicantName;

  @JsonKey(name: r'applicantPhone', required: false, includeIfNull: false)
  final String? applicantPhone;

  @JsonKey(name: r'applicantEmail', required: false, includeIfNull: false)
  final String? applicantEmail;

  @JsonKey(name: r'whatsapp', required: false, includeIfNull: false)
  final String? whatsapp;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is BusinessApplicationResponse &&
          other.id == id &&
          other.dealerId == dealerId &&
          other.companyName == companyName &&
          other.taxId == taxId &&
          other.businessRegNo == businessRegNo &&
          other.city == city &&
          other.address == address &&
          other.website == website &&
          other.tagline == tagline &&
          other.contactPersonName == contactPersonName &&
          other.notes == notes &&
          other.businessType == businessType &&
          other.makes == makes &&
          other.officialRequested == officialRequested &&
          other.operatesSalon == operatesSalon &&
          other.documents == documents &&
          other.status == status &&
          other.reviewNote == reviewNote &&
          other.reviewedAt == reviewedAt &&
          other.createdAt == createdAt &&
          other.applicantName == applicantName &&
          other.applicantPhone == applicantPhone &&
          other.applicantEmail == applicantEmail &&
          other.whatsapp == whatsapp;

  @override
  int get hashCode =>
      id.hashCode +
      dealerId.hashCode +
      companyName.hashCode +
      taxId.hashCode +
      businessRegNo.hashCode +
      city.hashCode +
      address.hashCode +
      website.hashCode +
      tagline.hashCode +
      contactPersonName.hashCode +
      notes.hashCode +
      businessType.hashCode +
      makes.hashCode +
      officialRequested.hashCode +
      operatesSalon.hashCode +
      documents.hashCode +
      status.hashCode +
      reviewNote.hashCode +
      reviewedAt.hashCode +
      createdAt.hashCode +
      applicantName.hashCode +
      applicantPhone.hashCode +
      applicantEmail.hashCode +
      whatsapp.hashCode;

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
