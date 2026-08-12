import 'package:dio/dio.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';

final class FailureMapper {
  const FailureMapper();

  AppFailure from(Object error) {
    if (error is! DioException) return const UnexpectedFailure();

    if (error.type == DioExceptionType.connectionError ||
        error.type == DioExceptionType.connectionTimeout ||
        error.type == DioExceptionType.receiveTimeout ||
        error.type == DioExceptionType.sendTimeout) {
      return const NetworkFailure();
    }

    final statusCode = error.response?.statusCode;
    final code = _errorCode(error.response?.data);
    if (statusCode == 401) {
      return UnauthorizedFailure(code: code ?? 'auth.unauthorized');
    }
    if (statusCode != null) {
      return ServerFailure(
        code: code ?? 'http.$statusCode',
        statusCode: statusCode,
      );
    }
    return const UnexpectedFailure();
  }

  String? _errorCode(Object? data) {
    if (data case {'code': final String code}) return code;
    return null;
  }
}
