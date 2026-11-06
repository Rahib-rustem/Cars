import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'package:avtoline_mobile/src/app/router/app_shell.dart';
import 'package:avtoline_mobile/src/core/config/environment_provider.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/catalog_screen.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/detail/catalog_detail_screen.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_listing_link.dart';
import 'package:avtoline_mobile/src/features/search/presentation/search_screen.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/otp/otp_screen.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/inquiries_screen.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/inquiry_detail_screen.dart';
import 'package:avtoline_mobile/src/features/profile/presentation/profile_screen.dart';
import 'package:avtoline_mobile/src/features/profile/presentation/personal_profile_screen.dart';
import 'package:avtoline_mobile/src/features/settings/presentation/settings_screen.dart';
import 'package:avtoline_mobile/src/features/help/presentation/help_screen.dart';
import 'package:avtoline_mobile/src/features/legal/presentation/legal_screen.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_form_screen.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/managed_listings_screen.dart';
import 'package:avtoline_mobile/src/features/business/presentation/business_application_screen.dart';
import 'package:avtoline_mobile/src/features/salon/presentation/salon_screen.dart';
import 'package:avtoline_mobile/src/features/salon/presentation/salon_preview_screen.dart';
import 'package:avtoline_mobile/src/features/dashboard/presentation/dashboard_screen.dart';
import 'package:avtoline_mobile/src/features/dashboard/presentation/listing_stats_screen.dart';
import 'package:avtoline_mobile/src/features/inquiries/presentation/reply_templates_screen.dart';
import 'package:avtoline_mobile/src/features/team/presentation/team_invitations_screen.dart';
import 'package:avtoline_mobile/src/features/team/presentation/team_screen.dart';
import 'package:avtoline_mobile/src/features/dealer/presentation/dealer_detail_screen.dart';
import 'package:avtoline_mobile/src/features/dealer/presentation/dealer_directory_screen.dart';
import 'package:avtoline_mobile/src/features/notifications/presentation/notifications_list_screen.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/favorites_list_screen.dart';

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

@TypedStatefulShellRoute<AppShellRouteData>(
  branches: <TypedStatefulShellBranch<StatefulShellBranchData>>[
    TypedStatefulShellBranch<HomeBranchData>(
      routes: <TypedRoute<RouteData>>[
        TypedGoRoute<HomeRoute>(
          path: '/',
          routes: <TypedRoute<RouteData>>[
            // Nested under Home (not a sibling top-level route) so it
            // pushes onto the Home branch's own Navigator and stays inside
            // AppShell — the bottom bar (with Əsas still shown active)
            // stays visible while browsing the catalog, matching web's
            // /elanlar exactly. Only genuine detail pages
            // (CatalogDetailRoute, DealerDetailRoute) exit the shell.
            TypedGoRoute<CatalogRoute>(path: 'catalog'),
          ],
        ),
      ],
    ),
    TypedStatefulShellBranch<SearchBranchData>(
      routes: <TypedRoute<RouteData>>[
        TypedGoRoute<SearchRoute>(path: '/search'),
      ],
    ),
    TypedStatefulShellBranch<CreateListingBranchData>(
      routes: <TypedRoute<RouteData>>[
        TypedGoRoute<CreateListingRoute>(path: '/listings/create'),
      ],
    ),
    TypedStatefulShellBranch<InquiriesBranchData>(
      routes: <TypedRoute<RouteData>>[
        TypedGoRoute<InquiriesRoute>(path: '/inquiries'),
      ],
    ),
    TypedStatefulShellBranch<ProfileBranchData>(
      routes: <TypedRoute<RouteData>>[
        TypedGoRoute<ProfileRoute>(path: '/profile'),
      ],
    ),
  ],
)
class AppShellRouteData extends StatefulShellRouteData {
  const AppShellRouteData();

  @override
  Widget builder(
    BuildContext context,
    GoRouterState state,
    StatefulNavigationShell navigationShell,
  ) => navigationShell;

  static Widget $navigatorContainerBuilder(
    BuildContext context,
    StatefulNavigationShell navigationShell,
    List<Widget> children,
  ) => AppShell(navigationShell: navigationShell, children: children);
}

class HomeBranchData extends StatefulShellBranchData {
  const HomeBranchData();
}

