// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'app_router.dart';

// **************************************************************************
// GoRouterGenerator
// **************************************************************************

List<RouteBase> get $appRoutes => [
  $appShellRouteData,
  $catalogDetailRoute,
  $dealerDetailRoute,
  $dealerDirectoryRoute,
  $otpRoute,
  $teamRoute,
  $teamInvitationsRoute,
  $replyTemplatesRoute,
  $inquiryDetailRoute,
  $personalProfileRoute,
  $settingsRoute,
  $legalRoute,
  $helpRoute,
  $notificationsRoute,
  $favoritesRoute,
  $managedListingsRoute,
  $businessApplicationRoute,
  $salonRoute,
  $salonPreviewRoute,
  $dashboardRoute,
  $listingStatsRoute,
  $editListingRoute,
];

RouteBase get $appShellRouteData => StatefulShellRouteData.$route(
  navigatorContainerBuilder: AppShellRouteData.$navigatorContainerBuilder,
  factory: $AppShellRouteDataExtension._fromState,
  branches: [
    StatefulShellBranchData.$branch(
      routes: [
        GoRouteData.$route(
          path: '/',
          hasOverriddenOnExit: false,
          factory: $HomeRoute._fromState,
          routes: [
            GoRouteData.$route(
              path: 'catalog',
              hasOverriddenOnExit: false,
              factory: $CatalogRoute._fromState,
            ),
          ],
        ),
      ],
    ),
    StatefulShellBranchData.$branch(
      routes: [
        GoRouteData.$route(
          path: '/search',
          hasOverriddenOnExit: false,
          factory: $SearchRoute._fromState,
        ),
      ],
    ),
    StatefulShellBranchData.$branch(
      routes: [
        GoRouteData.$route(
          path: '/listings/create',
          hasOverriddenOnExit: false,
          factory: $CreateListingRoute._fromState,
        ),
      ],
    ),
    StatefulShellBranchData.$branch(
      routes: [
        GoRouteData.$route(
          path: '/inquiries',
          hasOverriddenOnExit: false,
          factory: $InquiriesRoute._fromState,
        ),
      ],
    ),
    StatefulShellBranchData.$branch(
      routes: [
        GoRouteData.$route(
          path: '/profile',
          hasOverriddenOnExit: false,
          factory: $ProfileRoute._fromState,
        ),
      ],
    ),
  ],
);

extension $AppShellRouteDataExtension on AppShellRouteData {
  static AppShellRouteData _fromState(GoRouterState state) =>
      const AppShellRouteData();
}

mixin $HomeRoute on GoRouteData {
  static HomeRoute _fromState(GoRouterState state) => const HomeRoute();

  @override
  String get location => GoRouteData.$location('/');

  @override
  void go(BuildContext context) => context.go(location);

  @override
  Future<T?> push<T>(BuildContext context) => context.push<T>(location);

  @override
  void pushReplacement(BuildContext context) =>
      context.pushReplacement(location);

  @override
  void replace(BuildContext context) => context.replace(location);
}

mixin $CatalogRoute on GoRouteData {
  static CatalogRoute _fromState(GoRouterState state) => CatalogRoute(
    make: state.uri.queryParameters['make'],
    model: state.uri.queryParameters['model'],
  );

  CatalogRoute get _self => this as CatalogRoute;

  @override
  String get location => GoRouteData.$location(
    '/catalog',
    queryParams: {
      if (_self.make != null) 'make': _self.make,
      if (_self.model != null) 'model': _self.model,
    },
  );

  @override
  void go(BuildContext context) => context.go(location);

  @override
  Future<T?> push<T>(BuildContext context) => context.push<T>(location);

  @override
  void pushReplacement(BuildContext context) =>
      context.pushReplacement(location);

  @override
  void replace(BuildContext context) => context.replace(location);
}

mixin $SearchRoute on GoRouteData {
  static SearchRoute _fromState(GoRouterState state) => const SearchRoute();

  @override
  String get location => GoRouteData.$location('/search');

  @override
  void go(BuildContext context) => context.go(location);

  @override
  Future<T?> push<T>(BuildContext context) => context.push<T>(location);

  @override
  void pushReplacement(BuildContext context) =>
      context.pushReplacement(location);

  @override
  void replace(BuildContext context) => context.replace(location);
}

