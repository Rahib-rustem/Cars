import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/dashboard/data/stats_mapping.dart';
import 'package:avtoline_mobile/src/features/listings/data/listing_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_price_assessment.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_repository.dart';
import 'package:avtoline_mobile/src/features/listings/domain/managed_listing.dart';
import 'package:avtoline_mobile/src/features/listings/domain/managed_listing_page.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_commercial_details.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_contact_details.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_asset.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_draft_item.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_customs_preview.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_vehicle_selection.dart';

final class ListingRepositoryImpl implements ListingRepository {
  const ListingRepositoryImpl(this._remote, this._failureMapper);

  final ListingRemoteDataSource _remote;
  final FailureMapper _failureMapper;

  @override
  Future<Result<ListingCustomsPreview>> customsPreview(
    ListingCustomsQuery query,
  ) async {
    try {
      final answer = await _remote.customsPreview(
        CustomsDutyRequest(
          fuelType: CustomsDutyRequestFuelTypeEnum.values.byName(
            query.fuelType,
          ),
          engineSize: query.engineSizeCc,
          year: query.year,
          price: query.price,
          priceCurrency: switch (query.currency) {
            ListingCurrency.azn => CustomsDutyRequestPriceCurrencyEnum.AZN,
            ListingCurrency.usd => CustomsDutyRequestPriceCurrencyEnum.USD,
            ListingCurrency.eur => CustomsDutyRequestPriceCurrencyEnum.EUR,
          },
          origin: switch (query.origin) {
            ListingCustomsOrigin.other => CustomsDutyRequestOriginEnum.OTHER,
            ListingCustomsOrigin.freeTrade =>
              CustomsDutyRequestOriginEnum.FREE_TRADE,
          },
        ),
      );
      return Success(ListingCustomsPreview(totalAzn: answer.totalAzn!));
    } catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  @override
  Future<Result<ListingPriceAssessment>> assessPrice(
    ListingPriceAssessmentQuery query,
  ) async {
    try {
      final answer = await _remote.assessPrice(
        PriceAssessmentRequest(
          make: query.make,
          model: query.model,
          year: query.year,
          condition: query.isNew
              ? PriceAssessmentRequestConditionEnum.NEW
              : PriceAssessmentRequestConditionEnum.USED,
          price: query.price,
          priceCurrency: switch (query.currency) {
            ListingCurrency.azn => PriceAssessmentRequestPriceCurrencyEnum.AZN,
            ListingCurrency.usd => PriceAssessmentRequestPriceCurrencyEnum.USD,
            ListingCurrency.eur => PriceAssessmentRequestPriceCurrencyEnum.EUR,
          },
          location: query.location,
          hasHit: query.hasHit,
          painted: query.painted,
          forParts: query.forParts,
        ),
      );
      return Success(
        ListingPriceAssessment(
          available: answer.available ?? false,
          outlier: answer.outlier ?? false,
          lowerBound: answer.lowerBound,
          upperBound: answer.upperBound,
          currency: answer.currency?.value,
        ),
      );
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  @override
  Future<Result<ListingDraft>> editDraft(int listingId) async {
    try {
      return Success(_editDraft(await _remote.forEditing(listingId)));
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  ListingDraft _editDraft(CarResponse source) {
    if (source.id == null || source.makeId == null || source.modelId == null) {
      throw const FormatException('Listing catalog identity is missing');
    }
    final media = [...?source.media]
      ..sort(
        (left, right) =>
            (left.displayOrder ?? 0).compareTo(right.displayOrder ?? 0),
      );
    return ListingDraft(
      listingId: source.id,
      makeId: source.makeId,
      makeName: source.make,
      modelId: source.modelId,
      modelName: source.model,
      year: source.year,
      vehicle: ListingVehicleSelection(
        generationId: source.generationId,
        generationName: source.generationName,
        categoryName: source.bodyType,
        fuelTypeName: source.fuelType?.value,
        transmissionName: source.transmission?.value,
        modificationId: source.modificationId,
        modificationName: source.modificationName,
        engineSize: _litersFromCc(source.engineSize),
        horsepower: source.horsepower?.toString() ?? '',
        batteryCapacity: source.batteryCapacity?.toString() ?? '',
        doors: source.doors?.toString() ?? '',
        seats: source.seats?.toString() ?? '',
      ),
      commercial: ListingCommercialDetails(
        price: source.price?.toString() ?? '',
        currency: _currency(source.priceCurrency),
        mileage: source.mileage?.toString() ?? '',
        mileageUnit: source.mileageUnit == CarResponseMileageUnitEnum.mi
            ? ListingMileageUnit.mi
            : ListingMileageUnit.km,
        condition: switch (source.condition) {
          CarResponseConditionEnum.NEW => ListingCondition.newVehicle,
          CarResponseConditionEnum.USED => ListingCondition.used,
          CarResponseConditionEnum.CERTIFIED_PRE_OWNED =>
            ListingCondition.certifiedPreOwned,
          null => null,
        },
        availableByOrder: source.availableByOrder ?? false,
        customsOrigin:
            source.customsOrigin == CarResponseCustomsOriginEnum.FREE_TRADE
            ? ListingCustomsOrigin.freeTrade
            : ListingCustomsOrigin.other,
      ),
      contact: ListingContactDetails(
        colorName: source.color,
        contactName: source.contactName ?? '',
        contactPhone: source.contactPhone ?? '',
        contactEmail: source.contactEmail ?? '',
        location: source.location ?? '',
        description: source.description ?? '',
      ),
      media: media.map(_existingMedia).toList(),
    );
  }

  ListingMediaDraftItem _existingMedia(MediaItem source) {
    final url = source.url;
    final id = source.id;
    if (url == null || url.isEmpty || id == null || source.mediaType == null) {
      throw const FormatException('Incomplete listing media');
    }
    final video = source.mediaType == MediaItemMediaTypeEnum.VIDEO;
    return ListingMediaDraftItem(
      asset: ListingMediaAsset(
        localId: 'existing-$id',
        path: '',
        filename: url.split('/').last,
        contentType: video ? 'video/mp4' : 'image/jpeg',
        sizeBytes: 1,
        type: video ? ListingMediaType.video : ListingMediaType.image,
        origin: ListingMediaOrigin.existingListing,
      ),
      publicUrl: url,
      width: source.width,
      height: source.height,
    );
  }

  /// cc → litres, formatted the same way web's `ccToLiters` does: whole
  /// litres show with no decimal ("2"), fractional ones round to 1dp ("2.5").
  static String _litersFromCc(int? cc) {
    if (cc == null) return '';
    final liters = cc / 1000;
    return liters == liters.roundToDouble()
        ? liters.toStringAsFixed(0)
        : liters.toStringAsFixed(1);
  }

  ListingCurrency _currency(CarResponsePriceCurrencyEnum? value) =>
      switch (value) {
        CarResponsePriceCurrencyEnum.USD => ListingCurrency.usd,
        CarResponsePriceCurrencyEnum.EUR => ListingCurrency.eur,
        _ => ListingCurrency.azn,
      };

  @override
  Future<Result<ManagedListingPage>> mine({int page = 0, int size = 20}) async {
    try {
      final response = await _remote.mine(page: page, size: size);
      return Success(
        ManagedListingPage(
          items: (response.items ?? const []).map(_managedListing).toList(),
          page: response.page ?? page,
          totalItems: response.totalItems ?? 0,
          hasNextPage: response.hasNextPage ?? false,
        ),
      );
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  ManagedListing _managedListing(CarResponse source) {
    final id = source.id;
    final status = source.status;
    if (id == null || status == null) {
      throw const FormatException('Incomplete managed listing');
    }
    return ManagedListing(
      id: id,
      make: source.make?.trim() ?? '',
      model: source.model?.trim() ?? '',
      status: switch (status) {
        CarResponseStatusEnum.DRAFT => ManagedListingStatus.draft,
        CarResponseStatusEnum.PENDING_REVIEW =>
          ManagedListingStatus.pendingReview,
        CarResponseStatusEnum.ACTIVE => ManagedListingStatus.active,
        CarResponseStatusEnum.SOLD => ManagedListingStatus.sold,
        CarResponseStatusEnum.REJECTED => ManagedListingStatus.rejected,
        CarResponseStatusEnum.ARCHIVED => ManagedListingStatus.archived,
        CarResponseStatusEnum.EXPIRED => ManagedListingStatus.expired,
      },
      year: source.year,
      price: source.price,
      currency: source.priceCurrency?.value,
      primaryImageUrl: source.primaryImageUrl,
      rejectionReason: source.rejectionReason?.trim(),
      createdAt: source.createdAt,
      bumpedAt: source.bumpedAt,
      stats30d: mapStatsTotals(source.stats30d),
      createdByName: source.createdByName,
      marketPrice: mapMarketPrice(source.marketPrice),
    );
  }

  /// `available=false` (too few similar listings) maps to nothing at all.
  static ListingMarketPrice? mapMarketPrice(MarketPrice? source) {
    if (source == null || source.available != true) return null;
    final median = source.median;
    final position = switch (source.position) {
      MarketPricePositionEnum.BELOW => MarketPosition.below,
      MarketPricePositionEnum.MARKET => MarketPosition.market,
      MarketPricePositionEnum.ABOVE => MarketPosition.above,
      _ => null,
    };
    if (median == null || position == null) return null;
    return ListingMarketPrice(
      position: position,
      median: median,
      comparableCount: source.comparableCount ?? 0,
      currency: source.currency?.value,
    );
  }

  @override
  Future<Result<CarResponse>> save({
    required CreateCarRequest request,
    required String submissionKey,
    int? listingId,
  }) async {
    try {
      return Success(
        listingId == null
            ? await _remote.create(request, submissionKey)
            : await _remote.update(listingId, request),
      );
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }
}
