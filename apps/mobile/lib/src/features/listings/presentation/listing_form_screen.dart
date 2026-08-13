import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_providers.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_vehicle_step.dart';

class ListingFormScreen extends ConsumerWidget {
  const ListingFormScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final session = ref.watch(sessionControllerProvider);
    final user = session.user;
    if (session.status != SessionStatus.authenticated || user == null) {
      return Scaffold(
        appBar: AppBar(title: Text(context.l10n.listingCreateTitle)),
        body: Center(child: Text(context.l10n.listingSignInRequired)),
      );
    }

    final controller = ref.watch(listingFormControllerProvider(user.id));
    return Scaffold(
      appBar: AppBar(title: Text(context.l10n.listingCreateTitle)),
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(
              maxWidth: AppSizes.contentMaxWidth,
            ),
            child: ListingVehicleStep(controller: controller),
          ),
        ),
      ),
    );
  }
}