mixin $CreateListingRoute on GoRouteData {
  static CreateListingRoute _fromState(GoRouterState state) =>
      const CreateListingRoute();

  @override
  String get location => GoRouteData.$location('/listings/create');

  @override
  void go(BuildContext context) => context.go(location);

  @override
  Future<T?> push<T>(BuildContext context) => context.push<T>(location);

  @override
  void pushReplacement(BuildContext context) =>
      context.pushReplacement(location);

  @override
  void replace(BuildContext context) => context.replace(location);
}

mixin $InquiriesRoute on GoRouteData {
  static InquiriesRoute _fromState(GoRouterState state) =>
      const InquiriesRoute();

  @override
  String get location => GoRouteData.$location('/inquiries');

  @override
  void go(BuildContext context) => context.go(location);

  @override
  Future<T?> push<T>(BuildContext context) => context.push<T>(location);

  @override
  void pushReplacement(BuildContext context) =>
      context.pushReplacement(location);

  @override
  void replace(BuildContext context) => context.replace(location);
}

mixin $ProfileRoute on GoRouteData {
  static ProfileRoute _fromState(GoRouterState state) => const ProfileRoute();

  @override
  String get location => GoRouteData.$location('/profile');

  @override
  void go(BuildContext context) => context.go(location);

  @override
  Future<T?> push<T>(BuildContext context) => context.push<T>(location);

  @override
  void pushReplacement(BuildContext context) =>
      context.pushReplacement(location);

  @override
  void replace(BuildContext context) => context.replace(location);
}

RouteBase get $catalogDetailRoute => GoRouteData.$route(
  path: '/catalog/:listingId',
  hasOverriddenOnExit: false,
  factory: $CatalogDetailRoute._fromState,
);

mixin $CatalogDetailRoute on GoRouteData {
  static CatalogDetailRoute _fromState(GoRouterState state) =>
      CatalogDetailRoute(
        listingId: int.parse(state.pathParameters['listingId']!),
      );

  CatalogDetailRoute get _self => this as CatalogDetailRoute;

  @override
  String get location => GoRouteData.$location(
    '/catalog/${Uri.encodeComponent(_self.listingId.toString())}',
  );

  @override
  void go(BuildContext context) => context.go(location);

  @override
  Future<T?> push<T>(BuildContext context) => context.push<T>(location);

  @override
  void pushReplacement(BuildContext context) =>
      context.pushReplacement(location);

  @override
  void replace(BuildContext context) => context.replace(location);
}

RouteBase get $dealerDetailRoute => GoRouteData.$route(
  path: '/dealer/:slug',
  hasOverriddenOnExit: false,
  factory: $DealerDetailRoute._fromState,
);

mixin $DealerDetailRoute on GoRouteData {
  static DealerDetailRoute _fromState(GoRouterState state) =>
      DealerDetailRoute(slug: state.pathParameters['slug']!);

  DealerDetailRoute get _self => this as DealerDetailRoute;

  @override
  String get location =>
      GoRouteData.$location('/dealer/${Uri.encodeComponent(_self.slug)}');

  @override
  void go(BuildContext context) => context.go(location);

  @override
  Future<T?> push<T>(BuildContext context) => context.push<T>(location);

  @override
  void pushReplacement(BuildContext context) =>
      context.pushReplacement(location);

  @override
  void replace(BuildContext context) => context.replace(location);
}

RouteBase get $dealerDirectoryRoute => GoRouteData.$route(
  path: '/avtosalonlar',
  hasOverriddenOnExit: false,
  factory: $DealerDirectoryRoute._fromState,
);

mixin $DealerDirectoryRoute on GoRouteData {
  static DealerDirectoryRoute _fromState(GoRouterState state) =>
      const DealerDirectoryRoute();

  @override
  String get location => GoRouteData.$location('/avtosalonlar');

  @override
  void go(BuildContext context) => context.go(location);

  @override
  Future<T?> push<T>(BuildContext context) => context.push<T>(location);

  @override
  void pushReplacement(BuildContext context) =>
      context.pushReplacement(location);

  @override
  void replace(BuildContext context) => context.replace(location);
}

RouteBase get $otpRoute => GoRouteData.$route(
  path: '/auth/otp',
  hasOverriddenOnExit: false,
  factory: $OtpRoute._fromState,
);

mixin $OtpRoute on GoRouteData {
  static OtpRoute _fromState(GoRouterState state) => const OtpRoute();

  @override
  String get location => GoRouteData.$location('/auth/otp');

  @override
  void go(BuildContext context) => context.go(location);

  @override
  Future<T?> push<T>(BuildContext context) => context.push<T>(location);

  @override
  void pushReplacement(BuildContext context) =>
      context.pushReplacement(location);

  @override
  void replace(BuildContext context) => context.replace(location);
}

