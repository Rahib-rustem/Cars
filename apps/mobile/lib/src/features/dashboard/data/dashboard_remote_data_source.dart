import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

abstract interface class DashboardRemoteDataSource {
  Future<DealerStatsResponse> getStats();

  Future<List<MobileDashboardListingResponse>> getRecentListings();

  Future<List<DashboardInquiryResponse>> getRecentInquiries();
}

final class ApiDashboardRemoteDataSource implements DashboardRemoteDataSource {
  const ApiDashboardRemoteDataSource(this._api);

  final MobileDashboardApi _api;

  @override
  Future<DealerStatsResponse> getStats() async {
    final data = (await _api.stats()).data;
    if (data == null) {
      throw const FormatException('Empty dashboard stats response');
    }
    return data;
  }

  @override
  Future<List<MobileDashboardListingResponse>> getRecentListings() async {
    final data = (await _api.recentListings(pageable: Pageable())).data;
    return data?.content ?? const [];
  }

  @override
  Future<List<DashboardInquiryResponse>> getRecentInquiries() async {
    final data = (await _api.recentInquiries(pageable: Pageable())).data;
    return data?.content ?? const [];
  }
}
