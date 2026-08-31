// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'importer_application_request.dart';

// **************************************************************************
// CopyWithGenerator
// **************************************************************************

abstract class _$ImporterApplicationRequestCWProxy {
  ImporterApplicationRequest firstName(String firstName);

  ImporterApplicationRequest lastName(String lastName);

  ImporterApplicationRequest email(String email);

  ImporterApplicationRequest companyName(String companyName);

  ImporterApplicationRequest taxId(String taxId);

  ImporterApplicationRequest businessRegNo(String? businessRegNo);

  ImporterApplicationRequest website(String? website);

  ImporterApplicationRequest notes(String notes);

  ImporterApplicationRequest businessType(
    ImporterApplicationRequestBusinessTypeEnum? businessType,
  );

  ImporterApplicationRequest makes(List<String>? makes);

  ImporterApplicationRequest documents(List<String>? documents);

  ImporterApplicationRequest officialRequested(bool? officialRequested);

  ImporterApplicationRequest operatesSalon(bool? operatesSalon);

  ImporterApplicationRequest whatsapp(String whatsapp);

  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `ImporterApplicationRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// ImporterApplicationRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  ImporterApplicationRequest call({
    String firstName,
    String lastName,
    String email,
    String companyName,
    String taxId,
    String? businessRegNo,
    String? website,
    String notes,
    ImporterApplicationRequestBusinessTypeEnum? businessType,
    List<String>? makes,
    List<String>? documents,
    bool? officialRequested,
    bool? operatesSalon,
    String whatsapp,
  });
}

/// Proxy class for `copyWith` functionality. This is a callable class and can be used as follows: `instanceOfImporterApplicationRequest.copyWith(...)`. Additionally contains functions for specific fields e.g. `instanceOfImporterApplicationRequest.copyWith.fieldName(...)`
class _$ImporterApplicationRequestCWProxyImpl
    implements _$ImporterApplicationRequestCWProxy {
  const _$ImporterApplicationRequestCWProxyImpl(this._value);

  final ImporterApplicationRequest _value;

  @override
  ImporterApplicationRequest firstName(String firstName) =>
      this(firstName: firstName);

  @override
  ImporterApplicationRequest lastName(String lastName) =>
      this(lastName: lastName);

  @override
  ImporterApplicationRequest email(String email) => this(email: email);

  @override
  ImporterApplicationRequest companyName(String companyName) =>
      this(companyName: companyName);

  @override
  ImporterApplicationRequest taxId(String taxId) => this(taxId: taxId);

  @override
  ImporterApplicationRequest businessRegNo(String? businessRegNo) =>
      this(businessRegNo: businessRegNo);

  @override
  ImporterApplicationRequest website(String? website) => this(website: website);

  @override
  ImporterApplicationRequest notes(String notes) => this(notes: notes);

  @override
  ImporterApplicationRequest businessType(
    ImporterApplicationRequestBusinessTypeEnum? businessType,
  ) => this(businessType: businessType);

  @override
  ImporterApplicationRequest makes(List<String>? makes) => this(makes: makes);

  @override
  ImporterApplicationRequest documents(List<String>? documents) =>
      this(documents: documents);

  @override
  ImporterApplicationRequest officialRequested(bool? officialRequested) =>
      this(officialRequested: officialRequested);

  @override
  ImporterApplicationRequest operatesSalon(bool? operatesSalon) =>
      this(operatesSalon: operatesSalon);

  @override
  ImporterApplicationRequest whatsapp(String whatsapp) =>
      this(whatsapp: whatsapp);

  @override
  /// This function **does support** nullification of nullable fields. All `null` values passed to `non-nullable` fields will be ignored. You can also use `ImporterApplicationRequest(...).copyWith.fieldName(...)` to override fields one at a time with nullification support.
  ///
  /// Usage
  /// ```dart
  /// ImporterApplicationRequest(...).copyWith(id: 12, name: "My name")
  /// ````
  ImporterApplicationRequest call({
    Object? firstName = const $CopyWithPlaceholder(),
    Object? lastName = const $CopyWithPlaceholder(),
    Object? email = const $CopyWithPlaceholder(),
    Object? companyName = const $CopyWithPlaceholder(),
    Object? taxId = const $CopyWithPlaceholder(),
    Object? businessRegNo = const $CopyWithPlaceholder(),
    Object? website = const $CopyWithPlaceholder(),
    Object? notes = const $CopyWithPlaceholder(),
    Object? businessType = const $CopyWithPlaceholder(),
    Object? makes = const $CopyWithPlaceholder(),
    Object? documents = const $CopyWithPlaceholder(),
    Object? officialRequested = const $CopyWithPlaceholder(),
    Object? operatesSalon = const $CopyWithPlaceholder(),
    Object? whatsapp = const $CopyWithPlaceholder(),
  }) {
    return ImporterApplicationRequest(
      firstName: firstName == const $CopyWithPlaceholder()
          ? _value.firstName
          // ignore: cast_nullable_to_non_nullable
          : firstName as String,
      lastName: lastName == const $CopyWithPlaceholder()
          ? _value.lastName
          // ignore: cast_nullable_to_non_nullable
          : lastName as String,
      email: email == const $CopyWithPlaceholder()
          ? _value.email
          // ignore: cast_nullable_to_non_nullable
          : email as String,
      companyName: companyName == const $CopyWithPlaceholder()
          ? _value.companyName
          // ignore: cast_nullable_to_non_nullable
          : companyName as String,
      taxId: taxId == const $CopyWithPlaceholder()
          ? _value.taxId
          // ignore: cast_nullable_to_non_nullable
          : taxId as String,
      businessRegNo: businessRegNo == const $CopyWithPlaceholder()
          ? _value.businessRegNo
          // ignore: cast_nullable_to_non_nullable
          : businessRegNo as String?,
      website: website == const $CopyWithPlaceholder()
          ? _value.website
          // ignore: cast_nullable_to_non_nullable
          : website as String?,
      notes: notes == const $CopyWithPlaceholder()
          ? _value.notes
          // ignore: cast_nullable_to_non_nullable
          : notes as String,
      businessType: businessType == const $CopyWithPlaceholder()
          ? _value.businessType
          // ignore: cast_nullable_to_non_nullable
          : businessType as ImporterApplicationRequestBusinessTypeEnum?,
      makes: makes == const $CopyWithPlaceholder()
          ? _value.makes
          // ignore: cast_nullable_to_non_nullable
          : makes as List<String>?,
      documents: documents == const $CopyWithPlaceholder()
          ? _value.documents
          // ignore: cast_nullable_to_non_nullable
          : documents as List<String>?,
      officialRequested: officialRequested == const $CopyWithPlaceholder()
          ? _value.officialRequested
          // ignore: cast_nullable_to_non_nullable
          : officialRequested as bool?,
      operatesSalon: operatesSalon == const $CopyWithPlaceholder()
          ? _value.operatesSalon
          // ignore: cast_nullable_to_non_nullable
          : operatesSalon as bool?,
      whatsapp: whatsapp == const $CopyWithPlaceholder()
          ? _value.whatsapp
          // ignore: cast_nullable_to_non_nullable
          : whatsapp as String,
    );
  }
}