RouteBase get $teamRoute => GoRouteData.$route(
  path: '/team',
  hasOverriddenOnExit: false,
  factory: $TeamRoute._fromState,
);

mixin $TeamRoute on GoRouteData {
  static TeamRoute _fromState(GoRouterState state) => const TeamRoute();

  @override
  String get location => GoRouteData.$location('/team');

  @override
  void go(BuildContext context) => context.go(location);

  @override
  Future<T?> push<T>(BuildContext context) => context.push<T>(location);

  @override
  void pushReplacement(BuildContext context) =>
      context.pushReplacement(location);

  @override
  void replace(BuildContext context) => context.replace(location);
}

RouteBase get $teamInvitationsRoute => GoRouteData.$route(
  path: '/team-invitations',
  hasOverriddenOnExit: false,
  factory: $TeamInvitationsRoute._fromState,
);

mixin $TeamInvitationsRoute on GoRouteData {
  static TeamInvitationsRoute _fromState(GoRouterState state) =>
      const TeamInvitationsRoute();

  @override
  String get location => GoRouteData.$location('/team-invitations');

  @override
  void go(BuildContext context) => context.go(location);

  @override
  Future<T?> push<T>(BuildContext context) => context.push<T>(location);

  @override
  void pushReplacement(BuildContext context) =>
      context.pushReplacement(location);

  @override
  void replace(BuildContext context) => context.replace(location);
}

RouteBase get $replyTemplatesRoute => GoRouteData.$route(
  path: '/reply-templates',
  hasOverriddenOnExit: false,
  factory: $ReplyTemplatesRoute._fromState,
);

mixin $ReplyTemplatesRoute on GoRouteData {
  static ReplyTemplatesRoute _fromState(GoRouterState state) =>
      const ReplyTemplatesRoute();

  @override
  String get location => GoRouteData.$location('/reply-templates');

  @override
  void go(BuildContext context) => context.go(location);

  @override
  Future<T?> push<T>(BuildContext context) => context.push<T>(location);

  @override
  void pushReplacement(BuildContext context) =>
      context.pushReplacement(location);

  @override
  void replace(BuildContext context) => context.replace(location);
}

RouteBase get $inquiryDetailRoute => GoRouteData.$route(
  path: '/inquiries/:inquiryId',
  hasOverriddenOnExit: false,
  factory: $InquiryDetailRoute._fromState,
);

mixin $InquiryDetailRoute on GoRouteData {
  static InquiryDetailRoute _fromState(GoRouterState state) =>
      InquiryDetailRoute(
        inquiryId: int.parse(state.pathParameters['inquiryId']!),
      );

  InquiryDetailRoute get _self => this as InquiryDetailRoute;

  @override
  String get location => GoRouteData.$location(
    '/inquiries/${Uri.encodeComponent(_self.inquiryId.toString())}',
  );

  @override
  void go(BuildContext context) => context.go(location);

  @override
  Future<T?> push<T>(BuildContext context) => context.push<T>(location);

  @override
  void pushReplacement(BuildContext context) =>
      context.pushReplacement(location);

  @override
  void replace(BuildContext context) => context.replace(location);
}

RouteBase get $personalProfileRoute => GoRouteData.$route(
  path: '/profile/personal',
  hasOverriddenOnExit: false,
  factory: $PersonalProfileRoute._fromState,
);

mixin $PersonalProfileRoute on GoRouteData {
  static PersonalProfileRoute _fromState(GoRouterState state) =>
      const PersonalProfileRoute();

  @override
  String get location => GoRouteData.$location('/profile/personal');

  @override
  void go(BuildContext context) => context.go(location);

  @override
  Future<T?> push<T>(BuildContext context) => context.push<T>(location);

  @override
  void pushReplacement(BuildContext context) =>
      context.pushReplacement(location);

  @override
  void replace(BuildContext context) => context.replace(location);
}

RouteBase get $settingsRoute => GoRouteData.$route(
  path: '/settings',
  hasOverriddenOnExit: false,
  factory: $SettingsRoute._fromState,
);

mixin $SettingsRoute on GoRouteData {
  static SettingsRoute _fromState(GoRouterState state) => const SettingsRoute();

  @override
  String get location => GoRouteData.$location('/settings');

  @override
  void go(BuildContext context) => context.go(location);

  @override
  Future<T?> push<T>(BuildContext context) => context.push<T>(location);

  @override
  void pushReplacement(BuildContext context) =>
      context.pushReplacement(location);

  @override
  void replace(BuildContext context) => context.replace(location);
}

