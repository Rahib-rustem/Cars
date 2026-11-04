import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_repository.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_commercial_details.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_contact_details.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft_store.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_price_assessment.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_repository.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_vehicle_disclosure.dart';
import 'package:avtoline_mobile/src/features/listings/domain/managed_listing_page.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_form_controller.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_commercial_section.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_customs_preview.dart';

/// Web/mobile parity (2026-10-24): the app warns about a price far outside
/// comparable listings exactly like web's create/edit form
/// (usePriceAssessment + PriceOutlierWarning) — same inputs, same debounce,
/// same server answer, same text.
const _palisade = ListingDraft(
  makeId: '1',
  makeName: 'Hyundai',
  modelId: '3605',
  modelName: 'Palisade',
  year: 2022,
  commercial: ListingCommercialDetails(price: '9000', mileage: '40000'),
  contact: ListingContactDetails(location: 'Bakı'),
);

const _outlier = ListingPriceAssessment(
  available: true,
  outlier: true,
  lowerBound: 60000,
  upperBound: 90000,
  currency: 'AZN',
);

const _delay = Duration(milliseconds: 20);

Future<void> _settle() => Future<void>.delayed(_delay * 3);

void main() {
  group('ListingPriceAssessmentQuery — web usePriceAssessment inputs', () {
    test('nothing to ask until make, model, year and a positive price', () {
      expect(
        ListingPriceAssessmentQuery.fromDraft(const ListingDraft()),
        isNull,
      );
      expect(
        ListingPriceAssessmentQuery.fromDraft(
          _palisade.copyWith(
            commercial: _palisade.commercial.copyWith(price: '0'),
          ),
        ),
        isNull,
      );
      expect(ListingPriceAssessmentQuery.fromDraft(_palisade), isNotNull);
    });

    test('condition from mileage like deriveConditionFromMileage', () {
      ListingPriceAssessmentQuery q(String mileage) =>
          ListingPriceAssessmentQuery.fromDraft(
            _palisade.copyWith(
              commercial: _palisade.commercial.copyWith(mileage: mileage),
            ),
          )!;
      expect(q('0').isNew, isTrue);
      expect(q('40000').isNew, isFalse);
      expect(q('').isNew, isFalse); // empty → USED, as on web
    });

    test('carries city and hit / painted / for-parts', () {
      final query = ListingPriceAssessmentQuery.fromDraft(
        _palisade.copyWith(
          disclosure: const ListingVehicleDisclosure(
            hasHit: true,
            forParts: true,
          ),
        ),
      )!;
      expect(query.location, 'Bakı');
      expect(query.hasHit, isTrue);
      expect(query.painted, isFalse);
      expect(query.forParts, isTrue);
      expect(query.price, 9000);
      expect(query.currency, ListingCurrency.azn);
    });
  });

  group('warning condition and money format', () {
    test('only a real outlier with both bounds and a currency warns', () {
      expect(_outlier.showsWarning, isTrue);
      expect(
        const ListingPriceAssessment(
          available: true,
          outlier: false,
        ).showsWarning,
        isFalse,
      );
      expect(
        const ListingPriceAssessment(
          available: false,
          outlier: true,
          lowerBound: 1,
          upperBound: 2,
          currency: 'AZN',
        ).showsWarning,
        isFalse,
      );
    });

    test('formats like web formatPrice: non-breaking-space groups + code', () {
      expect(formatListingPriceLikeWeb(60000, 'AZN'), '60 000 AZN');
      expect(formatListingPriceLikeWeb(1234567.6, 'USD'), '1 234 568 USD');
    });
  });

  group('ListingFormController price check', () {
    test('asks once, after the debounce, with the draft\'s inputs', () async {
      final listings = _Listings();
      final controller = _controller(listings);
      await controller.updateCommercial(_palisade.commercial);

      expect(listings.queries, isEmpty); // not before the debounce
      await _settle();

      expect(listings.queries, hasLength(1));
      expect(listings.queries.single.make, 'Hyundai');
      expect(controller.priceAssessment?.showsWarning, isTrue);
    });

    test('typing fast sends only the last price', () async {
      final listings = _Listings();
      final controller = _controller(listings);
      for (final price in ['9', '90', '900', '9000']) {
        await controller.updateCommercial(
          _palisade.commercial.copyWith(price: price),
        );
      }
      await _settle();

      expect(listings.queries.map((q) => q.price), [9000]);
    });

    test(
      'a late answer for an old price never overwrites the new one',
      () async {
        final listings = _Listings(manual: true);
        final controller = _controller(listings);
        await controller.updateCommercial(_palisade.commercial);
        await _settle();
        await controller.updateCommercial(
          _palisade.commercial.copyWith(price: '75000'),
        );
        await _settle();

        listings.pending[1].complete(
          const Success(
            ListingPriceAssessment(available: true, outlier: false),
          ),
        );
        listings.pending[0].complete(const Success(_outlier)); // stale
        await _settle();

        expect(controller.priceAssessment?.showsWarning, isFalse);
      },
    );

    test('a failed check shows no warning', () async {
      final listings = _Listings(fail: true);
      final controller = _controller(listings);
      await controller.updateCommercial(_palisade.commercial);
      await _settle();

      expect(listings.queries, hasLength(1));
      expect(controller.priceAssessment, isNull);
    });
  });

  testWidgets('the commercial section shows web\'s outlier text', (
    tester,
  ) async {
    final controller = _controller(_Listings());
    controller.priceAssessment = _outlier;

    await tester.pumpWidget(
      MaterialApp(
        locale: const Locale('az'),
        localizationsDelegates: AppLocalizations.localizationsDelegates,
        supportedLocales: AppLocalizations.supportedLocales,
        home: Scaffold(
          body: SingleChildScrollView(
            child: ListingCommercialSection(controller: controller),
          ),
        ),
      ),
    );

    expect(find.byKey(const Key('listingPriceOutlierWarning')), findsOneWidget);
    expect(
      find.text(
        'Qiymət bənzər elanların 60 000 AZN–90 000 AZN aralığından '
        'kənardadır. Elan moderasiyaya göndəriləcək.',
      ),
      findsOneWidget,
    );

    controller.priceAssessment = const ListingPriceAssessment(
      available: true,
      outlier: false,
    );
    await tester.pumpWidget(
      MaterialApp(
        locale: const Locale('az'),
        localizationsDelegates: AppLocalizations.localizationsDelegates,
        supportedLocales: AppLocalizations.supportedLocales,
        home: Scaffold(
          body: SingleChildScrollView(
            child: ListingCommercialSection(
              key: const Key('again'),
              controller: controller,
            ),
          ),
        ),
      ),
    );
    expect(find.byKey(const Key('listingPriceOutlierWarning')), findsNothing);
  });
}

