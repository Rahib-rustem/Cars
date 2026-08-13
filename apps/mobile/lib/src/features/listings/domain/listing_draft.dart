import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_option.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_commercial_details.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_contact_details.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_vehicle_selection.dart';

final class ListingDraft {
  const ListingDraft({
    this.listingId,
    this.makeId,
    this.makeName,
    this.modelId,
    this.modelName,
    this.year,
    this.vehicle = const ListingVehicleSelection(),
    this.commercial = const ListingCommercialDetails(),
    this.contact = const ListingContactDetails(),
  });

  final int? listingId;
  final String? makeId;
  final String? makeName;
  final String? modelId;
  final String? modelName;
  final int? year;
  final ListingVehicleSelection vehicle;
  final ListingCommercialDetails commercial;
  final ListingContactDetails contact;

  bool get isEmpty =>
      listingId == null && makeId == null && modelId == null && year == null;

  ListingDraft copyWith({
    int? listingId,
    String? makeId,
    String? makeName,
    String? modelId,
    String? modelName,
    int? year,
    bool clearMake = false,
    bool clearModel = false,
    bool clearYear = false,
    ListingVehicleSelection? vehicle,
    bool clearVehicle = false,
    ListingCommercialDetails? commercial,
    ListingContactDetails? contact,
  }) {
    return ListingDraft(
      listingId: listingId ?? this.listingId,
      makeId: clearMake ? null : makeId ?? this.makeId,
      makeName: clearMake ? null : makeName ?? this.makeName,
      modelId: clearMake || clearModel ? null : modelId ?? this.modelId,
      modelName: clearMake || clearModel ? null : modelName ?? this.modelName,
      year: clearYear ? null : year ?? this.year,
      vehicle: clearVehicle
          ? const ListingVehicleSelection()
          : vehicle ?? this.vehicle,
      commercial: commercial ?? this.commercial,
      contact: contact ?? this.contact,
    );
  }

  ListingDraft selectMake(ListingCatalogOption? option) => copyWith(
    makeId: option?.id,
    makeName: option?.name,
    clearMake: option == null,
    clearModel: true,
    clearVehicle: true,
  );

  ListingDraft selectModel(ListingCatalogOption? option) => copyWith(
    modelId: option?.id,
    modelName: option?.name,
    clearModel: option == null,
    clearVehicle: true,
  );

  Map<String, Object?> toJson() => {
    'listingId': listingId,
    'makeId': makeId,
    'makeName': makeName,
    'modelId': modelId,
    'modelName': modelName,
    'year': year,
    'vehicle': vehicle.toJson(),
    'commercial': commercial.toJson(),
    'contact': contact.toJson(),
  };

  factory ListingDraft.fromJson(Map<String, Object?> json) {
    return ListingDraft(
      listingId: json['listingId'] as int?,
      makeId: json['makeId'] as String?,
      makeName: json['makeName'] as String?,
      modelId: json['modelId'] as String?,
      modelName: json['modelName'] as String?,
      year: json['year'] as int?,
      vehicle: switch (json['vehicle']) {
        final Map<String, Object?> value => ListingVehicleSelection.fromJson(
          value,
        ),
        _ => const ListingVehicleSelection(),
      },
      commercial: switch (json['commercial']) {
        final Map<String, Object?> value => ListingCommercialDetails.fromJson(
          value,
        ),
        _ => const ListingCommercialDetails(),
      },
      contact: switch (json['contact']) {
        final Map<String, Object?> value => ListingContactDetails.fromJson(
          value,
        ),
        _ => const ListingContactDetails(),
      },
    );
  }
}