RouteBase get $legalRoute => GoRouteData.$route(
  path: '/legal',
  hasOverriddenOnExit: false,
  factory: $LegalRoute._fromState,
);

mixin $LegalRoute on GoRouteData {
  static LegalRoute _fromState(GoRouterState state) => const LegalRoute();

  @override
  String get location => GoRouteData.$location('/legal');

  @override
  void go(BuildContext context) => context.go(location);

  @override
  Future<T?> push<T>(BuildContext context) => context.push<T>(location);

  @override
  void pushReplacement(BuildContext context) =>
      context.pushReplacement(location);

  @override
  void replace(BuildContext context) => context.replace(location);
}

RouteBase get $helpRoute => GoRouteData.$route(
  path: '/help',
  hasOverriddenOnExit: false,
  factory: $HelpRoute._fromState,
);

mixin $HelpRoute on GoRouteData {
  static HelpRoute _fromState(GoRouterState state) => const HelpRoute();

  @override
  String get location => GoRouteData.$location('/help');

  @override
  void go(BuildContext context) => context.go(location);

  @override
  Future<T?> push<T>(BuildContext context) => context.push<T>(location);

  @override
  void pushReplacement(BuildContext context) =>
      context.pushReplacement(location);

  @override
  void replace(BuildContext context) => context.replace(location);
}

RouteBase get $notificationsRoute => GoRouteData.$route(
  path: '/notifications',
  hasOverriddenOnExit: false,
  factory: $NotificationsRoute._fromState,
);

mixin $NotificationsRoute on GoRouteData {
  static NotificationsRoute _fromState(GoRouterState state) =>
      const NotificationsRoute();

  @override
  String get location => GoRouteData.$location('/notifications');

  @override
  void go(BuildContext context) => context.go(location);

  @override
  Future<T?> push<T>(BuildContext context) => context.push<T>(location);

  @override
  void pushReplacement(BuildContext context) =>
      context.pushReplacement(location);

  @override
  void replace(BuildContext context) => context.replace(location);
}

RouteBase get $favoritesRoute => GoRouteData.$route(
  path: '/favorites',
  hasOverriddenOnExit: false,
  factory: $FavoritesRoute._fromState,
);

mixin $FavoritesRoute on GoRouteData {
  static FavoritesRoute _fromState(GoRouterState state) =>
      const FavoritesRoute();

  @override
  String get location => GoRouteData.$location('/favorites');

  @override
  void go(BuildContext context) => context.go(location);

  @override
  Future<T?> push<T>(BuildContext context) => context.push<T>(location);

  @override
  void pushReplacement(BuildContext context) =>
      context.pushReplacement(location);

  @override
  void replace(BuildContext context) => context.replace(location);
}

RouteBase get $managedListingsRoute => GoRouteData.$route(
  path: '/listings',
  hasOverriddenOnExit: false,
  factory: $ManagedListingsRoute._fromState,
);

mixin $ManagedListingsRoute on GoRouteData {
  static ManagedListingsRoute _fromState(GoRouterState state) =>
      const ManagedListingsRoute();

  @override
  String get location => GoRouteData.$location('/listings');

  @override
  void go(BuildContext context) => context.go(location);

  @override
  Future<T?> push<T>(BuildContext context) => context.push<T>(location);

  @override
  void pushReplacement(BuildContext context) =>
      context.pushReplacement(location);

  @override
  void replace(BuildContext context) => context.replace(location);
}

RouteBase get $businessApplicationRoute => GoRouteData.$route(
  path: '/business/apply',
  hasOverriddenOnExit: false,
  factory: $BusinessApplicationRoute._fromState,
);

mixin $BusinessApplicationRoute on GoRouteData {
  static BusinessApplicationRoute _fromState(GoRouterState state) =>
      const BusinessApplicationRoute();

  @override
  String get location => GoRouteData.$location('/business/apply');

  @override
  void go(BuildContext context) => context.go(location);

  @override
  Future<T?> push<T>(BuildContext context) => context.push<T>(location);

  @override
  void pushReplacement(BuildContext context) =>
      context.pushReplacement(location);

  @override
  void replace(BuildContext context) => context.replace(location);
}

RouteBase get $salonRoute => GoRouteData.$route(
  path: '/business/salon',
  hasOverriddenOnExit: false,
  factory: $SalonRoute._fromState,
);

