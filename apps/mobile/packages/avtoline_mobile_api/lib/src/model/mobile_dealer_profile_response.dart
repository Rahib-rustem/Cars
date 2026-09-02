//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'mobile_dealer_profile_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class MobileDealerProfileResponse {
  /// Returns a new [MobileDealerProfileResponse] instance.
  MobileDealerProfileResponse({
    this.id,

    this.companyName,

    this.businessType,

    this.description,

    this.tagline,

    this.logoUrl,

    this.coverPhotoUrl,

    this.address,

    this.city,

    this.country,

    this.phone,

    this.whatsapp,

    this.workingHours,

    this.slug,

    this.verified,

    this.officialRepresentative,

    this.activeListingCount,
  });

  @JsonKey(name: r'id', required: false, includeIfNull: false)
  final int? id;

  @JsonKey(name: r'companyName', required: false, includeIfNull: false)
  final String? companyName;

  @JsonKey(name: r'businessType', required: false, includeIfNull: false)
  final String? businessType;

  @JsonKey(name: r'description', required: false, includeIfNull: false)
  final String? description;

  @JsonKey(name: r'tagline', required: false, includeIfNull: false)
  final String? tagline;

  @JsonKey(name: r'logoUrl', required: false, includeIfNull: false)
  final String? logoUrl;

  @JsonKey(name: r'coverPhotoUrl', required: false, includeIfNull: false)
  final String? coverPhotoUrl;

  @JsonKey(name: r'address', required: false, includeIfNull: false)
  final String? address;

  @JsonKey(name: r'city', required: false, includeIfNull: false)
  final String? city;

  @JsonKey(name: r'country', required: false, includeIfNull: false)
  final String? country;

  @JsonKey(name: r'phone', required: false, includeIfNull: false)
  final String? phone;

  @JsonKey(name: r'whatsapp', required: false, includeIfNull: false)
  final String? whatsapp;

  @JsonKey(name: r'workingHours', required: false, includeIfNull: false)
  final String? workingHours;

  @JsonKey(name: r'slug', required: false, includeIfNull: false)
  final String? slug;

  @JsonKey(name: r'verified', required: false, includeIfNull: false)
  final bool? verified;

  @JsonKey(
    name: r'officialRepresentative',
    required: false,
    includeIfNull: false,
  )
  final bool? officialRepresentative;

  @JsonKey(name: r'activeListingCount', required: false, includeIfNull: false)
  final int? activeListingCount;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is MobileDealerProfileResponse &&
          other.id == id &&
          other.companyName == companyName &&
          other.businessType == businessType &&
          other.description == description &&
          other.tagline == tagline &&
          other.logoUrl == logoUrl &&
          other.coverPhotoUrl == coverPhotoUrl &&
          other.address == address &&
          other.city == city &&
          other.country == country &&
          other.phone == phone &&
          other.whatsapp == whatsapp &&
          other.workingHours == workingHours &&
          other.slug == slug &&
          other.verified == verified &&
          other.officialRepresentative == officialRepresentative &&
          other.activeListingCount == activeListingCount;

  @override
  int get hashCode =>
      id.hashCode +
      companyName.hashCode +
      businessType.hashCode +
      description.hashCode +
      tagline.hashCode +
      logoUrl.hashCode +
      coverPhotoUrl.hashCode +
      address.hashCode +
      city.hashCode +
      country.hashCode +
      phone.hashCode +
      whatsapp.hashCode +
      workingHours.hashCode +
      slug.hashCode +
      verified.hashCode +
      officialRepresentative.hashCode +
      activeListingCount.hashCode;

  factory MobileDealerProfileResponse.fromJson(Map<String, dynamic> json) =>
      _$MobileDealerProfileResponseFromJson(json);

  Map<String, dynamic> toJson() => _$MobileDealerProfileResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
