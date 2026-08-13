import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_providers.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_vehicle_step.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_commercial_step.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_contact_step.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_media_step.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_review_step.dart';

class ListingFormScreen extends ConsumerStatefulWidget {
  const ListingFormScreen({this.listingId, super.key});

  final int? listingId;

  @override
  ConsumerState<ListingFormScreen> createState() => _ListingFormScreenState();
}

class _ListingFormScreenState extends ConsumerState<ListingFormScreen> {
  var _step = 0;

  @override
  Widget build(BuildContext context) {
    final session = ref.watch(sessionControllerProvider);
    final user = session.user;
    if (session.status != SessionStatus.authenticated || user == null) {
      return Scaffold(
        appBar: AppBar(title: Text(_title(context))),
        body: Center(child: Text(context.l10n.listingSignInRequired)),
      );
    }

    final scope = (ownerId: user.id, listingId: widget.listingId);
    final controller = ref.watch(listingFormControllerProvider(scope));
    if (controller.failure != null && controller.makes.isEmpty) {
      return Scaffold(
        appBar: AppBar(title: Text(_title(context))),
        body: Center(child: Text(context.l10n.listingPolicyLoadError)),
      );
    }
    if (!controller.policy.listingCreationAllowed && widget.listingId == null) {
      return Scaffold(
        appBar: AppBar(title: Text(_title(context))),
        body: Padding(
          padding: const EdgeInsets.all(AppSpacing.lg),
          child: Center(child: Text(context.l10n.listingPolicyCreationBlocked)),
        ),
      );
    }
    return Scaffold(
      appBar: AppBar(title: Text(_title(context))),
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(
              maxWidth: AppSizes.contentMaxWidth,
            ),
            child: switch (_step) {
              0 => ListingVehicleStep(
                controller: controller,
                onContinue: () => setState(() => _step = 1),
              ),
              1 => ListingCommercialStep(
                controller: controller,
                onBack: () => setState(() => _step = 0),
                onContinue: () => setState(() => _step = 2),
              ),
              2 => ListingContactStep(
                controller: controller,
                onBack: () => setState(() => _step = 1),
                onContinue: () => setState(() => _step = 3),
              ),
              3 => ListingMediaStep(
                coordinator: ref.watch(listingMediaCoordinatorProvider(scope)),
                onBack: () => setState(() => _step = 2),
                onContinue: () => setState(() => _step = 4),
              ),
              _ => ListingReviewStep(
                draft: controller.draft,
                submit: ref.watch(listingSubmitControllerProvider(scope)),
                onBack: () => setState(() => _step = 3),
                onSuccess: () => Navigator.of(context).pop(),
                minimumImages: controller.minimumImages,
              ),
            },
          ),
        ),
      ),
    );
  }

  String _title(BuildContext context) => widget.listingId == null
      ? context.l10n.listingCreateTitle
      : context.l10n.listingEditTitle;
}
