sealed class AppFailure {
  const AppFailure({required this.code, this.statusCode});

  final String code;
  final int? statusCode;
}

final class NetworkFailure extends AppFailure {
  const NetworkFailure() : super(code: 'network.unavailable');
}

final class UnauthorizedFailure extends AppFailure {
  const UnauthorizedFailure({super.code = 'auth.unauthorized'})
    : super(statusCode: 401);
}

final class ServerFailure extends AppFailure {
  const ServerFailure({required super.code, required super.statusCode});
}

final class UnexpectedFailure extends AppFailure {
  const UnexpectedFailure() : super(code: 'unexpected');
}

/// Caught client-side before any request goes out — never something the
/// server rejected.
final class ValidationFailure extends AppFailure {
  const ValidationFailure({required super.code});
}
