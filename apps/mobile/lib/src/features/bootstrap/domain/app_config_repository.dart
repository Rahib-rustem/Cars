import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/bootstrap/domain/app_config.dart';

abstract interface class AppConfigRepository {
  Future<Result<AppConfig>> fetch({
    required String platform,
    required String appVersion,
  });
}
