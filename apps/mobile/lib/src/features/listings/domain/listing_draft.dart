import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_option.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_commercial_details.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_contact_details.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_draft_item.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_vehicle_disclosure.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_vehicle_selection.dart';

final class ListingDraft {
  const ListingDraft({
    this.submissionKey,
    this.listingId,
    this.makeId,
    this.makeName,
    this.modelId,
    this.modelName,
    this.year,
    this.vehicle = const ListingVehicleSelection(),
    this.disclosure = const ListingVehicleDisclosure(),
    this.commercial = const ListingCommercialDetails(),
    this.contact = const ListingContactDetails(),
    this.media = const [],
  });

  final String? submissionKey;
  final int? listingId;
  final String? makeId;
  final String? makeName;
  final String? modelId;
  final String? modelName;
  final int? year;
  final ListingVehicleSelection vehicle;
  final ListingVehicleDisclosure disclosure;
  final ListingCommercialDetails commercial;
  final ListingContactDetails contact;
  final List<ListingMediaDraftItem> media;

  bool get isEmpty =>
      listingId == null && makeId == null && modelId == null && year == null;

  ListingDraft copyWith({
    String? submissionKey,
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
    ListingVehicleDisclosure? disclosure,
    ListingCommercialDetails? commercial,
    ListingContactDetails? contact,
    List<ListingMediaDraftItem>? media,
  }) {
    return ListingDraft(
      submissionKey: submissionKey ?? this.submissionKey,
      listingId: listingId ?? this.listingId,
      makeId: clearMake ? null : makeId ?? this.makeId,
      makeName: clearMake ? null : makeName ?? this.makeName,
      modelId: clearMake || clearModel ? null : modelId ?? this.modelId,
      modelName: clearMake || clearModel ? null : modelName ?? this.modelName,
      year: clearYear ? null : year ?? this.year,
      vehicle: clearVehicle
          ? const ListingVehicleSelection()
          : vehicle ?? this.vehicle,
      disclosure: disclosure ?? this.disclosure,
      commercial: commercial ?? this.commercial,
      contact: contact ?? this.contact,
      media: media ?? this.media,
    );
  }

  ListingDraft selectMake(ListingCatalogOption? option) => copyWith(
    makeId: option?.id,
    makeName: option?.name,
    clearMake: option == null,
    clearModel: true,
    clearYear: true,
    clearVehicle: true,
  );

  ListingDraft selectModel(ListingCatalogOption? option) => copyWith(
    modelId: option?.id,
    modelName: option?.name,
    clearModel: option == null,
    // A different model — including re-picking the make/model from
    // scratch after clearing it — can have a completely different set
    // of valid years, so a leftover year has to go too. Without this, a
    // cleared-then-re-picked make/model silently kept the old year
    // (selectYear(null) was never called), which made the year field
    // look already-answered and re-ran the *entire* rest of the cascade
    // (body type, generation, fuel, ...) against that stale year instead
    // of letting the user pick everything fresh.
    clearYear: true,
    clearVehicle: true,
  );

  Map<String, Object?> toJson() => {
    'submissionKey': submissionKey,
    'listingId': listingId,
    'makeId': makeId,
    'makeName': makeName,
    'modelId': modelId,
    'modelName': modelName,
    'year': year,
    'vehicle': vehicle.toJson(),
    'disclosure': disclosure.toJson(),
    'commercial': commercial.toJson(),
    'contact': contact.toJson(),
    'media': media.map((item) => item.toJson()).toList(),
  };

  factory ListingDraft.fromJson(Map<String, Object?> json) {
    return ListingDraft(
      submissionKey: json['submissionKey'] as String?,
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
      disclosure: switch (json['disclosure']) {
        final Map<String, Object?> value => ListingVehicleDisclosure.fromJson(
          value,
        ),
        _ => const ListingVehicleDisclosure(),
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
      media: switch (json['media']) {
        final List<Object?> values =>
          values
              .whereType<Map<String, Object?>>()
              .map(ListingMediaDraftItem.fromJson)
              .toList(),
        _ => const [],
      },
    );
  }
}
