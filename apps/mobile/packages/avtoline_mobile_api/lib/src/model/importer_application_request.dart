//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'importer_application_request.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ImporterApplicationRequest {
  /// Returns a new [ImporterApplicationRequest] instance.
  ImporterApplicationRequest({
    required this.firstName,

    required this.lastName,

    required this.email,

    required this.companyName,

    required this.taxId,

    this.businessRegNo,

    this.website,

    required this.notes,

    this.businessType,

    this.makes,

    this.documents = const [],

    this.officialRequested,

    this.operatesSalon,

    required this.whatsapp,
  });

  @JsonKey(name: r'firstName', required: true, includeIfNull: false)
  final String firstName;

  @JsonKey(name: r'lastName', required: true, includeIfNull: false)
  final String lastName;

  @JsonKey(name: r'email', required: true, includeIfNull: false)
  final String email;

  @JsonKey(name: r'companyName', required: true, includeIfNull: false)
  final String companyName;

  @JsonKey(name: r'taxId', required: true, includeIfNull: false)
  final String taxId;

  @JsonKey(name: r'businessRegNo', required: false, includeIfNull: false)
  final String? businessRegNo;

  @JsonKey(name: r'website', required: false, includeIfNull: false)
  final String? website;

  @JsonKey(name: r'notes', required: true, includeIfNull: false)
  final String notes;

  @JsonKey(name: r'businessType', required: false, includeIfNull: false)
  final ImporterApplicationRequestBusinessTypeEnum? businessType;

  @JsonKey(name: r'makes', required: false, includeIfNull: false)
  final List<String>? makes;

  @JsonKey(name: r'documents', required: false, includeIfNull: false)
  final List<String> documents;

  @JsonKey(name: r'officialRequested', required: false, includeIfNull: false)
  final bool? officialRequested;

  @JsonKey(name: r'operatesSalon', required: false, includeIfNull: false)
  final bool? operatesSalon;

  @JsonKey(name: r'whatsapp', required: true, includeIfNull: false)
  final String whatsapp;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is ImporterApplicationRequest &&
          other.firstName == firstName &&
          other.lastName == lastName &&
          other.email == email &&
          other.companyName == companyName &&
          other.taxId == taxId &&
          other.businessRegNo == businessRegNo &&
          other.website == website &&
          other.notes == notes &&
          other.businessType == businessType &&
          other.makes == makes &&
          other.documents == documents &&
          other.officialRequested == officialRequested &&
          other.operatesSalon == operatesSalon &&
          other.whatsapp == whatsapp;

  @override
  int get hashCode =>
      firstName.hashCode +
      lastName.hashCode +
      email.hashCode +
      companyName.hashCode +
      taxId.hashCode +
      businessRegNo.hashCode +
      website.hashCode +
      notes.hashCode +
      businessType.hashCode +
      makes.hashCode +
      documents.hashCode +
      officialRequested.hashCode +
      operatesSalon.hashCode +
      whatsapp.hashCode;

  factory ImporterApplicationRequest.fromJson(Map<String, dynamic> json) =>
      _$ImporterApplicationRequestFromJson(json);

  Map<String, dynamic> toJson() => _$ImporterApplicationRequestToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum ImporterApplicationRequestBusinessTypeEnum {
  @JsonValue(r'SHOWROOM')
  SHOWROOM(r'SHOWROOM'),
  @JsonValue(r'IMPORTER')
  IMPORTER(r'IMPORTER');

  const ImporterApplicationRequestBusinessTypeEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
