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
      final whatsapp = draft.whatsapp.trim();
      final response = await _remote.submit(
        applicantName: draft.applicantName.trim(),
        companyName: draft.companyName.trim(),
        tagline: _blankToNull(draft.tagline),
        taxId: _blankToNull(draft.taxId),
        phone: _blankToNull(draft.phone),
        address: _blankToNull(draft.address),
        city: _blankToNull(draft.city),
        workingHours: _blankToNull(draft.workingHours),
        about: _blankToNull(draft.about),
        offersFinancing: draft.offersFinancing,
        offersTradeIn: draft.offersTradeIn,
        offersWarranty: draft.offersWarranty,
        offersTestDrive: draft.offersTestDrive,
        officialRequested: draft.officialRequested,
        makes: draft.officialRequested ? draft.makes : const [],
        whatsapp: whatsapp.isEmpty ? null : normalizeAzPhone(whatsapp),
      );
      return Success(_map(response));
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  static String? _blankToNull(String value) =>
      value.trim().isEmpty ? null : value.trim();

  BusinessApplication _map(BusinessApplicationResponse source) =>
      BusinessApplication(
        companyName: source.companyName ?? '',
        status: switch (source.status) {
          BusinessApplicationResponseStatusEnum.APPROVED =>
            BusinessApplicationStatus.approved,
          BusinessApplicationResponseStatusEnum.REJECTED =>
            BusinessApplicationStatus.rejected,
          _ => BusinessApplicationStatus.pending,
        },
        tagline: source.tagline,
        taxId: source.taxId,
        businessRegNo: source.businessRegNo,
        phone: source.phone,
        address: source.addresses != null && source.addresses!.isNotEmpty ? source.addresses!.first : source.address,
        city: source.city,
        website: source.website,
        notes: source.notes,
        workingHours: source.workingHours,
        logoUrl: source.logoUrl,
        coverPhotoUrls: source.coverPhotoUrls?.toList(),
        offersFinancing: source.offersFinancing ?? false,
        offersTradeIn: source.offersTradeIn ?? false,
        offersWarranty: source.offersWarranty ?? false,
        offersTestDrive: source.offersTestDrive ?? false,
        makes: source.makes?.toList() ?? const [],
        officialRequested: source.officialRequested ?? false,
        whatsapp: source.whatsapp,
        reviewNote: source.reviewNote,
        reviewedAt: source.reviewedAt,
        createdAt: source.createdAt,
      );
}
