import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:dio/dio.dart';

abstract interface class SalonRemoteDataSource {
  Future<DealerSalonResponse> getSalon();

  Future<DealerSalonResponse> saveDraft(SalonProfileRequest request);

  Future<DealerSalonResponse> submit(SalonProfileRequest request);

  Future<DealerSalonResponse> activate();

  Future<DealerSalonResponse> deactivate();
}

final class ApiSalonRemoteDataSource implements SalonRemoteDataSource {
  const ApiSalonRemoteDataSource(this._api);

  final MobileDealerSalonApi _api;

  @override
  Future<DealerSalonResponse> getSalon() => _require(_api.getSalon());

  @override
  Future<DealerSalonResponse> saveDraft(SalonProfileRequest request) =>
      _require(_api.saveDraft(salonProfileRequest: request));

  @override
  Future<DealerSalonResponse> submit(SalonProfileRequest request) =>
      _require(_api.submit(salonProfileRequest: request));

  @override
  Future<DealerSalonResponse> activate() => _require(_api.activate());

  @override
  Future<DealerSalonResponse> deactivate() => _require(_api.deactivate());

  Future<DealerSalonResponse> _require(
    Future<Response<DealerSalonResponse>> call,
  ) async {
    final data = (await call).data;
    if (data == null) throw const FormatException('Empty salon response');
    return data;
  }
}
