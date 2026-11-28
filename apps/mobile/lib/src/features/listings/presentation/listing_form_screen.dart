import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/auth_providers.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/otp/widgets/inline_otp_sheet.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_vehicle_selection.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_media_coordinator.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_providers.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_submit_failure_text.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_vehicle_section.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_appearance_section.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_market_section.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_equipment_section.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_condition_section.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_commercial_section.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_description_section.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_contact_section.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_media_section.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_video_trim_screen.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_media_asset.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/widgets/listing_review_section.dart';
import 'package:avtoline_mobile/src/features/salon/presentation/salon_providers.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';

/// A single continuously scrolling page — no per-step "next" button. Each
/// section reveals the next one as soon as its prerequisites are met, and
/// the view auto-scrolls down to bring newly revealed content into frame,
/// mirroring how the web app's create-listing form behaves.
class ListingFormScreen extends ConsumerStatefulWidget {
  const ListingFormScreen({this.listingId, this.publishDraft = false, super.key});

  final int? listingId;

  /// Editing a bulk-import draft: saving it publishes it (→ review).
  final bool publishDraft;

  @override
  ConsumerState<ListingFormScreen> createState() => _ListingFormScreenState();
}

class _ListingFormScreenState extends ConsumerState<ListingFormScreen> {
  late final bool _isEdit = widget.listingId != null;

  /// Editing an existing listing still requires an already-authenticated
  /// owner (unchanged). Creating a new one no longer does: an anonymous
  /// author gets a fixed local-storage scope, captured once here so it
  /// can never change mid-session — otherwise Riverpod would recreate the
  /// form/media/submit controllers under a new key the moment login
  /// succeeds at final submit, losing everything the user just filled in.
  late final int _ownerId = _initialOwnerId();

  final _scrollController = ScrollController();
  final _revealed = <String>{};
  String? _vehicleScope;
  Timer? _pendingReveal;
  final _modelKey = GlobalKey();
  final _detailsKey = GlobalKey();
  final _detailsBottomKey = GlobalKey();
  final _appearanceKey = GlobalKey();
  final _extrasKey = GlobalKey();
  final _mediaKey = GlobalKey();
  final _commercialKey = GlobalKey();
  final _descriptionKey = GlobalKey();
  final _contactKey = GlobalKey();
  final _reviewKey = GlobalKey();

  /// Which trim-candidate localId the trim screen has already been pushed
  /// for — guards against pushing it again on every rebuild while it's
  /// still open (coordinator.trimCandidate itself only clears once the
  /// user cancels or the upload actually succeeds, both of which happen
  /// well after this build already ran).
  String? _trimHandledForLocalId;

  /// A dealer's salon name/phone — what the server stores on every dealer
  /// listing (CarService: companyName; salon phone, else the sign-in
  /// phone). Null for a private seller, or while/if the salon can't be
  /// loaded: the fields then stay the seller's own, as on web.
  ({String name, String phone})? _salonContact;

  int _initialOwnerId() {
    final session = ref.read(sessionControllerProvider);
    if (session.status == SessionStatus.authenticated) return session.user!.id;
    return _isEdit ? -1 : anonymousListingOwnerId;
  }

  @override
  void initState() {
    super.initState();
    unawaited(_loadSalonContact());
  }

  Future<void> _loadSalonContact() async {
    final user = ref.read(sessionControllerProvider).user;
    if (user == null || user.role != 'DEALER') return;
    final result = await ref.read(salonRepositoryProvider).getSalon();
    if (!mounted) return;
    switch (result) {
      case Success(value: final salon):
        final name = salon.published.companyName?.trim() ?? '';
        final salonPhone = salon.published.phone?.trim() ?? '';
        if (name.isEmpty) return;
        setState(() => _salonContact = (
              name: name,
              phone: salonPhone.isNotEmpty ? salonPhone : user.phone,
            ));
      case Failure(failure: final failure):
        // the fields stay editable; the server still stores the salon's
        debugPrint('listing form: salon contact not loaded — $failure');
    }
  }

  @override
  void dispose() {
    _pendingReveal?.cancel();
    _scrollController.dispose();
    super.dispose();
  }

  /// Pushed once per picked video (see the trimCandidate check in [build])
  /// — stays open internally across a failed confirm (its own retry UI),
  /// only ever resolving on an explicit cancel or a confirmed, really
  /// uploaded trim. [ListingMediaCoordinator.cancelTrim] isn't called on a
  /// successful confirm: [ListingMediaCoordinator.confirmTrim] already
  /// cleared trimCandidate itself before this future resolves.
  Future<void> _openTrimScreen(
    ListingMediaCoordinator media,
    ListingMediaAsset asset,
  ) async {
    final confirmed = await Navigator.of(context).push<bool>(
      MaterialPageRoute(
        builder: (_) => ListingVideoTrimScreen(
          asset: asset,
          onConfirm: media.confirmTrim,
        ),
      ),
    );
    _trimHandledForLocalId = null;
    if (confirmed != true) {
      media.cancelTrim();
    }
  }

