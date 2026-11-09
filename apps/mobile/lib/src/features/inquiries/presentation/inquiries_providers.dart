import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/legacy.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/network/network_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/inquiries/data/dealer_inquiry_repository_impl.dart';
import 'package:avtoline_mobile/src/features/inquiries/data/inquiries_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/inquiries/data/inquiries_repository_impl.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/dealer_inquiry_repository.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiries_repository.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/unread_badge_controller.dart';

final inquiriesApiProvider = Provider<MobileInquiryControllerApi>(
  (ref) => MobileInquiryControllerApi(ref.watch(dioProvider)),
);

final dealerInquiryRepositoryProvider = Provider<DealerInquiryRepository>(
  (ref) => DealerInquiryRepositoryImpl(
    ref.watch(inquiriesApiProvider),
    MobileDashboardApi(ref.watch(dioProvider)),
    const FailureMapper(),
  ),
);

final inquiriesRemoteDataSourceProvider = Provider<InquiriesRemoteDataSource>(
  (ref) => ApiInquiriesRemoteDataSource(ref.watch(inquiriesApiProvider)),
);

final inquiriesRepositoryProvider = Provider<InquiriesRepository>(
  (ref) => InquiriesRepositoryImpl(
    ref.watch(inquiriesRemoteDataSourceProvider),
    const FailureMapper(),
  ),
);

/// Rebuilt (fresh count, un-acknowledged) whenever the session's auth
/// status changes, so a logout/login never leaks the previous account's
/// badge state into the next one.
final unreadBadgeControllerProvider =
    ChangeNotifierProvider<UnreadBadgeController>((ref) {
      final authenticated =
          ref.watch(sessionControllerProvider).status ==
          SessionStatus.authenticated;
      final controller = UnreadBadgeController(
        ref.watch(inquiriesRepositoryProvider),
      );
      if (authenticated) controller.refresh();
      return controller;
    });
