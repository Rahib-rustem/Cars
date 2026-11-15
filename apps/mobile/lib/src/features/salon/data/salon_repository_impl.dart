import 'dart:io';

import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:dio/dio.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/media/dealer_image_file.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/salon/data/salon_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/salon/domain/salon_profile.dart';
import 'package:avtoline_mobile/src/features/salon/domain/salon_repository.dart';

final class SalonRepositoryImpl implements SalonRepository {
  const SalonRepositoryImpl(
    this._remote,
    this._media,
    this._uploadDio,
    this._failureMapper,
  );

  final SalonRemoteDataSource _remote;
  final MobileMediaApi _media;
  final Dio _uploadDio;
  final FailureMapper _failureMapper;

  @override
  Future<Result<DealerSalon>> getSalon() =>
      _guard(() async => _map(await _remote.getSalon()));

  @override
  Future<Result<DealerSalon>> saveDraft(SalonProfile data) =>
      _guard(() async => _map(await _remote.saveDraft(_toRequest(data))));

  @override
  Future<Result<DealerSalon>> submit(SalonProfile data) =>
      _guard(() async => _map(await _remote.submit(_toRequest(data))));

  @override
  Future<Result<DealerSalon>> activate() =>
      _guard(() async => _map(await _remote.activate()));

  @override
  Future<Result<DealerSalon>> deactivate() =>
      _guard(() async => _map(await _remote.deactivate()));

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

  Future<Result<DealerSalon>> _guard(
    Future<DealerSalon> Function() operation,
  ) async {
    try {
      return Success(await operation());
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  /// A cleared optional field goes out as '' — the server reads '' as "remove it" and an
  /// absent field as "keep the saved value". Before 2026-11-14 it went out as null (dropped
  /// from the JSON), so a saved website, phone, e-mail, WhatsApp, hours, city, about text or
  /// logo could never be removed — same as web.
  SalonProfileRequest _toRequest(SalonProfile data) => SalonProfileRequest(
    companyName: data.companyName,
    description: data.description ?? '',
    tagline: data.tagline ?? '',
    logoUrl: data.logoUrl ?? '',
    coverPhotoUrls: data.coverPhotoUrls,
    website: data.website ?? '',
    addresses: data.addresses,
    city: data.city ?? '',
    phone: data.phone ?? '',
    email: data.email ?? '',
    whatsapp: data.whatsapp ?? '',
    workingHours: data.workingHours ?? '',
    taxId: data.taxId ?? '',
    offersFinancing: data.offersFinancing,
    offersTradeIn: data.offersTradeIn,
    offersWarranty: data.offersWarranty,
    offersTestDrive: data.offersTestDrive,
  );

  DealerSalon _map(DealerSalonResponse source) {
    final dealerId = source.dealerId;
    if (dealerId == null) {
      throw const FormatException('Salon response missing dealerId');
    }
    return DealerSalon(
      dealerId: dealerId,
      status: _mapStatus(source.salonStatus),
      profileChangeStatus: _mapChangeStatus(source.profileChangeStatus),
      profileRejectReason: source.profileRejectReason,
      verified: source.verified ?? false,
      tier: source.tier == DealerSalonResponseTierEnum.tIER2
          ? SalonTier.tier2
          : SalonTier.tier1,
      slug: source.slug,
      published: _mapProfile(source.published) ?? const SalonProfile(),
      pending: _mapProfile(source.pending),
      canActivate: source.canActivate ?? false,
      canDeactivate: source.canDeactivate ?? false,
      canSubmit: source.canSubmit ?? false,
      canEdit: source.canEdit ?? false,
    );
  }

  SalonProfile? _mapProfile(SalonProfileData? source) => source == null
      ? null
      : SalonProfile(
          companyName: source.companyName,
          description: source.description,
          tagline: source.tagline,
          logoUrl: source.logoUrl,
          coverPhotoUrls: source.coverPhotoUrls ?? const [],
          website: source.website,
          addresses: source.addresses ?? const [],
          city: source.city,
          phone: source.phone,
          email: source.email,
          whatsapp: source.whatsapp,
          workingHours: source.workingHours,
          taxId: source.taxId,
          offersFinancing: source.offersFinancing ?? false,
          offersTradeIn: source.offersTradeIn ?? false,
          offersWarranty: source.offersWarranty ?? false,
          offersTestDrive: source.offersTestDrive ?? false,
        );

  SalonStatus _mapStatus(DealerSalonResponseSalonStatusEnum? status) =>
      switch (status) {
        DealerSalonResponseSalonStatusEnum.DRAFT => SalonStatus.draft,
        DealerSalonResponseSalonStatusEnum.PENDING_REVIEW =>
          SalonStatus.pendingReview,
        DealerSalonResponseSalonStatusEnum.READY => SalonStatus.ready,
        DealerSalonResponseSalonStatusEnum.ACTIVE => SalonStatus.active,
        _ => SalonStatus.none,
      };

  SalonProfileChangeStatus _mapChangeStatus(
    DealerSalonResponseProfileChangeStatusEnum? status,
  ) => switch (status) {
    DealerSalonResponseProfileChangeStatusEnum.PENDING =>
      SalonProfileChangeStatus.pending,
    DealerSalonResponseProfileChangeStatusEnum.REJECTED =>
      SalonProfileChangeStatus.rejected,
    _ => SalonProfileChangeStatus.none,
  };
}
