import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/legacy.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/network/network_providers.dart';
import 'package:avtoline_mobile/src/features/dashboard/data/dashboard_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/dashboard/data/dashboard_repository_impl.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/dashboard_repository.dart';
import 'package:avtoline_mobile/src/features/dashboard/presentation/dashboard_controller.dart';

final dashboardApiProvider = Provider<MobileDashboardApi>(
  (ref) => MobileDashboardApi(ref.watch(dioProvider)),
);

final dashboardRemoteDataSourceProvider = Provider<DashboardRemoteDataSource>(
  (ref) => ApiDashboardRemoteDataSource(ref.watch(dashboardApiProvider)),
);

final dashboardRepositoryProvider = Provider<DashboardRepository>(
  (ref) => DashboardRepositoryImpl(
    ref.watch(dashboardRemoteDataSourceProvider),
    const FailureMapper(),
  ),
);

final dashboardControllerProvider =
    ChangeNotifierProvider.autoDispose<DashboardController>(
      (ref) =>
          DashboardController(ref.watch(dashboardRepositoryProvider))..load(),
    );
