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
    this.activeListingCount,

    this.address,

    this.businessType,

    this.city,

    this.companyName,

    this.coverPhotoUrl,

    this.description,

    this.id,

    this.logoUrl,

    this.officialRepresentative,

    this.slug,

    this.tagline,

    this.verified,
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

  @JsonKey(name: r'slug', required: false, includeIfNull: false)
  final String? slug;

  @JsonKey(name: r'tagline', required: false, includeIfNull: false)
  final String? tagline;

  @JsonKey(name: r'verified', required: false, includeIfNull: false)
  final bool? verified;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is MobileDealerSummaryResponse &&
          other.activeListingCount == activeListingCount &&
          other.address == address &&
          other.businessType == businessType &&
          other.city == city &&
          other.companyName == companyName &&
          other.coverPhotoUrl == coverPhotoUrl &&
          other.description == description &&
          other.id == id &&
          other.logoUrl == logoUrl &&
          other.officialRepresentative == officialRepresentative &&
          other.slug == slug &&
          other.tagline == tagline &&
          other.verified == verified;

  @override
  int get hashCode =>
      activeListingCount.hashCode +
      address.hashCode +
      businessType.hashCode +
      city.hashCode +
      companyName.hashCode +
      coverPhotoUrl.hashCode +
      description.hashCode +
      id.hashCode +
      logoUrl.hashCode +
      officialRepresentative.hashCode +
      slug.hashCode +
      tagline.hashCode +
      verified.hashCode;

  factory MobileDealerSummaryResponse.fromJson(Map<String, dynamic> json) =>
      _$MobileDealerSummaryResponseFromJson(json);

  Map<String, dynamic> toJson() => _$MobileDealerSummaryResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}
