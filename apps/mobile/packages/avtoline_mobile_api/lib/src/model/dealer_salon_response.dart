//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:avtoline_mobile_api/src/model/salon_profile_data.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'dealer_salon_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class DealerSalonResponse {
  /// Returns a new [DealerSalonResponse] instance.
  DealerSalonResponse({
    this.dealerId,

    this.salonStatus,

    this.profileChangeStatus,

    this.profileRejectReason,

    this.verified,

    this.tier,

    this.businessType,

    this.slug,

    this.published,

    this.pending,

    this.canActivate,

    this.canDeactivate,

    this.canSubmit,

    this.canEdit,
  });

  @JsonKey(name: r'dealerId', required: false, includeIfNull: false)
  final int? dealerId;

  @JsonKey(name: r'salonStatus', required: false, includeIfNull: false)
  final DealerSalonResponseSalonStatusEnum? salonStatus;

  @JsonKey(name: r'profileChangeStatus', required: false, includeIfNull: false)
  final DealerSalonResponseProfileChangeStatusEnum? profileChangeStatus;

  @JsonKey(name: r'profileRejectReason', required: false, includeIfNull: false)
  final String? profileRejectReason;

  @JsonKey(name: r'verified', required: false, includeIfNull: false)
  final bool? verified;

  @JsonKey(name: r'tier', required: false, includeIfNull: false)
  final DealerSalonResponseTierEnum? tier;

  @JsonKey(name: r'businessType', required: false, includeIfNull: false)
  final DealerSalonResponseBusinessTypeEnum? businessType;

  @JsonKey(name: r'slug', required: false, includeIfNull: false)
  final String? slug;

  @JsonKey(name: r'published', required: false, includeIfNull: false)
  final SalonProfileData? published;

  @JsonKey(name: r'pending', required: false, includeIfNull: false)
  final SalonProfileData? pending;

  @JsonKey(name: r'canActivate', required: false, includeIfNull: false)
  final bool? canActivate;

  @JsonKey(name: r'canDeactivate', required: false, includeIfNull: false)
  final bool? canDeactivate;

  @JsonKey(name: r'canSubmit', required: false, includeIfNull: false)
  final bool? canSubmit;

  @JsonKey(name: r'canEdit', required: false, includeIfNull: false)
  final bool? canEdit;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is DealerSalonResponse &&
          other.dealerId == dealerId &&
          other.salonStatus == salonStatus &&
          other.profileChangeStatus == profileChangeStatus &&
          other.profileRejectReason == profileRejectReason &&
          other.verified == verified &&
          other.tier == tier &&
          other.businessType == businessType &&
          other.slug == slug &&
          other.published == published &&
          other.pending == pending &&
          other.canActivate == canActivate &&
          other.canDeactivate == canDeactivate &&
          other.canSubmit == canSubmit &&
          other.canEdit == canEdit;

  @override
  int get hashCode =>
      dealerId.hashCode +
      salonStatus.hashCode +
      profileChangeStatus.hashCode +
      profileRejectReason.hashCode +
      verified.hashCode +
      tier.hashCode +
      businessType.hashCode +
      slug.hashCode +
      published.hashCode +
      pending.hashCode +
      canActivate.hashCode +
      canDeactivate.hashCode +
      canSubmit.hashCode +
      canEdit.hashCode;

  factory DealerSalonResponse.fromJson(Map<String, dynamic> json) =>
      _$DealerSalonResponseFromJson(json);

  Map<String, dynamic> toJson() => _$DealerSalonResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum DealerSalonResponseSalonStatusEnum {
  @JsonValue(r'NONE')
  NONE(r'NONE'),
  @JsonValue(r'DRAFT')
  DRAFT(r'DRAFT'),
  @JsonValue(r'PENDING_REVIEW')
  PENDING_REVIEW(r'PENDING_REVIEW'),
  @JsonValue(r'READY')
  READY(r'READY'),
  @JsonValue(r'ACTIVE')
  ACTIVE(r'ACTIVE');

  const DealerSalonResponseSalonStatusEnum(this.value);

  final String value;

  @override
  String toString() => value;
}

enum DealerSalonResponseProfileChangeStatusEnum {
  @JsonValue(r'NONE')
  NONE(r'NONE'),
  @JsonValue(r'PENDING')
  PENDING(r'PENDING'),
  @JsonValue(r'REJECTED')
  REJECTED(r'REJECTED');

  const DealerSalonResponseProfileChangeStatusEnum(this.value);

  final String value;

  @override
  String toString() => value;
}

enum DealerSalonResponseTierEnum {
  @JsonValue(r'TIER_1')
  tIER1(r'TIER_1'),
  @JsonValue(r'TIER_2')
  tIER2(r'TIER_2');

  const DealerSalonResponseTierEnum(this.value);

  final String value;

  @override
  String toString() => value;
}

enum DealerSalonResponseBusinessTypeEnum {
  @JsonValue(r'SHOWROOM')
  SHOWROOM(r'SHOWROOM'),
  @JsonValue(r'IMPORTER')
  IMPORTER(r'IMPORTER');

  const DealerSalonResponseBusinessTypeEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
