import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

abstract interface class DashboardRemoteDataSource {
  Future<DealerStatsResponse> getStats({String period = '7d'});

  Future<ListingDailyStatsResponse> getListingStats(int id, {int days = 30});

  Future<List<MobileDashboardListingResponse>> getRecentListings();

  Future<List<DashboardInquiryResponse>> getRecentInquiries();
}

final class ApiDashboardRemoteDataSource implements DashboardRemoteDataSource {
  const ApiDashboardRemoteDataSource(this._api);

  final MobileDashboardApi _api;

  @override
  Future<DealerStatsResponse> getStats({String period = '7d'}) async {
    final data = (await _api.stats(period: period)).data;
    if (data == null) {
      throw const FormatException('Empty dashboard stats response');
    }
    return data;
  }

  @override
  Future<ListingDailyStatsResponse> getListingStats(
    int id, {
    int days = 30,
  }) async {
    final data = (await _api.listingStats(id: id, days: days)).data;
    if (data == null) {
      throw const FormatException('Empty listing stats response');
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
