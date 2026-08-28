import 'dart:io';

import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:dio/dio.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/business/data/business_application_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/business/domain/business_application.dart';
import 'package:avtoline_mobile/src/features/business/domain/business_application_repository.dart';
import 'package:avtoline_mobile/src/features/business/domain/business_document_validator.dart';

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
        makes: draft.officialRequested ? draft.makes : const [],
        documents: draft.documents,
      );
      return Success(_map(response));
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  @override
  Future<Result<String>> uploadDocument(File file) async {
    try {
      final bytes = await file.length();
      final filename = file.uri.pathSegments.last;
      if (await BusinessDocumentValidator.validate(file) != null) {
        throw const FormatException(
          'Only PDF documents up to 3 MB are allowed',
        );
      }
      const contentType = 'application/pdf';
      final presigned = (await _media.presign(
        presignRequest: PresignRequest(
          filename: filename,
          contentType: contentType,
          mediaType: 'DOCUMENT',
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
          mediaType: 'DOCUMENT',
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
        documents: source.documents ?? const [],
        reviewNote: source.reviewNote,
        reviewedAt: source.reviewedAt,
        createdAt: source.createdAt,
      );
}