  /// Scrolls [key]'s subtree into view the first time [id] appears — a
  /// no-op on every later rebuild, since [_revealed] only ever grows.
  ///
  /// A field auto-selecting (make → model → year → generation → fuel →
  /// ...) fires a burst of several reveals within the same second, one
  /// per field. Each used to start its own independent scroll animation,
  /// so several competing `Scrollable.ensureVisible` calls would land
  /// mid-flight and visibly redirect the scroll position — the "shakes/
  /// flickers" the user reported. There's only ever one pending timer
  /// now: a later reveal in the same burst cancels and replaces the
  /// earlier one, so the view animates once, straight to wherever the
  /// cascade actually settled, instead of stuttering through every
  /// intermediate stop along the way.
  ///
  /// A section can also become ready mid-keystroke (e.g. typing "0" into
  /// mileage already makes the commercial section valid), and jumping the
  /// scroll position right then yanks the view away from the field the
  /// user is still typing into. So this waits a beat, then checks whether
  /// a field still has focus before actually scrolling — if it does, the
  /// user is still busy and the scroll is skipped rather than fought over
  /// (it'll happen next time something else triggers a reveal).
  void _reveal(String id, GlobalKey key, {double alignment = 0.05}) {
    if (!_revealed.add(id)) return;
    _pendingReveal?.cancel();
    // Shorter than ListingFormController.autoSelectDelay (900ms): two
    // fields that become ready in the same tick (no real gap between
    // them) still coalesce into one scroll, but two fields spaced out by
    // an actual auto-select pause each get their own — the user watches
    // the page settle, then scroll down to the next thing, then settle
    // again, instead of either a single scroll snapping straight to
    // wherever the whole cascade eventually finished, or several
    // scrolls firing back to back and fighting each other mid-flight.
    _pendingReveal = Timer(const Duration(milliseconds: 600), () {
      _pendingReveal = null;
      if (!mounted) return;
      final focusContext = FocusManager.instance.primaryFocus?.context;
      if (focusContext != null &&
          (focusContext.widget is EditableText ||
              focusContext.findAncestorStateOfType<EditableTextState>() !=
                  null)) {
        return;
      }
      final target = key.currentContext;
      if (target == null) return;
      // Safe: target is BuildContext.currentContext fetched fresh right
      // here (not carried across the delay), and the widget is already
      // confirmed mounted above.
      Scrollable.ensureVisible(
        // ignore: use_build_context_synchronously
        target,
        duration: const Duration(milliseconds: 450),
        curve: Curves.easeOutCubic,
        alignment: alignment,
        alignmentPolicy: alignment > 0.5
            ? ScrollPositionAlignmentPolicy.keepVisibleAtEnd
            : ScrollPositionAlignmentPolicy.explicit,
      );
    });
  }

