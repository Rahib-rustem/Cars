import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'package:avtoline_mobile/src/core/config/environment_provider.dart';
import 'package:avtoline_mobile/src/features/home/presentation/home_screen.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/catalog_screen.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/catalog_detail_screen.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_listing_link.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/otp/otp_screen.dart';

part 'app_router.g.dart';

final appRouterProvider = Provider<GoRouter>((ref) {
  final links = CatalogListingLink(
    ref.watch(appEnvironmentProvider).publicSiteUri,
  );
  final router = GoRouter(
    routes: [
      ...$appRoutes,
      GoRoute(
        path: '/elanlar/:listingSlug',
        redirect: (context, state) {
          final id = links.listingIdFrom(
            links.publicSiteUri.replace(path: state.uri.path),
          );
          return id == null
              ? const CatalogRoute().location
              : CatalogDetailRoute(listingId: id).location;
        },
      ),
    ],
  );
  ref.onDispose(router.dispose);
  return router;
});

@TypedGoRoute<HomeRoute>(path: '/')
class HomeRoute extends GoRouteData with $HomeRoute {
  const HomeRoute();

  @override
  Widget build(BuildContext context, GoRouterState state) {
    return const HomeScreen();
  }
}

@TypedGoRoute<CatalogRoute>(path: '/catalog')
class CatalogRoute extends GoRouteData with $CatalogRoute {
  const CatalogRoute();

  @override
  Widget build(BuildContext context, GoRouterState state) {
    return const CatalogScreen();
  }
}

@TypedGoRoute<CatalogDetailRoute>(path: '/catalog/:listingId')
class CatalogDetailRoute extends GoRouteData with $CatalogDetailRoute {
  const CatalogDetailRoute({required this.listingId});

  final int listingId;

  @override
  Widget build(BuildContext context, GoRouterState state) {
    return CatalogDetailScreen(listingId: listingId);
  }
}

@TypedGoRoute<OtpRoute>(path: '/auth/otp')
class OtpRoute extends GoRouteData with $OtpRoute {
  const OtpRoute();

  @override
  Widget build(BuildContext context, GoRouterState state) => const OtpScreen();
}
