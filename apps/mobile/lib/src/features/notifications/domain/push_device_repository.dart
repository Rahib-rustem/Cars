import 'package:avtoline_mobile/src/core/result/result.dart';

abstract interface class PushDeviceRepository {
  Future<Result<void>> register({
    required String token,
    required String locale,
  });

  Future<Result<void>> revoke();
}
