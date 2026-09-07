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
    this.businessType,

    this.canActivate,

    this.canDeactivate,

    this.canEdit,

    this.canSubmit,

    this.dealerId,

    this.pending,

    this.profileChangeStatus,

    this.profileRejectReason,

    this.published,

    this.salonStatus,

    this.slug,

    this.tier,

    this.verified,
  });

  @JsonKey(name: r'businessType', required: false, includeIfNull: false)
  final DealerSalonResponseBusinessTypeEnum? businessType;

  @JsonKey(name: r'canActivate', required: false, includeIfNull: false)
  final bool? canActivate;

  @JsonKey(name: r'canDeactivate', required: false, includeIfNull: false)
  final bool? canDeactivate;

  @JsonKey(name: r'canEdit', required: false, includeIfNull: false)
  final bool? canEdit;

  @JsonKey(name: r'canSubmit', required: false, includeIfNull: false)
  final bool? canSubmit;

  @JsonKey(name: r'dealerId', required: false, includeIfNull: false)
  final int? dealerId;

  @JsonKey(name: r'pending', required: false, includeIfNull: false)
  final SalonProfileData? pending;

  @JsonKey(name: r'profileChangeStatus', required: false, includeIfNull: false)
  final DealerSalonResponseProfileChangeStatusEnum? profileChangeStatus;

  @JsonKey(name: r'profileRejectReason', required: false, includeIfNull: false)
  final String? profileRejectReason;

  @JsonKey(name: r'published', required: false, includeIfNull: false)
  final SalonProfileData? published;

  @JsonKey(name: r'salonStatus', required: false, includeIfNull: false)
  final DealerSalonResponseSalonStatusEnum? salonStatus;

  @JsonKey(name: r'slug', required: false, includeIfNull: false)
  final String? slug;

  @JsonKey(name: r'tier', required: false, includeIfNull: false)
  final DealerSalonResponseTierEnum? tier;

  @JsonKey(name: r'verified', required: false, includeIfNull: false)
  final bool? verified;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is DealerSalonResponse &&
          other.businessType == businessType &&
          other.canActivate == canActivate &&
          other.canDeactivate == canDeactivate &&
          other.canEdit == canEdit &&
          other.canSubmit == canSubmit &&
          other.dealerId == dealerId &&
          other.pending == pending &&
          other.profileChangeStatus == profileChangeStatus &&
          other.profileRejectReason == profileRejectReason &&
          other.published == published &&
          other.salonStatus == salonStatus &&
          other.slug == slug &&
          other.tier == tier &&
          other.verified == verified;

  @override
  int get hashCode =>
      businessType.hashCode +
      canActivate.hashCode +
      canDeactivate.hashCode +
      canEdit.hashCode +
      canSubmit.hashCode +
      dealerId.hashCode +
      pending.hashCode +
      profileChangeStatus.hashCode +
      profileRejectReason.hashCode +
      published.hashCode +
      salonStatus.hashCode +
      slug.hashCode +
      tier.hashCode +
      verified.hashCode;

  factory DealerSalonResponse.fromJson(Map<String, dynamic> json) =>
      _$DealerSalonResponseFromJson(json);

  Map<String, dynamic> toJson() => _$DealerSalonResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum DealerSalonResponseBusinessTypeEnum {
  @JsonValue(r'SHOWROOM')
  SHOWROOM(r'SHOWROOM');

  const DealerSalonResponseBusinessTypeEnum(this.value);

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
