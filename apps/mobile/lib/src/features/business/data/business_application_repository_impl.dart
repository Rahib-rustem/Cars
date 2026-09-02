import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

import 'package:avtoline_mobile/src/core/phone/az_phone.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/business/data/business_application_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/business/domain/business_application.dart';
import 'package:avtoline_mobile/src/features/business/domain/business_application_repository.dart';
import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';

final class BusinessApplicationRepositoryImpl
    implements BusinessApplicationRepository {
  const BusinessApplicationRepositoryImpl(
    this._remote,
    this._failureMapper,
  );

  final BusinessApplicationRemoteDataSource _remote;
  final FailureMapper _failureMapper;

  @override
  Future<Result<BusinessApplication?>> getApplication() async {
    try {
      final response = await _remote.getApplication();
      return Success(response == null ? null : _map(response));
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  @override
  Future<Result<BusinessApplication>> submit(
    BusinessApplicationDraft draft,
  ) async {
    try {
      final response = await _remote.submit(
        firstName: draft.firstName.trim(),
        lastName: draft.lastName.trim(),
        email: draft.email.trim(),
        companyName: draft.companyName.trim(),
        taxId: draft.taxId.trim(),
        notes: draft.notes.trim(),
        businessType: draft.businessType,
        businessRegNo: draft.businessRegNo?.trim(),
        website: draft.website?.trim(),
        officialRequested: draft.officialRequested,
        operatesSalon: draft.operatesSalon,
        makes: draft.officialRequested ? draft.makes : const [],
        whatsapp: normalizeAzPhone(draft.whatsapp),
      );
      return Success(_map(response));
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  BusinessApplication _map(ImporterApplicationResponse source) =>
      BusinessApplication(
        companyName: source.companyName ?? '',
        businessType:
            source.businessType ==
                ImporterApplicationResponseBusinessTypeEnum.IMPORTER
            ? BusinessType.importer
            : BusinessType.showroom,
        status: switch (source.status) {
          ImporterApplicationResponseStatusEnum.APPROVED =>
            BusinessApplicationStatus.approved,
          ImporterApplicationResponseStatusEnum.REJECTED =>
            BusinessApplicationStatus.rejected,
          _ => BusinessApplicationStatus.pending,
        },
        taxId: source.taxId,
        businessRegNo: source.businessRegNo,
        website: source.website,
        notes: source.notes,
        makes: source.makes ?? const [],
        officialRequested: source.officialRequested ?? false,
        operatesSalon: source.operatesSalon ??
            source.businessType !=
                ImporterApplicationResponseBusinessTypeEnum.IMPORTER,
        whatsapp: source.whatsapp,
        documents: source.documents ?? const [],
        reviewNote: source.reviewNote,
        reviewedAt: source.reviewedAt,
        createdAt: source.createdAt,
      );
}