class SearchBranchData extends StatefulShellBranchData {
  const SearchBranchData();
}

class CreateListingBranchData extends StatefulShellBranchData {
  const CreateListingBranchData();
}

class InquiriesBranchData extends StatefulShellBranchData {
  const InquiriesBranchData();
}

class ProfileBranchData extends StatefulShellBranchData {
  const ProfileBranchData();
}

class HomeRoute extends GoRouteData with $HomeRoute {
  const HomeRoute();

  // Home *is* the catalog feed now (istifadəçi: "home-da elanlar görünsün,
  // çünki elanları görmək üçün gərək home-dan elanlar klikləsin user"). The
  // hamburger menu that opens Home's secondary actions (Elan yerləşdir,
  // Salonlar, Profil...) rides on this screen's own header — tried as its
  // own bottom-bar destination instead, reverted (istifadəçi: "menu iconu
  // alt panelə yerləşdirmək düz gəlmədi, hələlik onu yuxarıda bayaqkı
  // yerində saxlayaq").
  @override
  Widget build(BuildContext context, GoRouterState state) {
    return const CatalogScreen(showMenu: true);
  }
}

class SearchRoute extends GoRouteData with $SearchRoute {
  const SearchRoute();

  @override
  Widget build(BuildContext context, GoRouterState state) {
    return const SearchScreen();
  }
}

/// A *filtered* catalog view, pushed on top of Home's own (unfiltered)
/// catalog feed when a search result is tapped (`make`/`model`
/// pre-applied) — Home itself renders this same [CatalogScreen] directly
/// (see [HomeRoute]) for the unfiltered case, so this route only exists for
/// the filtered push. Declared as a nested route under [HomeRoute] above
/// (see the branch list) rather than its own `@TypedGoRoute`, so it pushes
/// onto Home's own Navigator and stays inside AppShell — the bottom bar
/// (Əsas shown active) stays visible here, matching web's /elanlar exactly.
class CatalogRoute extends GoRouteData with $CatalogRoute {
  const CatalogRoute({this.make, this.model});

  final String? make;
  final String? model;