ListingFormController _controller(_Listings listings) {
  final controller = ListingFormController(
    ownerId: 42,
    catalog: _NoCatalog(),
    drafts: _Drafts(),
    listings: listings,
    autoSelectDelay: Duration.zero,
    priceAssessmentDelay: _delay,
  );
  controller.draft = _palisade.copyWith(
    commercial: const ListingCommercialDetails(),
  );
  return controller;
}

final class _Listings implements ListingRepository {
  _Listings({this.manual = false, this.fail = false});

  final bool manual;
  final bool fail;
  final queries = <ListingPriceAssessmentQuery>[];
  final pending = <Completer<Result<ListingPriceAssessment>>>[];

  @override
  Future<Result<ListingCustomsPreview>> customsPreview(
    ListingCustomsQuery query,
  ) async => const Success(ListingCustomsPreview(totalAzn: 11000));

  @override
  Future<Result<ListingPriceAssessment>> assessPrice(
    ListingPriceAssessmentQuery query,
  ) {
    queries.add(query);
    if (manual) {
      final completer = Completer<Result<ListingPriceAssessment>>();
      pending.add(completer);
      return completer.future;
    }
    return Future.value(
      fail ? const Failure(NetworkFailure()) : const Success(_outlier),
    );
  }

  @override
  Future<Result<ListingDraft>> editDraft(int listingId) =>
      throw UnimplementedError();

  @override
  Future<Result<ManagedListingPage>> mine({int page = 0, int size = 20}) =>
      throw UnimplementedError();

  @override
  Future<Result<CarResponse>> save({
    required CreateCarRequest request,
    required String submissionKey,
    int? listingId,
  }) => throw UnimplementedError();
}

final class _Drafts implements ListingDraftStore {
  @override
  Future<void> clear(int ownerId, {int? listingId}) async {}

  @override
  Future<void> clearAllForOwner(int ownerId) async {}

  @override
  Future<ListingDraft?> read(int ownerId, {int? listingId}) async => null;

  @override
  Future<void> write(int ownerId, ListingDraft draft, {int? listingId}) async {}
}

/// The price check never touches the catalog.
final class _NoCatalog implements ListingCatalogRepository {
  @override
  dynamic noSuchMethod(Invocation invocation) =>
      throw StateError('catalog not expected: ${invocation.memberName}');
}
