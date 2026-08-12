//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:avtoline_mobile_api/src/model/mobile_catalog_media_response.dart';
import 'package:copy_with_extension/copy_with_extension.dart';
import 'package:json_annotation/json_annotation.dart';

part 'mobile_catalog_detail_response.g.dart';

@CopyWith()
@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class MobileCatalogDetailResponse {
  /// Returns a new [MobileCatalogDetailResponse] instance.
  MobileCatalogDetailResponse({
    this.id,

    this.make,

    this.model,

    this.year,

    this.price,

    this.priceCurrency,

    this.mileage,

    this.mileageUnit,

    this.color,

    this.fuelType,

    this.transmission,

    this.condition,

    this.bodyType,

    this.engineSize,

    this.horsepower,

    this.drivetrain,

    this.location,

    this.description,

    this.dealerName,

    this.dealerSlug,

    this.dealerVerified,

    this.slug,

    this.media,
  });

  @JsonKey(name: r'id', required: false, includeIfNull: false)
  final int? id;

  @JsonKey(name: r'make', required: false, includeIfNull: false)
  final String? make;

  @JsonKey(name: r'model', required: false, includeIfNull: false)
  final String? model;

  @JsonKey(name: r'year', required: false, includeIfNull: false)
  final int? year;

  @JsonKey(name: r'price', required: false, includeIfNull: false)
  final num? price;

  @JsonKey(name: r'priceCurrency', required: false, includeIfNull: false)
  final MobileCatalogDetailResponsePriceCurrencyEnum? priceCurrency;

  @JsonKey(name: r'mileage', required: false, includeIfNull: false)
  final int? mileage;

  @JsonKey(name: r'mileageUnit', required: false, includeIfNull: false)
  final String? mileageUnit;

  @JsonKey(name: r'color', required: false, includeIfNull: false)
  final String? color;

  @JsonKey(name: r'fuelType', required: false, includeIfNull: false)
  final String? fuelType;

  @JsonKey(name: r'transmission', required: false, includeIfNull: false)
  final String? transmission;

  @JsonKey(name: r'condition', required: false, includeIfNull: false)
  final String? condition;

  @JsonKey(name: r'bodyType', required: false, includeIfNull: false)
  final String? bodyType;

  @JsonKey(name: r'engineSize', required: false, includeIfNull: false)
  final int? engineSize;

  @JsonKey(name: r'horsepower', required: false, includeIfNull: false)
  final int? horsepower;

  @JsonKey(name: r'drivetrain', required: false, includeIfNull: false)
  final String? drivetrain;

  @JsonKey(name: r'location', required: false, includeIfNull: false)
  final String? location;

  @JsonKey(name: r'description', required: false, includeIfNull: false)
  final String? description;

  @JsonKey(name: r'dealerName', required: false, includeIfNull: false)
  final String? dealerName;

  @JsonKey(name: r'dealerSlug', required: false, includeIfNull: false)
  final String? dealerSlug;

  @JsonKey(name: r'dealerVerified', required: false, includeIfNull: false)
  final bool? dealerVerified;

  @JsonKey(name: r'slug', required: false, includeIfNull: false)
  final String? slug;

  @JsonKey(name: r'media', required: false, includeIfNull: false)
  final List<MobileCatalogMediaResponse>? media;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is MobileCatalogDetailResponse &&
          other.id == id &&
          other.make == make &&
          other.model == model &&
          other.year == year &&
          other.price == price &&
          other.priceCurrency == priceCurrency &&
          other.mileage == mileage &&
          other.mileageUnit == mileageUnit &&
          other.color == color &&
          other.fuelType == fuelType &&
          other.transmission == transmission &&
          other.condition == condition &&
          other.bodyType == bodyType &&
          other.engineSize == engineSize &&
          other.horsepower == horsepower &&
          other.drivetrain == drivetrain &&
          other.location == location &&
          other.description == description &&
          other.dealerName == dealerName &&
          other.dealerSlug == dealerSlug &&
          other.dealerVerified == dealerVerified &&
          other.slug == slug &&
          other.media == media;

  @override
  int get hashCode =>
      id.hashCode +
      make.hashCode +
      model.hashCode +
      year.hashCode +
      price.hashCode +
      priceCurrency.hashCode +
      mileage.hashCode +
      mileageUnit.hashCode +
      color.hashCode +
      fuelType.hashCode +
      transmission.hashCode +
      condition.hashCode +
      bodyType.hashCode +
      engineSize.hashCode +
      horsepower.hashCode +
      drivetrain.hashCode +
      location.hashCode +
      description.hashCode +
      dealerName.hashCode +
      dealerSlug.hashCode +
      dealerVerified.hashCode +
      slug.hashCode +
      media.hashCode;

  factory MobileCatalogDetailResponse.fromJson(Map<String, dynamic> json) =>
      _$MobileCatalogDetailResponseFromJson(json);

  Map<String, dynamic> toJson() => _$MobileCatalogDetailResponseToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }
}

enum MobileCatalogDetailResponsePriceCurrencyEnum {
  @JsonValue(r'AZN')
  AZN(r'AZN'),
  @JsonValue(r'USD')
  USD(r'USD'),
  @JsonValue(r'EUR')
  EUR(r'EUR');

  const MobileCatalogDetailResponsePriceCurrencyEnum(this.value);

  final String value;

  @override
  String toString() => value;
}