  @override
  Widget build(BuildContext context, GoRouterState state) {
    return CatalogScreen(
      initialFilter: make == null && model == null
          ? null
          : CatalogFilter(make: make, model: model),
    );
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

@TypedGoRoute<DealerDetailRoute>(path: '/dealer/:slug')
class DealerDetailRoute extends GoRouteData with $DealerDetailRoute {
  const DealerDetailRoute({required this.slug});

  final String slug;

  @override
  Widget build(BuildContext context, GoRouterState state) {
    return DealerDetailScreen(slug: slug);
  }
}

@TypedGoRoute<DealerDirectoryRoute>(path: '/avtosalonlar')
class DealerDirectoryRoute extends GoRouteData with $DealerDirectoryRoute {
  const DealerDirectoryRoute();

  @override
  Widget build(BuildContext context, GoRouterState state) {
    return const DealerDirectoryScreen();
  }
}

@TypedGoRoute<OtpRoute>(path: '/auth/otp')
class OtpRoute extends GoRouteData with $OtpRoute {
  const OtpRoute();

  @override
  Widget build(BuildContext context, GoRouterState state) => const OtpScreen();
}

class InquiriesRoute extends GoRouteData with $InquiriesRoute {
  const InquiriesRoute();
  @override
  Widget build(BuildContext context, GoRouterState state) =>
      const InquiriesScreen();
}

@TypedGoRoute<TeamRoute>(path: '/team')
class TeamRoute extends GoRouteData with $TeamRoute {
  const TeamRoute();

  @override
  Widget build(BuildContext context, GoRouterState state) => const TeamScreen();
}

@TypedGoRoute<TeamInvitationsRoute>(path: '/team-invitations')
class TeamInvitationsRoute extends GoRouteData with $TeamInvitationsRoute {
  const TeamInvitationsRoute();

  @override
  Widget build(BuildContext context, GoRouterState state) => const TeamInvitationsScreen();
}

@TypedGoRoute<ReplyTemplatesRoute>(path: '/reply-templates')
class ReplyTemplatesRoute extends GoRouteData with $ReplyTemplatesRoute {
  const ReplyTemplatesRoute();

  @override
  Widget build(BuildContext context, GoRouterState state) => const ReplyTemplatesScreen();
}

@TypedGoRoute<InquiryDetailRoute>(path: '/inquiries/:inquiryId')
class InquiryDetailRoute extends GoRouteData with $InquiryDetailRoute {
  const InquiryDetailRoute({required this.inquiryId});
  final int inquiryId;
  @override
  Widget build(BuildContext context, GoRouterState state) =>
      InquiryDetailScreen(inquiryId: inquiryId);
}

class ProfileRoute extends GoRouteData with $ProfileRoute {
  const ProfileRoute();

  @override
  Widget build(BuildContext context, GoRouterState state) =>
      const ProfileScreen();
}

@TypedGoRoute<PersonalProfileRoute>(path: '/profile/personal')
class PersonalProfileRoute extends GoRouteData with $PersonalProfileRoute {
  const PersonalProfileRoute();

  @override
  Widget build(BuildContext context, GoRouterState state) =>
      const PersonalProfileScreen();
}

@TypedGoRoute<SettingsRoute>(path: '/settings')
class SettingsRoute extends GoRouteData with $SettingsRoute {
  const SettingsRoute();

  @override
  Widget build(BuildContext context, GoRouterState state) =>
      const SettingsScreen();
}

@TypedGoRoute<LegalRoute>(path: '/legal')
class LegalRoute extends GoRouteData with $LegalRoute {
  const LegalRoute();

  @override
  Widget build(BuildContext context, GoRouterState state) =>
      const LegalScreen();
}

@TypedGoRoute<HelpRoute>(path: '/help')
class HelpRoute extends GoRouteData with $HelpRoute {
  const HelpRoute();

  @override
  Widget build(BuildContext context, GoRouterState state) =>
      const HelpScreen();
}

@TypedGoRoute<NotificationsRoute>(path: '/notifications')
class NotificationsRoute extends GoRouteData with $NotificationsRoute {
  const NotificationsRoute();

  @override
  Widget build(BuildContext context, GoRouterState state) =>
      const NotificationsListScreen();
}

@TypedGoRoute<FavoritesRoute>(path: '/favorites')
class FavoritesRoute extends GoRouteData with $FavoritesRoute {
  const FavoritesRoute();

  @override
  Widget build(BuildContext context, GoRouterState state) =>
      const FavoritesListScreen();
}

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

@TypedGoRoute<BusinessApplicationRoute>(path: '/business/apply')
class BusinessApplicationRoute extends GoRouteData
    with $BusinessApplicationRoute {
  const BusinessApplicationRoute();

  @override
  Widget build(BuildContext context, GoRouterState state) =>
      const BusinessApplicationScreen();
}

@TypedGoRoute<SalonRoute>(path: '/business/salon')
class SalonRoute extends GoRouteData with $SalonRoute {
  const SalonRoute();

  @override
  Widget build(BuildContext context, GoRouterState state) =>
      const SalonScreen();
}

@TypedGoRoute<SalonPreviewRoute>(path: '/business/salon/preview')
class SalonPreviewRoute extends GoRouteData with $SalonPreviewRoute {
  const SalonPreviewRoute();

  @override
  Widget build(BuildContext context, GoRouterState state) =>
      const SalonPreviewScreen();
}

@TypedGoRoute<DashboardRoute>(path: '/dashboard')
class DashboardRoute extends GoRouteData with $DashboardRoute {
  const DashboardRoute();

  @override
  Widget build(BuildContext context, GoRouterState state) =>
      const DashboardScreen();
}

@TypedGoRoute<ListingStatsRoute>(path: '/listings/:listingId/stats')
class ListingStatsRoute extends GoRouteData with $ListingStatsRoute {
  const ListingStatsRoute({required this.listingId});

  final int listingId;

  @override
  Widget build(BuildContext context, GoRouterState state) =>
      ListingStatsScreen(listingId: listingId);
}

@TypedGoRoute<EditListingRoute>(path: '/listings/:listingId/edit')
class EditListingRoute extends GoRouteData with $EditListingRoute {
  const EditListingRoute({required this.listingId, this.publish = false});

  final int listingId;

  /// Opened from a bulk-import draft: the form says so and submits as "Publish".
  final bool publish;

  @override
  Widget build(BuildContext context, GoRouterState state) =>
      ListingFormScreen(listingId: listingId, publishDraft: publish);
}