extension $ImporterApplicationRequestCopyWith on ImporterApplicationRequest {
  /// Returns a callable class that can be used as follows: `instanceOfImporterApplicationRequest.copyWith(...)` or like so:`instanceOfImporterApplicationRequest.copyWith.fieldName(...)`.
  // ignore: library_private_types_in_public_api
  _$ImporterApplicationRequestCWProxy get copyWith =>
      _$ImporterApplicationRequestCWProxyImpl(this);
}

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ImporterApplicationRequest _$ImporterApplicationRequestFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ImporterApplicationRequest', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'firstName',
      'lastName',
      'email',
      'companyName',
      'taxId',
      'notes',
      'whatsapp',
    ],
  );
  final val = ImporterApplicationRequest(
    firstName: $checkedConvert('firstName', (v) => v as String),
    lastName: $checkedConvert('lastName', (v) => v as String),
    email: $checkedConvert('email', (v) => v as String),
    companyName: $checkedConvert('companyName', (v) => v as String),
    taxId: $checkedConvert('taxId', (v) => v as String),
    businessRegNo: $checkedConvert('businessRegNo', (v) => v as String?),
    website: $checkedConvert('website', (v) => v as String?),
    notes: $checkedConvert('notes', (v) => v as String),
    businessType: $checkedConvert(
      'businessType',
      (v) => $enumDecodeNullable(
        _$ImporterApplicationRequestBusinessTypeEnumEnumMap,
        v,
      ),
    ),
    makes: $checkedConvert(
      'makes',
      (v) => (v as List<dynamic>?)?.map((e) => e as String).toList(),
    ),
    documents: $checkedConvert(
      'documents',
      (v) => (v as List<dynamic>?)?.map((e) => e as String).toList(),
    ),
    officialRequested: $checkedConvert('officialRequested', (v) => v as bool?),
    operatesSalon: $checkedConvert('operatesSalon', (v) => v as bool?),
    whatsapp: $checkedConvert('whatsapp', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$ImporterApplicationRequestToJson(
  ImporterApplicationRequest instance,
) => <String, dynamic>{
  'firstName': instance.firstName,
  'lastName': instance.lastName,
  'email': instance.email,
  'companyName': instance.companyName,
  'taxId': instance.taxId,
  'businessRegNo': ?instance.businessRegNo,
  'website': ?instance.website,
  'notes': instance.notes,
  'businessType':
      ?_$ImporterApplicationRequestBusinessTypeEnumEnumMap[instance
          .businessType],
  'makes': ?instance.makes,
  'documents': ?instance.documents,
  'officialRequested': ?instance.officialRequested,
  'operatesSalon': ?instance.operatesSalon,
  'whatsapp': instance.whatsapp,
};

const _$ImporterApplicationRequestBusinessTypeEnumEnumMap = {
  ImporterApplicationRequestBusinessTypeEnum.SHOWROOM: 'SHOWROOM',
  ImporterApplicationRequestBusinessTypeEnum.IMPORTER: 'IMPORTER',
};