  @override
  Widget build(BuildContext context) {
    final session = ref.watch(sessionControllerProvider);
    if (_isEdit &&
        (session.status != SessionStatus.authenticated ||
            session.user == null)) {
      return Scaffold(
        appBar: AppBar(title: Text(_title(context))),
        body: Center(child: Text(context.l10n.listingSignInRequired)),
      );
    }

    final scope = (ownerId: _ownerId, listingId: widget.listingId);
    final controller = ref.watch(listingFormControllerProvider(scope));
    // Watched unconditionally (not just while media is being edited): this
    // provider is autoDispose, so it would otherwise get torn down once the
    // widget tree below it stops watching, and a later ref.read would spin
    // up a fresh, not-yet-initialized coordinator that has lost every
    // picked-but-not-yet-uploaded item.
    final media = ref.watch(listingMediaCoordinatorProvider(scope));
    final trimCandidate = media.trimCandidate;
    if (trimCandidate != null &&
        _trimHandledForLocalId != trimCandidate.localId) {
      _trimHandledForLocalId = trimCandidate.localId;
      // Navigator.push during build is unsafe — same one-frame defer every
      // other post-build side effect in this screen already uses.
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted) return;
        _openTrimScreen(media, trimCandidate);
      });
    }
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

    final draft = controller.draft;
    // Matches web's exact card order: vehicle specs → appearance (color) →
    // market/equipment/condition + media → price/location → description +
    // contact → review. Each gate below only requires what's actually
    // needed to answer the next card, same "reveal as you go" pattern as
    // the vehicle step.
    final vehicleReady = controller.canContinueVehicleStep;
    final appearanceReady = controller.canContinueAppearanceStep;
    // A guest's photos/video go through the same real upload as a signed-in
    // author's (see ListingMediaCoordinator) — no separate "just picked
    // locally" bar for them any more, same single readyForSubmit gate web
    // applies regardless of auth state.
    final mediaReady = appearanceReady && media.readyForSubmit;
    final commercialReady = mediaReady && controller.canContinueCommercialStep;
    final contactReady = commercialReady && controller.canContinueContactStep;

    final vehicleScope = '${draft.makeId}|${draft.modelId}|${draft.year}';
    if (_vehicleScope != vehicleScope) {
      _vehicleScope = vehicleScope;
      _pendingReveal?.cancel();
      _revealed.clear();
    }
    if (draft.makeId != null) _reveal('model', _modelKey);
    if (draft.year != null) _reveal('details', _detailsKey);
    // The vehicle-details block (body type, generation, fuel, gear,
    // transmission, modification) keeps growing as the auto-select
    // cascade fills each one in, well after 'details' above has already
    // fired once — without this, the view only ever scrolls to the top
    // of that block and then never follows it down as it grows, leaving
    // later fields to appear below the fold with no visual cue. Each
    // distinct combination of answered fields is a fresh id, so every
    // real step in the cascade gets its own scroll to the block's
    // current bottom, same debounced/animated way every other reveal
    // does. Aligned near the *bottom* of the viewport (not the usual
    // 0.05-from-top every other reveal uses) — this target is the
    // bottom edge of what's rendered so far, so pinning it to the top
    // would scroll past everything already answered and leave the
    // screen looking mostly blank below it; pinning it near the bottom
    // instead keeps all of that visible above it, which is what "scroll
    // all the way down to what's been filled in" actually looks like.
    // Skipped while the controller is paused (see
    // ListingFormController.cascadePaused): a clear can change this
    // signature (any of these fields going back to null is a fresh,
    // never-seen id, same as answering a new one) — without this guard,
    // clearing e.g. fuel type immediately scrolled the view further down
    // again, as if the user had just answered a step, when they'd in fact
    // just asked to undo one.
    if (draft.year != null && !controller.cascadePaused) {
      _reveal(
        'details-${_vehicleSignature(draft.vehicle)}',
        _detailsBottomKey,
        alignment: 0.85,
      );
    }
    if (vehicleReady) _reveal('appearance', _appearanceKey);
    if (appearanceReady) {
      // Color reveals several sections together. Schedule only the first
      // section so a later media reveal cannot replace the market target.
      if (controller.markets.isNotEmpty || controller.extras.isNotEmpty) {
        _reveal('extras', _extrasKey);
      } else {
        _reveal('media', _mediaKey);
      }
    }
    if (mediaReady) _reveal('commercial', _commercialKey);
    if (commercialReady) _reveal('description', _descriptionKey);
    if (commercialReady) _reveal('contact', _contactKey);
    if (contactReady) _reveal('review', _reviewKey);

    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(_title(context)),
            if (!_isEdit)
              Text(
                context.l10n.listingFreeNote,
                style: Theme.of(context).textTheme.bodySmall,
              ),
          ],
        ),
        actions: [
          if (!_isEdit)
            PopupMenuButton<void>(
              tooltip: context.l10n.listingInfoTitle,
              icon: const Icon(Icons.info_outline),
              position: PopupMenuPosition.under,
              offset: const Offset(0, 4),
              constraints: const BoxConstraints(maxWidth: 300),
              color: Theme.of(context).colorScheme.surface,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(AppRadii.md),
                side: BorderSide(
                  color: Theme.of(context).colorScheme.outlineVariant,
                ),
              ),
              itemBuilder: (context) => [
                PopupMenuItem<void>(
                  enabled: false,
                  child: DefaultTextStyle(
                    style: Theme.of(context).textTheme.bodySmall!,
                    child: Column(
                      key: const ValueKey('listing-info-popover'),
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          context.l10n.listingInfoTitle,
                          style: Theme.of(context).textTheme.titleSmall,
                        ),
                        const SizedBox(height: AppSpacing.sm),
                        Text(context.l10n.listingInfoDescription),
                        const SizedBox(height: AppSpacing.sm),
                        // an active salon has its own quotas (ListingAbuseGuard)
                        Text(
                          session.user?.role == 'DEALER'
                              ? context.l10n.listingLimitsNoteDealer
                              : context.l10n.listingLimitsNote,
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
        ],
      ),
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(
              maxWidth: AppSizes.contentMaxWidth,
            ),
            child: ListView(
              controller: _scrollController,
              padding: const EdgeInsets.fromLTRB(
                AppSpacing.lg,
                AppSpacing.sm,
                AppSpacing.lg,
                AppSpacing.lg,
              ),
              children: [
                if (widget.publishDraft)
                  Card(
                    key: const Key('draftBanner'),
                    color: AppColors.brandSoft,
                    child: Padding(
                      padding: const EdgeInsets.all(AppSpacing.sm),
                      child: Text(context.l10n.listingEditDraftBanner),
                    ),
                  ),
                ListingVehicleSection(
                  showIntroduction: false,
                  controller: controller,
                  modelKey: _modelKey,
                  detailsKey: _detailsKey,
                  detailsBottomKey: _detailsBottomKey,
                ),
                if (vehicleReady) ...[
                  const SizedBox(height: AppSpacing.lg),
                  KeyedSubtree(
                    key: _appearanceKey,
                    child: ListingAppearanceSection(controller: controller),
                  ),
                ],
                if (appearanceReady) ...[
                  const SizedBox(height: AppSpacing.lg),
                  KeyedSubtree(
                    key: _extrasKey,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        ListingMarketSection(controller: controller),
                        const SizedBox(height: AppSpacing.lg),
                        ListingEquipmentSection(controller: controller),
                        const SizedBox(height: AppSpacing.lg),
                        ListingConditionSection(controller: controller),
                      ],
                    ),
                  ),
                  const SizedBox(height: AppSpacing.lg),
                  KeyedSubtree(
                    key: _mediaKey,
                    child: ListingMediaSection(coordinator: media),
                  ),
                ],
                if (mediaReady) ...[
                  const SizedBox(height: AppSpacing.lg),
                  KeyedSubtree(
                    key: _commercialKey,
                    child: ListingCommercialSection(controller: controller),
                  ),
                ],
                if (commercialReady) ...[
                  const SizedBox(height: AppSpacing.lg),
                  KeyedSubtree(
                    key: _descriptionKey,
                    child: ListingDescriptionSection(controller: controller),
                  ),
                  const SizedBox(height: AppSpacing.lg),
                  KeyedSubtree(
                    key: _contactKey,
                    child: ListingContactSection(
                      controller: controller,
                      salonContact: _salonContact,
                    ),
                  ),
                ],
                if (contactReady) ...[
                  const SizedBox(height: AppSpacing.lg),
                  KeyedSubtree(
                    key: _reviewKey,
                    child: ListingReviewSection(
                      publishDraft: widget.publishDraft,
                      draft: draft,
                      submit: ref.watch(listingSubmitControllerProvider(scope)),
                      onSuccess: () => Navigator.of(context).pop(),
                      onSubmit: () => _submit(scope, media),
                    ),
                  ),
                ],
                const SizedBox(height: AppSpacing.lg),
              ],
            ),
          ),
        ),
      ),
    );
  }

  /// Publishes the listing: logs the author in first if needed (as an
  /// overlay, so the filled-in form survives), finishes any media uploads
  /// that could only start once authenticated, then submits. Returns an
  /// error message, or `null` on success.
  Future<String?> _submit(
    ListingFormScope scope,
    ListingMediaCoordinator media,
  ) async {
    if (ref.read(sessionControllerProvider).status !=
        SessionStatus.authenticated) {
      final authenticated = await InlineOtpSheet.show(context);
      if (!authenticated || !mounted) return null;
    }

    await media.uploadPending();
    if (!mounted) return null;
    if (!media.readyForSubmit) {
      return context.l10n.listingSubmitMediaPending;
    }

    final form = ref.read(listingFormControllerProvider(scope));
    final submit = ref.read(listingSubmitControllerProvider(scope));
    final ok = await submit.submit(
      form.draft,
      minimumImages: form.minimumImages,
    );
    if (!mounted) return null;
    if (ok) return null;
    // the real cause stays visible to whoever debugs it, even when it has no text of its own
    debugPrint('listing submit failed: ${submit.failure?.code} (${submit.failure?.statusCode})');
    return listingSubmitFailureText(context.l10n, submit.failure);
  }

  String _title(BuildContext context) => widget.listingId == null
      ? context.l10n.listingCreateTitle
      : context.l10n.listingEditTitle;
}

/// A cheap key for "has anything about the vehicle's spec selection
/// changed" — every distinct combination of answers is a distinct string,
/// which is exactly what [_ListingFormScreenState._reveal] needs to fire a
/// fresh scroll on each real step of the auto-select cascade.
String _vehicleSignature(ListingVehicleSelection vehicle) => [
  vehicle.categoryId,
  vehicle.generationId,
  vehicle.fuelTypeId,
  vehicle.gearId,
  vehicle.transmissionId,
  vehicle.modificationId,
].join('|');
