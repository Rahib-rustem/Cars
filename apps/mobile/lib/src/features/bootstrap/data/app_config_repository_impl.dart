import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/bootstrap/domain/app_config.dart';
import 'package:avtoline_mobile/src/features/bootstrap/domain/app_config_repository.dart';
import 'package:avtoline_mobile/src/features/bootstrap/data/app_config_remote_data_source.dart';

final class AppConfigRepositoryImpl implements AppConfigRepository {
  const AppConfigRepositoryImpl(this._remote, this._failureMapper);

  final AppConfigRemoteDataSource _remote;
  final FailureMapper _failureMapper;

  @override
  Future<Result<AppConfig>> fetch({
    required String platform,
    required String appVersion,
  }) async {
    try {
      final response = await _remote.fetch(
        platform: platform,
        appVersion: appVersion,
      );
      return Success(_toDomain(response));
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  AppConfig _toDomain(MobileAppConfigResponse response) {
    return AppConfig(
      platform: response.platform ?? 'unknown',
      minimumSupportedVersion: response.minimumSupportedVersion ?? '0.0.0',
      updateRequired: response.updateRequired ?? false,
      maintenance: response.maintenance ?? false,
      maintenanceMessage: response.maintenanceMessage,
      storeUri: _parseOptionalUri(response.storeUrl),
    );
  }

  Uri? _parseOptionalUri(String? value) {
    if (value == null || value.isEmpty) return null;
    return Uri.tryParse(value);
  }
}
