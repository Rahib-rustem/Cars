import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

import 'package:avtoline_mobile/src/features/listings/domain/az_phone.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_value_mapper.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_commercial_details.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_asset.dart';

final class ListingRequestMapper {
  const ListingRequestMapper();

  CreateCarRequest map(ListingDraft draft, {int minimumImages = 3}) {
    final fuelType = mapListingFuelType(draft.vehicle.fuelTypeName);
    final transmission = mapListingTransmission(draft.vehicle.transmissionName);
    if (!draft.commercial.isValid ||
        !draft.contact.isValid ||
        !draft.disclosure.isVinValid ||
        draft.contact.colorName == null ||
        draft.contact.colorName!.trim().isEmpty ||
        draft.makeName == null ||
        draft.modelName == null ||
        draft.year == null ||
        fuelType == null ||
        transmission == null) {
      throw const FormatException('Incomplete listing draft');
    }
    // Same rule web enforces: a "new" vehicle can't simultaneously be
    // declared hit/repainted/for-parts.
    final disclosure = draft.disclosure;
    if (draft.commercial.condition == ListingCondition.newVehicle &&
        (disclosure.hasHit || disclosure.painted || disclosure.forParts)) {
      throw const FormatException(
        'A new vehicle cannot be marked as hit, repainted or for parts',
      );
    }
    final images = draft.media
        .where((item) => item.asset.type == ListingMediaType.image)
        .toList();
    final videos = draft.media
        .where((item) => item.asset.type == ListingMediaType.video)
        .toList();
    if (images.length < minimumImages ||
        images.any((item) => item.publicUrl == null) ||
        videos.any((item) => item.publicUrl == null)) {
      throw const FormatException('Listing media is incomplete');
    }
    final contact = draft.contact;
    final commercial = draft.commercial;
    return CreateCarRequest(
      make: draft.makeName!.trim(),
      model: draft.modelName!.trim(),
      year: draft.year!,
      price: double.parse(commercial.price.replaceAll(',', '.')),
      priceCurrency: switch (commercial.currency) {
        ListingCurrency.azn => CreateCarRequestPriceCurrencyEnum.AZN,
        ListingCurrency.usd => CreateCarRequestPriceCurrencyEnum.USD,
        ListingCurrency.eur => CreateCarRequestPriceCurrencyEnum.EUR,
      },
      mileage: int.parse(commercial.mileage),
      mileageUnit: commercial.mileageUnit == ListingMileageUnit.km
          ? CreateCarRequestMileageUnitEnum.km
          : CreateCarRequestMileageUnitEnum.mi,
      color: contact.colorName!.trim(),
      fuelType: fuelType,
      transmission: transmission,
      condition: switch (commercial.condition!) {
        ListingCondition.newVehicle => CreateCarRequestConditionEnum.NEW,
        ListingCondition.used => CreateCarRequestConditionEnum.USED,
        ListingCondition.certifiedPreOwned =>
          CreateCarRequestConditionEnum.CERTIFIED_PRE_OWNED,
      },
      bodyType: draft.vehicle.categoryName,
      generationId: draft.vehicle.generationId,
      modificationId: draft.vehicle.modificationId,
      drivetrain: draft.vehicle.gearName,
      engineSize: _engineSizeCc(draft.vehicle.engineSize),
      horsepower: int.tryParse(draft.vehicle.horsepower.trim()),
      batteryCapacity: double.tryParse(
        draft.vehicle.batteryCapacity.trim().replaceAll(',', '.'),
      ),
      doors: int.tryParse(draft.vehicle.doors.trim()),
      seats: int.tryParse(draft.vehicle.seats.trim()),
      description: _optional(contact.description),
      // By-order cars are not in a city yet ("Xaricdən gətirilir").
      location: commercial.availableByOrder ? null : _optional(contact.location),
      country: 'AZ',
      contactName: contact.contactName.trim(),
      contactPhone: normalizeAzPhone(contact.contactPhone),
      contactEmail: _optional(contact.contactEmail),
      imageUrls: images.map((item) => item.publicUrl!).toList(),
      videoUrl: videos.firstOrNull?.publicUrl,
      imageDimensions: images
          .map(
            (item) => ImageDimension(
              url: item.publicUrl,
              width: item.width,
              height: item.height,
            ),
          )
          .toList(),
      availableByOrder: commercial.availableByOrder,
      customsIncluded: commercial.availableByOrder
          ? commercial.customsIncluded
          : null,
      bakuDeliveryPrice: commercial.bakuDelivery,
      bakuDeliveryPriceCurrency: commercial.bakuDelivery == null
          ? null
          : switch (commercial.bakuDeliveryCurrency) {
              ListingCurrency.azn =>
                CreateCarRequestBakuDeliveryPriceCurrencyEnum.AZN,
              ListingCurrency.usd =>
                CreateCarRequestBakuDeliveryPriceCurrencyEnum.USD,
              ListingCurrency.eur =>
                CreateCarRequestBakuDeliveryPriceCurrencyEnum.EUR,
            },
      barterPossible: commercial.barterPossible,
      creditAvailable: commercial.creditAvailable,
      marketId: disclosure.marketId,
      extras: disclosure.extraIds.isEmpty ? null : disclosure.extraIds,
      hasHit: disclosure.hasHit,
      painted: disclosure.painted,
      forParts: disclosure.forParts,
      vin: _optional(disclosure.vin),
    );
  }

  static String? _optional(String value) {
    final trimmed = value.trim();
    return trimmed.isEmpty ? null : trimmed;
  }

  /// Litres, as typed (e.g. "2.0") → cc for the backend — same conversion
  /// as web's listingFormSchema (`Number(f.engineSize) * 1000`).
  static int? _engineSizeCc(String liters) {
    final parsed = double.tryParse(liters.trim().replaceAll(',', '.'));
    if (parsed == null || parsed <= 0) return null;
    return (parsed * 1000).round();
  }
}
