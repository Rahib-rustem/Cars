import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_profile.dart';

abstract interface class DealerRepository {
  Future<Result<DealerProfile>> getProfile(String slug);
}
