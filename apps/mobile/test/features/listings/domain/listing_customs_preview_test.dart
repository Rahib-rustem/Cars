import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/listings/data/listing_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/listings/data/listing_repository_impl.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_commercial_details.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_customs_preview.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_vehicle_selection.dart';

/// By-order form (2026-11-04): web's useCustomsDutyPreview rules for when the
/// system's estimate can be asked, and what the app sends for it.
void main() {
  const byOrder = ListingDraft(
    year: 2020,
    vehicle: ListingVehicleSelection(fuelTypeName: 'Benzin', engineSize: '2.0'),
    commercial: ListingCommercialDetails(
      price: '27000',
      currency: ListingCurrency.usd,
      availableByOrder: true,
    ),
  );

  group('ListingCustomsQuery.fromDraft', () {
    test(
      'a by-order draft with year, fuel, engine and price asks for "other countries"',
      () {
        final query = ListingCustomsQuery.fromDraft(byOrder)!;
        expect(query.fuelType, 'GASOLINE');
        expect(query.engineSizeCc, 2000);
        expect(query.year, 2020);
        expect(query.price, 27000);
        expect(query.currency, ListingCurrency.usd);
        expect(query.origin, ListingCustomsOrigin.other);
      },
    );

    test('nothing for an in-stock listing or while a field is missing', () {
      ListingDraft withCommercial(ListingCommercialDetails c) =>
          byOrder.copyWith(commercial: c);
      expect(
        ListingCustomsQuery.fromDraft(
          withCommercial(byOrder.commercial.copyWith(availableByOrder: false)),
        ),
        isNull,
      );
      expect(
        ListingCustomsQuery.fromDraft(
          withCommercial(byOrder.commercial.copyWith(price: '')),
        ),
        isNull,
      );
      expect(
        ListingCustomsQuery.fromDraft(
          byOrder.copyWith(
            vehicle: const ListingVehicleSelection(fuelTypeName: 'Benzin'),
          ),
        ),
        isNull,
      );
    });

    test('an electric car needs no engine size', () {
      final query = ListingCustomsQuery.fromDraft(
        byOrder.copyWith(
          vehicle: const ListingVehicleSelection(fuelTypeName: 'Elektro'),
        ),
      );
      expect(query?.fuelType, 'ELECTRIC');
      expect(query?.engineSizeCc, isNull);
    });

    test('changing the origin is a new question', () {
      final freeTrade = ListingCustomsQuery.fromDraft(
        byOrder.copyWith(
          commercial: byOrder.commercial.copyWith(
            customsOrigin: ListingCustomsOrigin.freeTrade,
          ),
        ),
      );
      expect(freeTrade?.origin, ListingCustomsOrigin.freeTrade);
      expect(freeTrade == ListingCustomsQuery.fromDraft(byOrder), isFalse);
    });
  });

  test(
    'the repository sends the web form\'s request and returns the total',
    () async {
      final remote = _Remote();
      final result = await ListingRepositoryImpl(remote, const FailureMapper())
          .customsPreview(
            ListingCustomsQuery.fromDraft(
              byOrder.copyWith(
                commercial: byOrder.commercial.copyWith(
                  customsOrigin: ListingCustomsOrigin.freeTrade,
                ),
              ),
            )!,
          );

      expect((result as Success<ListingCustomsPreview>).value.totalAzn, 11000);
      final sent = remote.sent!;
      expect(sent.fuelType, CustomsDutyRequestFuelTypeEnum.GASOLINE);
      expect(sent.engineSize, 2000);
      expect(sent.year, 2020);
      expect(sent.price, 27000);
      expect(sent.priceCurrency, CustomsDutyRequestPriceCurrencyEnum.USD);
      expect(sent.origin, CustomsDutyRequestOriginEnum.FREE_TRADE);
    },
  );

  test('a failing calculator is a Failure, not a made-up figure', () async {
    final result = await ListingRepositoryImpl(
      _Remote(fail: true),
      const FailureMapper(),
    ).customsPreview(ListingCustomsQuery.fromDraft(byOrder)!);
    expect(result, isA<Failure<ListingCustomsPreview>>());
  });
}

final class _Remote implements ListingRemoteDataSource {
  _Remote({this.fail = false});

  final bool fail;
  CustomsDutyRequest? sent;

  @override
  Future<CustomsDutyEstimate> customsPreview(CustomsDutyRequest request) async {
    sent = request;
    if (fail) throw StateError('503');
    return CustomsDutyEstimate(totalAzn: 11000);
  }

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}
