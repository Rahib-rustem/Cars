import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/legacy.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/network/network_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/favorites/data/favorites_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/favorites/data/favorites_repository_impl.dart';
import 'package:avtoline_mobile/src/features/favorites/domain/favorites_repository.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/favorites_controller.dart';

final favoritesApiProvider = Provider<MobileFavoritesControllerApi>(
  (ref) => MobileFavoritesControllerApi(ref.watch(dioProvider)),
);

final favoritesRemoteDataSourceProvider = Provider<FavoritesRemoteDataSource>(
  (ref) => ApiFavoritesRemoteDataSource(ref.watch(favoritesApiProvider)),
);

final favoritesRepositoryProvider = Provider<FavoritesRepository>(
  (ref) => FavoritesRepositoryImpl(
    ref.watch(favoritesRemoteDataSourceProvider),
    const FailureMapper(),
  ),
);

final favoritesControllerProvider = ChangeNotifierProvider<FavoritesController>(
  (ref) {
    final authenticated = ref.watch(
      sessionControllerProvider.select(
        (session) => session.status == SessionStatus.authenticated,
      ),
    );
    return FavoritesController(
      ref.watch(favoritesRepositoryProvider),
      authenticated: authenticated,
    );
  },
);
