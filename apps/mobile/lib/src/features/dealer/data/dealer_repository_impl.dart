import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/dealer/data/dealer_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_profile.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_repository.dart';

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

  DealerProfile _map(MobileDealerProfileResponse source) {
    final id = source.id;
    if (id == null) throw const FormatException('Dealer id is missing');
    return DealerProfile(
      id: id,
      companyName: source.companyName?.trim() ?? '',
      slug: source.slug ?? '',
      businessType: source.businessType,
      description: source.description,
      logoUrl: source.logoUrl,
      coverPhotoUrl: source.coverPhotoUrl,
      address: source.address,
      city: source.city,
      country: source.country,
      phone: source.phone,
      whatsapp: source.whatsapp,
      workingHours: source.workingHours,
      verified: source.verified ?? false,
      activeListingCount: source.activeListingCount ?? 0,
    );
  }
}