mixin $SalonRoute on GoRouteData {
  static SalonRoute _fromState(GoRouterState state) => const SalonRoute();

  @override
  String get location => GoRouteData.$location('/business/salon');

  @override
  void go(BuildContext context) => context.go(location);

  @override
  Future<T?> push<T>(BuildContext context) => context.push<T>(location);

  @override
  void pushReplacement(BuildContext context) =>
      context.pushReplacement(location);

  @override
  void replace(BuildContext context) => context.replace(location);
}

RouteBase get $salonPreviewRoute => GoRouteData.$route(
  path: '/business/salon/preview',
  hasOverriddenOnExit: false,
  factory: $SalonPreviewRoute._fromState,
);

mixin $SalonPreviewRoute on GoRouteData {
  static SalonPreviewRoute _fromState(GoRouterState state) =>
      const SalonPreviewRoute();

  @override
  String get location => GoRouteData.$location('/business/salon/preview');

  @override
  void go(BuildContext context) => context.go(location);

  @override
  Future<T?> push<T>(BuildContext context) => context.push<T>(location);

  @override
  void pushReplacement(BuildContext context) =>
      context.pushReplacement(location);

  @override
  void replace(BuildContext context) => context.replace(location);
}

RouteBase get $dashboardRoute => GoRouteData.$route(
  path: '/dashboard',
  hasOverriddenOnExit: false,
  factory: $DashboardRoute._fromState,
);

mixin $DashboardRoute on GoRouteData {
  static DashboardRoute _fromState(GoRouterState state) =>
      const DashboardRoute();

  @override
  String get location => GoRouteData.$location('/dashboard');

  @override
  void go(BuildContext context) => context.go(location);

  @override
  Future<T?> push<T>(BuildContext context) => context.push<T>(location);

  @override
  void pushReplacement(BuildContext context) =>
      context.pushReplacement(location);

  @override
  void replace(BuildContext context) => context.replace(location);
}

RouteBase get $listingStatsRoute => GoRouteData.$route(
  path: '/listings/:listingId/stats',
  hasOverriddenOnExit: false,
  factory: $ListingStatsRoute._fromState,
);

mixin $ListingStatsRoute on GoRouteData {
  static ListingStatsRoute _fromState(GoRouterState state) => ListingStatsRoute(
    listingId: int.parse(state.pathParameters['listingId']!),
  );

  ListingStatsRoute get _self => this as ListingStatsRoute;

  @override
  String get location => GoRouteData.$location(
    '/listings/${Uri.encodeComponent(_self.listingId.toString())}/stats',
  );

  @override
  void go(BuildContext context) => context.go(location);

  @override
  Future<T?> push<T>(BuildContext context) => context.push<T>(location);

  @override
  void pushReplacement(BuildContext context) =>
      context.pushReplacement(location);

  @override
  void replace(BuildContext context) => context.replace(location);
}

RouteBase get $editListingRoute => GoRouteData.$route(
  path: '/listings/:listingId/edit',
  hasOverriddenOnExit: false,
  factory: $EditListingRoute._fromState,
);

mixin $EditListingRoute on GoRouteData {
  static EditListingRoute _fromState(GoRouterState state) => EditListingRoute(
    listingId: int.parse(state.pathParameters['listingId']!),
    publish:
        _$convertMapValue(
          'publish',
          state.uri.queryParameters,
          _$boolConverter,
        ) ??
        false,
  );

  EditListingRoute get _self => this as EditListingRoute;

  @override
  String get location => GoRouteData.$location(
    '/listings/${Uri.encodeComponent(_self.listingId.toString())}/edit',
    queryParams: {
      if (_self.publish != false) 'publish': _self.publish.toString(),
    },
  );

  @override
  void go(BuildContext context) => context.go(location);

  @override
  Future<T?> push<T>(BuildContext context) => context.push<T>(location);

  @override
  void pushReplacement(BuildContext context) =>
      context.pushReplacement(location);

  @override
  void replace(BuildContext context) => context.replace(location);
}

T? _$convertMapValue<T>(
  String key,
  Map<String, String> map,
  T? Function(String) converter,
) {
  final value = map[key];
  return value == null ? null : converter(value);
}

bool _$boolConverter(String value) {
  switch (value) {
    case 'true':
      return true;
    case 'false':
      return false;
    default:
      throw UnsupportedError('Cannot convert "$value" into a bool.');
  }
}
