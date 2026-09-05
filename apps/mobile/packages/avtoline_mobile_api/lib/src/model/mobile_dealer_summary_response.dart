//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'mobile_dealer_summary_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class MobileDealerSummaryResponse {
  /// Returns a new [MobileDealerSummaryResponse] instance.
  MobileDealerSummaryResponse({
    this.id,

    this.companyName,

    this.tagline,

    this.description,

    this.businessType,

    this.logoUrl,

    this.coverPhotoUrl,

    this.address,

    this.city,

    this.slug,

    this.verified,

    this.officialRepresentative,

    this.activeListingCount,
  });

  @JsonKey(name: r'id', required: false, includeIfNull: false)
  final int? id;

  @JsonKey(name: r'companyName', required: false, includeIfNull: false)
  final String? companyName;

  @JsonKey(name: r'tagline', required: false, includeIfNull: false)
  final String? tagline;

  @JsonKey(name: r'description', required: false, includeIfNull: false)
  final String? description;

  @JsonKey(name: r'businessType', required: false, includeIfNull: false)
  final String? businessType;

  @JsonKey(name: r'logoUrl', required: false, includeIfNull: false)
  final String? logoUrl;

  @JsonKey(name: r'coverPhotoUrl', required: false, includeIfNull: false)
  final String? coverPhotoUrl;

  @JsonKey(name: r'address', required: false, includeIfNull: false)
  final String? address;

  @JsonKey(name: r'city', required: false, includeIfNull: false)
  final String? city;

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
      other is MobileDealerSummaryResponse &&
          other.id == id &&
          other.companyName == companyName &&
          other.tagline == tagline &&
          other.description == description &&
          other.businessType == businessType &&
          other.logoUrl == logoUrl &&
          other.coverPhotoUrl == coverPhotoUrl &&
          other.address == address &&
          other.city == city &&
          other.slug == slug &&
          other.verified == verified &&
          other.officialRepresentative == officialRepresentative &&
          other.activeListingCount == activeListingCount;

  @override
  int get hashCode =>
      id.hashCode +
      companyName.hashCode +
      tagline.hashCode +
      description.hashCode +
      businessType.hashCode +
      logoUrl.hashCode +
      coverPhotoUrl.hashCode +
      address.hashCode +
      city.hashCode +
      slug.hashCode +
      verified.hashCode +
      officialRepresentative.hashCode +
      activeListingCount.hashCode;

  factory MobileDealerSummaryResponse.fromJson(Map<String, dynamic> json) =>
      _$MobileDealerSummaryResponseFromJson(json);

  Map<String, dynamic> toJson() => _$MobileDealerSummaryResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
