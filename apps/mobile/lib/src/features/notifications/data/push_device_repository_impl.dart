import 'package:avtoline_mobile/src/core/device/app_device_provider.dart';
import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/notifications/data/push_device_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/push_device_repository.dart';

final class PushDeviceRepositoryImpl implements PushDeviceRepository {
  const PushDeviceRepositoryImpl(this._remote, this._devices, this._failures);

  final PushDeviceRemoteDataSource _remote;
  final AppDeviceProvider _devices;
  final FailureMapper _failures;

  @override
  Future<Result<void>> register({
    required String token,
    required String locale,
  }) async {
    try {
      await _remote.register(
        device: await _devices.get(),
        token: token,
        locale: locale,
      );
      return const Success(null);
    } on Object catch (error) {
      return Failure(_failures.from(error));
    }
  }

  @override
  Future<Result<void>> revoke() async {
    try {
      await _remote.revoke((await _devices.get()).id);
      return const Success(null);
    } on Object catch (error) {
      return Failure(_failures.from(error));
    }
  }
}
