import 'dart:io';

import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:dio/dio.dart';

import 'package:avtoline_mobile/src/core/phone/az_phone.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/business/data/business_application_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/business/domain/business_application.dart';
import 'package:avtoline_mobile/src/features/business/domain/business_application_repository.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/media/dealer_image_file.dart';

final class BusinessApplicationRepositoryImpl
    implements BusinessApplicationRepository {
  const BusinessApplicationRepositoryImpl(
    this._remote,
    this._media,
    this._uploadDio,
    this._failureMapper,
  );

  final BusinessApplicationRemoteDataSource _remote;
  final MobileMediaApi _media;
  final Dio _uploadDio;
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
      final addresses = draft.addresses
          .map((a) => a.trim())
          .where((a) => a.isNotEmpty)
          .toSet()
          .toList();
      final covers = draft.coverPhotoUrls
          .map((u) => u.trim())
          .where((u) => u.isNotEmpty)
          .toList();
      final response = await _remote.submit(
        applicantName: draft.applicantName.trim(),
        companyName: draft.companyName.trim(),
        tagline: _blankToNull(draft.tagline),
        taxId: _blankToNull(draft.taxId),
        phone: _blankToNull(draft.phone),
        address: _blankToNull(draft.address),
        addresses: addresses.isEmpty ? null : addresses,
        city: _blankToNull(draft.city),
        website: _blankToNull(draft.website),
        contactEmail: _blankToNull(draft.contactEmail),
        workingHours: _blankToNull(draft.workingHours),
        about: _blankToNull(draft.about),
        logoUrl: _blankToNull(draft.logoUrl ?? ''),
        coverPhotoUrls: covers.isEmpty ? null : covers,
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

  @override
  Future<Result<String>> uploadImage(File file, {required bool isLogo}) async {
    try {
      final check = await checkDealerImageFile(file, isLogo: isLogo);
      if (check is DealerImageRefused) {
        return Failure(ValidationFailure(code: check.code));
      }
      final ok = check as DealerImageOk;
      final bytes = ok.sizeBytes;
      final filename = file.uri.pathSegments.last;
      // the file's own bytes decide its type (a .png name on a JPEG, or a WebP, was mislabelled)
      final contentType = ok.contentType;
      // a cover goes under the cover rules (ratio, 1010×323) — it was sent as IMAGE (MEDIA-PARITY-004)
      final mediaType = isLogo ? 'LOGO' : 'COVER';
      final presigned = (await _media.presign(
        presignRequest: PresignRequest(
          filename: filename,
          contentType: contentType,
          mediaType: mediaType,
          fileSize: bytes,
        ),
      )).data;
      final uploadUrl = presigned?.uploadUrl;
      final publicUrl = presigned?.publicUrl;
      if (uploadUrl == null || publicUrl == null) {
        throw const FormatException('Incomplete presign response');
      }
      await _uploadDio.putUri<void>(
        Uri.parse(uploadUrl),
        data: file.openRead(),
        options: Options(
          headers: {
            Headers.contentTypeHeader: contentType,
            Headers.contentLengthHeader: bytes,
          },
        ),
      );
      final confirmed = (await _media.confirm(
        confirmUploadRequest: ConfirmUploadRequest(
          publicUrl: publicUrl,
          mediaType: mediaType,
        ),
      )).data;
      final confirmedUrl = confirmed?.publicUrl;
      if (confirmedUrl == null) {
        throw const FormatException('Incomplete confirm response');
      }
      return Success(confirmedUrl);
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
        address: source.addresses != null && source.addresses!.isNotEmpty
            ? source.addresses!.first
            : source.address,
        addresses: source.addresses?.toList(),
        city: source.city,
        website: source.website,
        notes: source.notes,
        workingHours: source.workingHours,
        logoUrl: source.logoUrl,
        coverPhotoUrls: source.coverPhotoUrls?.toList(),
        contactEmail: source.contactEmail,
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
