import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

import 'package:avtoline_mobile/src/features/business/domain/business_application.dart';

abstract interface class BusinessApplicationRemoteDataSource {
  /// Null (mapped from the API's 204 No Content) when the caller has never
  /// applied.
  Future<ImporterApplicationResponse?> getApplication();

  Future<ImporterApplicationResponse> submit({
    required String firstName,
    required String lastName,
    required String email,
    required String companyName,
    required String taxId,
    required String notes,
    required BusinessType businessType,
    String? businessRegNo,
    String? website,
    required List<String> makes,
    required List<String> documents,
    bool officialRequested = false,
  });
}

final class ApiBusinessApplicationRemoteDataSource
    implements BusinessApplicationRemoteDataSource {
  const ApiBusinessApplicationRemoteDataSource(this._api);

  final MobileDealerApi _api;

  @override
  Future<ImporterApplicationResponse?> getApplication() async =>
      (await _api.getImporterApplication()).data;

  @override
  Future<ImporterApplicationResponse> submit({
    required String firstName,
    required String lastName,
    required String email,
    required String companyName,
    required String taxId,
    required String notes,
    required BusinessType businessType,
    String? businessRegNo,
    String? website,
    required List<String> makes,
    required List<String> documents,
    bool officialRequested = false,
  }) async {
    final response = await _api.submitImporterApplication(
      importerApplicationRequest: ImporterApplicationRequest(
        firstName: firstName,
        lastName: lastName,
        email: email,
        companyName: companyName,
        taxId: taxId,
        businessRegNo: businessRegNo,
        website: website,
        notes: notes,
        businessType: officialRequested || businessType != BusinessType.importer
            ? ImporterApplicationRequestBusinessTypeEnum.SHOWROOM
            : ImporterApplicationRequestBusinessTypeEnum.IMPORTER,
        officialRequested: officialRequested,
        makes: makes,
        documents: documents,
      ),
    );
    final data = response.data;
    if (data == null) throw const FormatException('Empty application response');
    return data;
  }
}
