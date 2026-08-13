import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'package:avtoline_mobile/src/core/config/environment_provider.dart';
import 'package:avtoline_mobile/src/features/home/presentation/home_screen.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/catalog_screen.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/catalog_detail_screen.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_listing_link.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/otp/otp_screen.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/inquiries_screen.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/inquiry_detail_screen.dart';
import 'package:avtoline_mobile/src/features/profile/presentation/profile_screen.dart';
import 'package:avtoline_mobile/src/features/legal/presentation/legal_screen.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_form_screen.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/managed_listings_screen.dart';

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

@TypedGoRoute<InquiriesRoute>(path: '/inquiries')
class InquiriesRoute extends GoRouteData with $InquiriesRoute {
  const InquiriesRoute();
  @override
  Widget build(BuildContext context, GoRouterState state) =>
      const InquiriesScreen();
}

@TypedGoRoute<InquiryDetailRoute>(path: '/inquiries/:inquiryId')
class InquiryDetailRoute extends GoRouteData with $InquiryDetailRoute {
  const InquiryDetailRoute({required this.inquiryId});
  final int inquiryId;
  @override
  Widget build(BuildContext context, GoRouterState state) =>
      InquiryDetailScreen(inquiryId: inquiryId);
}

@TypedGoRoute<ProfileRoute>(path: '/profile')
class ProfileRoute extends GoRouteData with $ProfileRoute {
  const ProfileRoute();

  @override
  Widget build(BuildContext context, GoRouterState state) =>
      const ProfileScreen();
}

@TypedGoRoute<LegalRoute>(path: '/legal')
class LegalRoute extends GoRouteData with $LegalRoute {
  const LegalRoute();

  @override
  Widget build(BuildContext context, GoRouterState state) =>
      const LegalScreen();
}

@TypedGoRoute<CreateListingRoute>(path: '/listings/create')
class CreateListingRoute extends GoRouteData with $CreateListingRoute {
  const CreateListingRoute();

  @override
  Widget build(BuildContext context, GoRouterState state) =>
      const ListingFormScreen();
}

@TypedGoRoute<ManagedListingsRoute>(path: '/listings')
class ManagedListingsRoute extends GoRouteData with $ManagedListingsRoute {
  const ManagedListingsRoute();

  @override
  Widget build(BuildContext context, GoRouterState state) =>
      const ManagedListingsScreen();
}

@TypedGoRoute<EditListingRoute>(path: '/listings/:listingId/edit')
class EditListingRoute extends GoRouteData with $EditListingRoute {
  const EditListingRoute({required this.listingId});

  final int listingId;

  @override
  Widget build(BuildContext context, GoRouterState state) =>
      ListingFormScreen(listingId: listingId);
}
