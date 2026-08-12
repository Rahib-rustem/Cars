import '../../../core/result/result.dart';
import 'app_config.dart';

abstract interface class AppConfigRepository {
  Future<Result<AppConfig>> fetch({
    required String platform,
    required String appVersion,
  });
}
