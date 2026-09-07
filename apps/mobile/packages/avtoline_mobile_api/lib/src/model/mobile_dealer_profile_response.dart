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
    this.activeListingCount,

    this.address,

    this.businessType,

    this.city,

    this.companyName,

    this.country,

    this.coverPhotoUrl,

    this.description,

    this.id,

    this.logoUrl,

    this.officialRepresentative,

    this.phone,

    this.slug,

    this.tagline,

    this.verified,

    this.whatsapp,

    this.workingHours,
  });

  @JsonKey(name: r'activeListingCount', required: false, includeIfNull: false)
  final int? activeListingCount;

  @JsonKey(name: r'address', required: false, includeIfNull: false)
  final String? address;

  @JsonKey(name: r'businessType', required: false, includeIfNull: false)
  final String? businessType;

  @JsonKey(name: r'city', required: false, includeIfNull: false)
  final String? city;

  @JsonKey(name: r'companyName', required: false, includeIfNull: false)
  final String? companyName;

  @JsonKey(name: r'country', required: false, includeIfNull: false)
  final String? country;

  @JsonKey(name: r'coverPhotoUrl', required: false, includeIfNull: false)
  final String? coverPhotoUrl;

  @JsonKey(name: r'description', required: false, includeIfNull: false)
  final String? description;

  @JsonKey(name: r'id', required: false, includeIfNull: false)
  final int? id;

  @JsonKey(name: r'logoUrl', required: false, includeIfNull: false)
  final String? logoUrl;

  @JsonKey(
    name: r'officialRepresentative',
    required: false,
    includeIfNull: false,
  )
  final bool? officialRepresentative;

  @JsonKey(name: r'phone', required: false, includeIfNull: false)
  final String? phone;

  @JsonKey(name: r'slug', required: false, includeIfNull: false)
  final String? slug;

  @JsonKey(name: r'tagline', required: false, includeIfNull: false)
  final String? tagline;

  @JsonKey(name: r'verified', required: false, includeIfNull: false)
  final bool? verified;

  @JsonKey(name: r'whatsapp', required: false, includeIfNull: false)
  final String? whatsapp;

  @JsonKey(name: r'workingHours', required: false, includeIfNull: false)
  final String? workingHours;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is MobileDealerProfileResponse &&
          other.activeListingCount == activeListingCount &&
          other.address == address &&
          other.businessType == businessType &&
          other.city == city &&
          other.companyName == companyName &&
          other.country == country &&
          other.coverPhotoUrl == coverPhotoUrl &&
          other.description == description &&
          other.id == id &&
          other.logoUrl == logoUrl &&
          other.officialRepresentative == officialRepresentative &&
          other.phone == phone &&
          other.slug == slug &&
          other.tagline == tagline &&
          other.verified == verified &&
          other.whatsapp == whatsapp &&
          other.workingHours == workingHours;

  @override
  int get hashCode =>
      activeListingCount.hashCode +
      address.hashCode +
      businessType.hashCode +
      city.hashCode +
      companyName.hashCode +
      country.hashCode +
      coverPhotoUrl.hashCode +
      description.hashCode +
      id.hashCode +
      logoUrl.hashCode +
      officialRepresentative.hashCode +
      phone.hashCode +
      slug.hashCode +
      tagline.hashCode +
      verified.hashCode +
      whatsapp.hashCode +
      workingHours.hashCode;

  factory MobileDealerProfileResponse.fromJson(Map<String, dynamic> json) =>
      _$MobileDealerProfileResponseFromJson(json);

  Map<String, dynamic> toJson() => _$MobileDealerProfileResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
