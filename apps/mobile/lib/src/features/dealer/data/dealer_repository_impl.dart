import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/data/catalog_listing_mapper.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_page.dart';
import 'package:avtoline_mobile/src/features/dealer/data/dealer_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_make.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_page.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_profile.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_repository.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_summary.dart';

final class DealerRepositoryImpl implements DealerRepository {
  const DealerRepositoryImpl(this._remote, this._failureMapper);

  final DealerRemoteDataSource _remote;
  final FailureMapper _failureMapper;

  @override
  Future<Result<DealerProfile>> getProfile(String slug) async {
    try {
      return Success(_map(await _remote.getProfile(slug)));
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  @override
  Future<Result<DealerPage>> getDealers({
    String? search,
    int page = 0,
    int size = 12,
  }) async {
    try {
      final response = await _remote.getDealers(
        search: search,
        page: page,
        size: size,
      );
      return Success(
        DealerPage(
          items: (response.items ?? const []).map(_mapSummary).toList(),
          page: response.page ?? page,
          totalPages: response.totalPages ?? 0,
          totalItems: response.totalItems ?? 0,
          hasNextPage: response.hasNextPage ?? false,
        ),
      );
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  DealerSummary _mapSummary(MobileDealerSummaryResponse source) {
    final id = source.id;
    if (id == null) throw const FormatException('Dealer id is missing');
    return DealerSummary(
      id: id,
      companyName: source.companyName?.trim() ?? '',
      slug: source.slug ?? '',
      businessType: source.businessType,
      tagline: source.tagline,
      description: source.description,
      logoUrl: source.logoUrl,
      coverPhotoUrl: source.coverPhotoUrl,
      address: source.address,
      city: source.city,
      verified: source.verified ?? false,
      officialRepresentative: source.officialRepresentative ?? false,
      activeListingCount: source.activeListingCount ?? 0,
    );
  }

  DealerProfile _map(MobileDealerProfileResponse source) {
    final id = source.id;
    if (id == null) throw const FormatException('Dealer id is missing');
    return DealerProfile(
      id: id,
      companyName: source.companyName?.trim() ?? '',
      slug: source.slug ?? '',
      businessType: source.businessType,
      description: source.description,
      tagline: source.tagline,
      logoUrl: source.logoUrl,
      coverPhotoUrl: source.coverPhotoUrl,
      address: source.address,
      city: source.city,
      country: source.country,
      phone: source.phone,
      whatsapp: source.whatsapp,
      workingHours: source.workingHours,
      verified: source.verified ?? false,
      officialRepresentative: source.officialRepresentative ?? false,
      activeListingCount: source.activeListingCount ?? 0,
    );
  }

  @override
  Future<Result<CatalogPage>> getDealerListings({
    required int dealerId,
    String? make,
    int page = 0,
    int size = 12,
  }) async {
    try {
      final response = await _remote.getDealerListings(
        dealerId: dealerId,
        make: make,
        page: page,
        size: size,
      );
      return Success(
        CatalogPage(
          items: (response.items ?? const []).map(mapCatalogListing).toList(),
          page: response.page ?? page,
          totalPages: response.totalPages ?? 0,
          totalItems: response.totalItems ?? 0,
          hasNextPage: response.hasNextPage ?? false,
        ),
      );
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  @override
  Future<Result<List<DealerMake>>> getDealerMakes(int dealerId) async {
    try {
      final rows = await _remote.getDealerMakes(dealerId);
      return Success([
        for (final row in rows)
          if (row.make?.trim().isNotEmpty == true)
            DealerMake(make: row.make!.trim(), count: row.count ?? 0),
      ]);
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }
}
