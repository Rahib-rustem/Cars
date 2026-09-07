import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

abstract interface class BusinessApplicationRemoteDataSource {
  /// Null (mapped from the API's 204 No Content) when the caller has never
  /// applied.
  Future<BusinessApplicationResponse?> getApplication();

  Future<BusinessApplicationResponse> submit({
    required String applicantName,
    required String companyName,
    String? tagline,
    String? taxId,
    String? businessRegNo,
    String? phone,
    String? address,
    List<String>? addresses,
    String? city,
    String? website,
    String? contactEmail,
    String? workingHours,
    String? about,
    String? logoUrl,
    List<String>? coverPhotoUrls,
    bool offersFinancing = false,
    bool offersTradeIn = false,
    bool offersWarranty = false,
    bool offersTestDrive = false,
    required List<String> makes,
    String? whatsapp,
    bool officialRequested = false,
  });
}

final class ApiBusinessApplicationRemoteDataSource
    implements BusinessApplicationRemoteDataSource {
  const ApiBusinessApplicationRemoteDataSource(this._api);

  final MobileDealerApi _api;

  @override
  Future<BusinessApplicationResponse?> getApplication() async =>
      (await _api.getBusinessApplication()).data;

  @override
  Future<BusinessApplicationResponse> submit({
    required String applicantName,
    required String companyName,
    String? tagline,
    String? taxId,
    String? businessRegNo,
    String? phone,
    String? address,
    List<String>? addresses,
    String? city,
    String? website,
    String? contactEmail,
    String? workingHours,
    String? about,
    String? logoUrl,
    List<String>? coverPhotoUrls,
    bool offersFinancing = false,
    bool offersTradeIn = false,
    bool offersWarranty = false,
    bool offersTestDrive = false,
    required List<String> makes,
    String? whatsapp,
    bool officialRequested = false,
  }) async {
    final resolvedAddresses = addresses != null && addresses.isNotEmpty
        ? addresses
        : (address == null || address.isEmpty ? null : [address]);
    final response = await _api.submitBusinessApplication(
      businessApplicationRequest: BusinessApplicationRequest(
        applicantName: applicantName,
        companyName: companyName,
        tagline: tagline,
        taxId: taxId,
        businessRegNo: businessRegNo,
        phone: phone,
        addresses: resolvedAddresses,
        city: city,
        website: website,
        contactEmail: contactEmail,
        workingHours: workingHours,
        notes: about,
        logoUrl: logoUrl,
        coverPhotoUrls: coverPhotoUrls,
        offersFinancing: offersFinancing,
        offersTradeIn: offersTradeIn,
        offersWarranty: offersWarranty,
        offersTestDrive: offersTestDrive,
        officialRequested: officialRequested,
        makes: makes,
        documents: const [],
        whatsapp: whatsapp,
      ),
    );
    final data = response.data;
    if (data == null) throw const FormatException('Empty application response');
    return data;
  }
}
