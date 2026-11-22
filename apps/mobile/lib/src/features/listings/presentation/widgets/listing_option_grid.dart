import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_option.dart';

/// A tappable grid of options, replacing native dropdowns everywhere in the
/// listing form so every field looks and behaves the same way (matches the
/// web app's picker grids). Renders a search box above the chips once there
/// are enough options that scanning them without one would be painful.
///
/// Options carrying [ListingCatalogOption.logoUrl] (makes) or
/// [ListingCatalogOption.iconUrl] (body types) render as an icon+name card
/// grid; [ListingCatalogOption.photoUrl] (generations) renders as a wider
/// photo tile grid; [ListingCatalogOption.hex] (colors) renders chips with
/// a leading color swatch — all matching web's pickers. Everything else is
/// a plain chip row.
///
/// This widget sizes itself to its content: collapsed (see below) it's a
/// compact pill meant to sit side by side with other collapsed fields in a
/// `Wrap`, same as web's SelectedChipRow; expanded, it claims the full
/// width offered to it. A parent laying out several of these in a `Wrap`
/// gets exactly web's density — answered fields packed together, and the
/// one field still being picked on its own full-width line — instead of
/// every field getting its own line regardless of whether it needs it.
///
/// Every field collapses into a compact summary pill once answered — same
/// as web — instead of staying expanded forever, regardless of how many
/// options it had: a short field (fuel type, gear, ...) with just one real
/// choice still doesn't need to keep claiming a whole row for itself once
/// that choice is made. [searchThreshold] only governs whether the
/// *expanded* (still being picked) view wants a search box — a short list
/// never does. The full-row width itself is unconditional for that view:
/// an unanswered field sizing to its own content once sat inline right
/// next to an *answered* field's collapsed pill in the same `Wrap` row,
/// reading as if it were already part of that "chosen" group. There's no
/// separate "reopen to change" affordance: tapping the pill clears the
/// field (via [onClear]) and the grid reappears for a fresh pick, exactly
/// like web's SelectedChip.
class ListingOptionGrid extends StatefulWidget {
  const ListingOptionGrid({
    required this.label,
    required this.values,
    required this.selectedId,
    required this.onChanged,
    this.onClear,
    this.onSearchChanged,
    this.otherValues,
    this.otherLabel,
    this.onShowOther,
    this.showOther = false,
    this.loading = false,
    this.enabled = true,
    this.forceIconGrid = false,
    this.fallbackIcon = Icons.directions_car_outlined,
    this.startCollapsed = false,
    this.placeholder,
    this.fullWidthCollapsed = false,
    this.expanded,
    this.onExpandedChanged,
    super.key,
  });

  final String label;
  final List<ListingCatalogOption> values;
  final String? selectedId;
  final bool loading;
  final bool enabled;
  final ValueChanged<ListingCatalogOption> onChanged;

  /// When true, an unanswered field renders as a closed, tappable
  /// placeholder pill instead of auto-expanding its grid — the filter
  /// context wants the picker to stay out of the way until the user
  /// explicitly asks for it, unlike the create-listing flow (the default,
  /// `false`), which auto-expands the next unanswered field to guide the
  /// user step by step. Clearing a field also returns it to this closed
  /// state rather than reopening the grid automatically.
  final bool startCollapsed;

  /// Text shown on the closed placeholder pill when [startCollapsed] is
  /// true and nothing is selected yet. Defaults to [label] itself.
  final String? placeholder;

  /// When true, the closed placeholder/summary pill stretches to fill
  /// whatever width its parent gives it (a `Row`'s `Expanded`, or a plain
  /// full-width slot) instead of sizing to its own content — for a field
  /// the caller is explicitly laying out at a fixed width (e.g. make/model
  /// sitting 50/50 on one row), rather than several short fields packed
  /// side by side in a `Wrap`.
  final bool fullWidthCollapsed;

  /// Renders as the standard card grid (see [_IconGrid]) even when none of
  /// [values] carry a real logo/icon — a model or year has no artwork of
  /// its own, but should still look like the same kind of picker as make/
  /// body type (same columns, card shape, radius) instead of falling back
  /// to a plain chip list, which read as an inconsistent, "however it
  /// comes" layout next to them.
  final bool forceIconGrid;

  /// An icon to show in place of a missing per-option logo/icon — defaults
  /// to a generic car glyph, matching the original behavior for make/body
  /// type (real per-option artwork most of the time, this glyph only for
  /// the rare option missing its own). Pass `null` explicitly for a field
  /// with no artwork of its own at all (model, year — see
  /// [forceIconGrid]): repeating one generic glyph on every single cell
  /// there read as noise, not information, so those fields opt out of an
  /// icon slot entirely instead of inheriting this default.
  final IconData? fallbackIcon;

  /// Clears the field back to unanswered. Fields short enough to never
  /// collapse (see [searchThreshold]) don't need this.
  final VoidCallback? onClear;

  /// For a field whose full option list isn't fetched up front (e.g.
  /// makes — the catalog is too large to load entirely), this fires on
  /// every search-box keystroke so the caller can re-query the backend
  /// and hand back a fresh [values] list, on top of the instant local
  /// filtering this widget already does against whatever it currently
  /// has.
  final ValueChanged<String>? onSearchChanged;

  /// Extra options not part of the curated default view — e.g. every make
  /// beyond the "popular" set, or every model beyond the suggested/first
  /// 20 — shown as a second section behind a "[otherLabel]" text link
  /// instead of cluttering [values] with everything up front, matching
  /// web's MakePicker/ModelPickerPanel. `null` (the default) means this
  /// field has nothing extra to reveal.
  final List<ListingCatalogOption>? otherValues;
  final String? otherLabel;
  final VoidCallback? onShowOther;

  /// Whether [otherValues] is currently revealed as its own grid — while
  /// false, [otherLabel] renders as the tappable reveal link instead.
  final bool showOther;

  /// Lifts the open/closed state to the caller — `null` (the default)
  /// keeps it internal, as every other field does. A caller that lays out
  /// several [startCollapsed] fields sharing one row (e.g. make/model
  /// 50/50) needs this: while one of them is actively being picked, it
  /// should claim the full row on its own instead of staying squeezed
  /// into its half — something only the caller, watching every sibling at
  /// once, can decide.
  final bool? expanded;

  /// Fires whenever this field's own open/closed state would change —
  /// only meaningful together with [expanded]. Ignored otherwise.
  final ValueChanged<bool>? onExpandedChanged;

  static const searchThreshold = 8;

  @override
  State<ListingOptionGrid> createState() => _ListingOptionGridState();
}

class _ListingOptionGridState extends State<ListingOptionGrid> {
  final _search = TextEditingController();
  var _query = '';
  late var _expanded = !widget.startCollapsed && widget.selectedId == null;

  /// The effective open/closed state — [widget.expanded] when the caller
  /// controls it, otherwise this widget's own internal state.
  bool get _isExpanded => widget.expanded ?? _expanded;

  void _setExpanded(bool value) {
    if (widget.onExpandedChanged != null) {
      widget.onExpandedChanged!(value);
    } else {
      setState(() => _expanded = value);
    }
  }

  @override
  void didUpdateWidget(covariant ListingOptionGrid oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.selectedId == null && widget.selectedId != null) {
      // Covers auto-select: a manual pick collapses immediately in its own
      // handler below, but an auto-selected value only ever shows up here,
      // as a prop change from unselected to selected.
      _expanded = false;
    } else if (!widget.startCollapsed &&
        oldWidget.selectedId != null &&
        widget.selectedId == null) {
      // Only auto-reopens the grid on external clear when the field isn't
      // in startCollapsed mode — there, clearing should return to the
      // closed placeholder pill, not spring the grid back open unasked.
      _expanded = true;
    } else if (widget.startCollapsed &&
        oldWidget.selectedId != null &&
        widget.selectedId == null) {
      _expanded = false;
    }
  }

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final selected = _selected();
    final Widget child;
    if (!_isExpanded && selected != null) {
      child = _CollapsedSummary(
        key: const ValueKey('collapsed'),
        label: widget.label,
        option: selected,
        onClear: widget.enabled ? widget.onClear : null,
        fullWidth: widget.fullWidthCollapsed,
      );
    } else if (!_isExpanded && selected == null) {
      child = _CollapsedPlaceholder(
        key: const ValueKey('placeholder'),
        text: widget.placeholder ?? widget.label,
        onTap: widget.enabled ? () => _setExpanded(true) : null,
        fullWidth: widget.fullWidthCollapsed,
      );
    } else {
      final expanded = _Expanded(
        label: widget.label,
        values: widget.values,
        selectedId: widget.selectedId,
        loading: widget.loading,
        enabled: widget.enabled,
        query: _query,
        onQueryChanged: (value) {
          setState(() => _query = value);
          widget.onSearchChanged?.call(value);
        },
        searchController: _search,
        onSelected: (option) {
          widget.onChanged(option);
          _setExpanded(false);
        },
        otherValues: widget.otherValues,
        otherLabel: widget.otherLabel,
        onShowOther: widget.onShowOther,
        showOther: widget.showOther,
        forceIconGrid: widget.forceIconGrid,
        fallbackIcon: widget.fallbackIcon,
        // A startCollapsed field that opened but wasn't answered needs an
        // explicit way back to the closed pill — it didn't auto-open, so it
        // shouldn't only be dismissible by forcing a pick.
        onClose: widget.startCollapsed ? () => _setExpanded(false) : null,
      );
      // Any field still being picked — short or long — claims the full row,
      // explicitly sizing to the available width so it still lays out
      // correctly as a Wrap child (a Wrap gives children only as much width
      // as they ask for). A short unanswered field (gear, ...) used to size
      // itself to its own content instead, so it sat inline right next to
      // an already-*answered* field's collapsed pill in the same Wrap row —
      // reading as if it were part of that "already chosen" group, when it
      // was in fact still waiting on the user. Only a genuinely *answered*
      // field (the branch above) stays a compact pill packed with others.
      // startCollapsed fields open as a distinct panel, not inline content
      // that runs straight into whatever field sits below it — a bordered
      // card gives it a felt top and bottom edge, matching how web's own
      // picker panels read as a contained surface.
      final panelled = widget.startCollapsed
          ? Container(
              padding: const EdgeInsets.all(AppSpacing.sm),
              decoration: BoxDecoration(
                border: Border.all(color: AppColors.border),
                borderRadius: BorderRadius.circular(AppRadii.md),
              ),
              child: expanded,
            )
          : expanded;
      child = LayoutBuilder(
        key: const ValueKey('expanded-full'),
        builder: (context, constraints) =>
            SizedBox(width: constraints.maxWidth, child: panelled),
      );
    }
    // An auto-select (make → model → year → body type → ...) collapses
    // several fields into pills in quick succession; without this, each
    // one is an instant, silent cut from grid to pill — several of those
    // back to back is exactly the "flickering" the user reported. A
    // cross-fade makes every auto-collapse visibly readable as "this just
    // got picked for you" instead of the screen just snapping around.
    //
    // Fade only — no SizeTransition. SizeTransition never shrink-wraps
    // its own cross axis (the un-animated one always fills whatever
    // width it's offered, by design — it's meant for expanding panels,
    // not content-sized chips), so wrapping a collapsed pill in one
    // forced every single pill to claim the *entire* row width instead
    // of sizing to its own content — exactly what was stacking every
    // answered field into its own row instead of packing them side by
    // side. The outer AnimatedSize in the parent groups still smooths
    // the resulting height change.
    return AnimatedSwitcher(
      duration: const Duration(milliseconds: 320),
      switchInCurve: Curves.easeOut,
      switchOutCurve: Curves.easeIn,
      // AnimatedSwitcher's own default layoutBuilder stacks children with
      // Alignment.center — harmless for a field sitting in a Wrap (there
      // the whole thing is already only as wide as its content), but a
      // field placed directly in a stretch-aligned Column (color, market
      // — anything not sharing a row with siblings) gets stretched to
      // the full row width by that Column, and the *default* centering
      // then floats the actual pill in the middle of all that extra
      // space instead of pinning it to the left like every other field.
      layoutBuilder: (currentChild, previousChildren) => Stack(
        alignment: Alignment.centerLeft,
        children: [...previousChildren, ?currentChild],
      ),
      transitionBuilder: (child, animation) =>
          FadeTransition(opacity: animation, child: child),
      child: child,
    );
  }

  ListingCatalogOption? _selected() {
    for (final value in widget.values) {
      if (value.id == widget.selectedId) return value;
    }
    for (final value in widget.otherValues ?? const []) {
      if (value.id == widget.selectedId) return value;
    }
    return null;
  }
}

class _Expanded extends StatelessWidget {
  const _Expanded({
    required this.label,
    required this.values,
    required this.selectedId,
    required this.loading,
    required this.enabled,
    required this.query,
    required this.onQueryChanged,
    required this.searchController,
    required this.onSelected,
    this.otherValues,
    this.otherLabel,
    this.onShowOther,
    this.showOther = false,
    this.forceIconGrid = false,
    this.fallbackIcon,
    this.onClose,
  });

  final String label;
  final List<ListingCatalogOption> values;
  final String? selectedId;
  final bool loading;
  final bool enabled;
  final String query;
  final ValueChanged<String> onQueryChanged;
  final TextEditingController searchController;
  final ValueChanged<ListingCatalogOption> onSelected;
  final List<ListingCatalogOption>? otherValues;
  final String? otherLabel;
  final VoidCallback? onShowOther;
  final bool showOther;

  /// Collapses back to the closed placeholder without picking anything —
  /// only set for a [ListingOptionGrid.startCollapsed] field, which didn't
  /// auto-open and so needs an explicit way to close again.
  final VoidCallback? onClose;

  /// Renders as the same icon+name grid as makes/body types even though
  /// these options carry no logo/icon of their own (model, year) — matches
  /// web standardizing every vehicle-identity picker onto one grid shape
  /// instead of some being a plain chip list.
  final bool forceIconGrid;
  final IconData? fallbackIcon;

  @override
  Widget build(BuildContext context) {
    final normalizedQuery = query.trim().toLowerCase();
    final isSearching = normalizedQuery.isNotEmpty;
    final visible = !isSearching
        ? values
        : values
              .where(
                (value) =>
                    value.name.toLowerCase().contains(normalizedQuery) ||
                    value.memberMatching(normalizedQuery) != null,
              )
              .toList();
    final hasPhotos = values.any((value) => value.photoUrl != null);
    final hasIcons =
        forceIconGrid ||
        values.any((value) => value.logoUrl != null || value.iconUrl != null);
    final hasColors = values.any((value) => value.hex != null);
    final tappable = enabled && !loading;
    // Extra options beyond the curated default view only make sense
    // outside of an active search — typing already searches everything
    // (see [ListingOptionGrid.otherValues]'s doc), so showing a second
    // "show all"/"other" section on top of search results would just be
    // redundant clutter web doesn't have either.
    final other = isSearching ? null : otherValues;

    Widget grid(List<ListingCatalogOption> options) {
      if (hasPhotos) {
        return _PhotoGrid(
          values: options,
          selectedId: selectedId,
          enabled: tappable,
          onSelected: onSelected,
        );
      }
      if (hasIcons) {
        return _IconGrid(
          values: options,
          selectedId: selectedId,
          enabled: tappable,
          fallbackIcon: fallbackIcon,
          onSelected: onSelected,
          query: normalizedQuery,
          // A long list (makes) fills the row edge-to-edge in even
          // columns, like a real grid; a short one (body types, usually
          // just a couple of options) sizes to its own content instead
          // of stretching tiles out to fill space that isn't there to
          // fill.
          dense: values.length > ListingOptionGrid.searchThreshold,
        );
      }
      if (hasColors) {
        return _ColorGrid(
          values: options,
          selectedId: selectedId,
          enabled: tappable,
          onSelected: onSelected,
          dense: values.length > ListingOptionGrid.searchThreshold,
        );
      }
      return Wrap(
        spacing: AppSpacing.xs,
        runSpacing: AppSpacing.xs,
        children: [
          for (final option in options)
            _OptionChip(
              option: option,
              selected: option.id == selectedId,
              onSelected: tappable ? () => onSelected(option) : null,
            ),
        ],
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        Row(
          children: [
            Text(label, style: Theme.of(context).textTheme.labelLarge),
            if (loading) ...[
              const SizedBox(width: AppSpacing.xs),
              const SizedBox.square(
                dimension: 14,
                child: CircularProgressIndicator(strokeWidth: 2),
              ),
            ],
            if (onClose != null) ...[
              const Spacer(),
              InkWell(
                onTap: onClose,
                borderRadius: BorderRadius.circular(AppRadii.md),
                child: const Padding(
                  padding: EdgeInsets.all(2),
                  child: Icon(Icons.close, size: 18),
                ),
              ),
            ],
          ],
        ),
        const SizedBox(height: AppSpacing.xs),
        if (values.length > ListingOptionGrid.searchThreshold) ...[
          TextField(
            controller: searchController,
            enabled: tappable,
            decoration: InputDecoration(
              isDense: true,
              prefixIcon: const Icon(Icons.search, size: 18),
              hintText: context.l10n.listingOptionSearchHint,
            ),
            onChanged: onQueryChanged,
          ),
          const SizedBox(height: AppSpacing.xs),
        ],
        if (visible.isEmpty)
          Text(
            context.l10n.listingOptionSearchEmpty,
            style: Theme.of(context).textTheme.bodySmall,
          )
        else
          grid(visible),
        if (other != null && other.isNotEmpty) ...[
          const SizedBox(height: AppSpacing.sm),
          if (showOther) ...[
            Text(
              otherLabel ?? '',
              style: Theme.of(context).textTheme.labelSmall?.copyWith(
                color: AppColors.mutedInk,
                fontWeight: FontWeight.w600,
              ),
            ),
            const SizedBox(height: AppSpacing.xs),
            grid(other),
          ] else
            Align(
              alignment: Alignment.centerRight,
              child: TextButton(
                onPressed: onShowOther,
                style: TextButton.styleFrom(
                  padding: EdgeInsets.zero,
                  minimumSize: Size.zero,
                  tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                ),
                child: Text(otherLabel ?? ''),
              ),
            ),
        ],
      ],
    );
  }
}

/// Parses an API color like `#1A1A1A` or `1A1A1A` into a [Color]. Falls back
/// to a neutral gray for anything unparseable rather than crashing on
/// unexpected backend data.
Color parseSwatchHex(String hex) {
  final cleaned = hex.trim().replaceFirst('#', '');
  final normalized = cleaned.length == 6 ? 'FF$cleaned' : cleaned;
  final value = int.tryParse(normalized, radix: 16);
  return value == null ? const Color(0xFF9CA3AF) : Color(value);
}

/// Small icon + name cards — makes (logo) and body types (icon) both use
/// this, matching web's icon pickers. A fixed tile width (not "always
/// divide the full row into N columns") so a short field — say, one body
/// type — sizes to its own content and can share a row with whatever
/// sits next to it in the parent's Wrap, the same way the collapsed
/// summary pills do.
class _IconGrid extends StatelessWidget {
  const _IconGrid({
    required this.values,
    required this.selectedId,
    required this.enabled,
    required this.onSelected,
    required this.dense,
    this.fallbackIcon,
    this.query = '',
  });

  final List<ListingCatalogOption> values;
  final String? selectedId;
  final bool enabled;
  final ValueChanged<ListingCatalogOption> onSelected;
  final IconData? fallbackIcon;

  /// The active search — a group found through one of its models («C 300»
  /// → C-Class) names that model under its own name.
  final String query;

  bool get _anyMatchedMember =>
      values.any((value) => value.memberMatching(query) != null);

  /// A long list (makes) is a real 4-column grid that stretches edge to
  /// edge — no leftover gap on the right the way a fixed tile width
  /// leaves once it stops dividing evenly into the row. A short list
  /// still just wraps at its own content width.
  final bool dense;

  static const _tileWidth = 74.0;
  static const _crossAxisCount = 4;

  /// Every option here has real artwork of its own, or a fallback stands
  /// in for whichever ones don't (make, body type) — the card needs room
  /// for both the glyph and the name. A field with no artwork at all
  /// (model, year — `fallbackIcon: null`) never shows an icon in any
  /// cell, so its cards only ever hold one line of text and don't need
  /// that same height — the icon-sized cell otherwise left excess empty
  /// space under a single short line.
  bool get _hasAnyGlyph =>
      fallbackIcon != null ||
      values.any((value) => value.logoUrl != null || value.iconUrl != null);

  @override
  Widget build(BuildContext context) {
    if (!dense) {
      return Wrap(
        spacing: AppSpacing.xs,
        runSpacing: AppSpacing.xs,
        children: [
          for (final option in values)
            SizedBox(
              width: _tileWidth,
              child: _IconCard(
                option: option,
                selected: option.id == selectedId,
                onTap: enabled ? () => onSelected(option) : null,
                fallbackIcon: fallbackIcon,
                matchedMember: option.memberMatching(query),
              ),
            ),
        ],
      );
    }
    return GridView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      itemCount: values.length,
      gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: _crossAxisCount,
        crossAxisSpacing: AppSpacing.xs,
        mainAxisSpacing: AppSpacing.xs,
        // Taller than before — the name now wraps to 2 lines instead of
        // clipping to "Chev…"/"Land…" at 1, so each cell needs the room.
        // one more line under a group found through its model («C 300 …»)
        mainAxisExtent: (_hasAnyGlyph ? 94 : 50) + (_anyMatchedMember ? 26 : 0),
      ),
      itemBuilder: (context, index) {
        final option = values[index];
        return _IconCard(
          option: option,
          selected: option.id == selectedId,
          onTap: enabled ? () => onSelected(option) : null,
          fallbackIcon: fallbackIcon,
          matchedMember: option.memberMatching(query),
        );
      },
    );
  }
}

class _IconCard extends StatelessWidget {
  const _IconCard({
    required this.option,
    required this.selected,
    required this.onTap,
    this.fallbackIcon,
    this.matchedMember,
  });

  final ListingCatalogOption option;
  final bool selected;
  final VoidCallback? onTap;

  /// The group's own model the search matched — shown under the name.
  final String? matchedMember;

  /// Shown in place of a missing [ListingCatalogOption.logoUrl]/[iconUrl].
  /// `null` (the default) means: no icon slot at all for a field with no
  /// real per-option artwork of its own (model, year) — just the name,
  /// centered — rather than every cell repeating the same generic glyph,
  /// which read as noise, not information.
  final IconData? fallbackIcon;

  @override
  Widget build(BuildContext context) {
    final hasGlyph =
        option.logoUrl != null ||
        option.iconUrl != null ||
        fallbackIcon != null;
    return Material(
      color: selected ? AppColors.brandSoft : Colors.transparent,
      borderRadius: BorderRadius.circular(AppRadii.md),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadii.md),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(
            vertical: AppSpacing.xs,
            horizontal: AppSpacing.xxs,
          ),
          decoration: BoxDecoration(
            border: Border.all(
              color: selected ? AppColors.brand : AppColors.border,
              width: selected ? 1.5 : 1,
            ),
            borderRadius: BorderRadius.circular(AppRadii.md),
          ),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            mainAxisSize: MainAxisSize.min,
            children: [
              if (hasGlyph) ...[
                _NetworkGlyph(
                  url: option.logoUrl ?? option.iconUrl,
                  size: 34,
                  fallbackIcon: fallbackIcon,
                ),
                const SizedBox(height: AppSpacing.xxs),
              ],
              Text(
                option.name,
                // Smaller + tighter line height than the theme default, and
                // two lines instead of one — a name like "Chevrolet" or
                // "Land Rover" was clipping to "Chev…"/"Land…" at the old
                // single-line size, which read as broken, not just tight.
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                textAlign: TextAlign.center,
                style: Theme.of(
                  context,
                ).textTheme.labelSmall?.copyWith(fontSize: 10, height: 1.15),
              ),
              if (matchedMember != null)
                Text(
                  context.l10n.listingModelMatched(matchedMember!),
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  textAlign: TextAlign.center,
                  style: Theme.of(context).textTheme.labelSmall?.copyWith(
                    fontSize: 9,
                    height: 1.15,
                    color: AppColors.mutedInk,
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Photo tiles — generations — matching web's 16:10 generation-photo
/// grid, sized to a fixed compact width so a short field (often just one
/// or two generations) doesn't force itself onto its own full row.
class _PhotoGrid extends StatelessWidget {
  const _PhotoGrid({
    required this.values,
    required this.selectedId,
    required this.enabled,
    required this.onSelected,
  });

  final List<ListingCatalogOption> values;
  final String? selectedId;
  final bool enabled;
  final ValueChanged<ListingCatalogOption> onSelected;

  static const _tileWidth = 108.0;

  @override
  Widget build(BuildContext context) {
    return Wrap(
      spacing: AppSpacing.xs,
      runSpacing: AppSpacing.xs,
      children: [
        for (final option in values)
          SizedBox(
            width: _tileWidth,
            child: _PhotoCard(
              option: option,
              selected: option.id == selectedId,
              onTap: enabled ? () => onSelected(option) : null,
            ),
          ),
      ],
    );
  }
}

class _PhotoCard extends StatelessWidget {
  const _PhotoCard({
    required this.option,
    required this.selected,
    required this.onTap,
  });

  final ListingCatalogOption option;
  final bool selected;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    // The border lives on the outer, unclipped Container; only the photo
    // itself is clipped, with a slightly smaller radius so it nests just
    // inside the border stroke instead of both fighting over the exact
    // same corner path (which cut the border off at the corners).
    final innerRadius = BorderRadius.circular(AppRadii.md - 1);
    return Material(
      color: Colors.transparent,
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadii.md),
        onTap: onTap,
        child: Container(
          decoration: BoxDecoration(
            border: Border.all(
              color: selected ? AppColors.brand : AppColors.border,
              width: selected ? 1.5 : 1,
            ),
            borderRadius: BorderRadius.circular(AppRadii.md),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            mainAxisSize: MainAxisSize.min,
            children: [
              ClipRRect(
                borderRadius: BorderRadius.only(
                  topLeft: innerRadius.topLeft,
                  topRight: innerRadius.topRight,
                ),
                child: AspectRatio(
                  aspectRatio: 16 / 10,
                  child: option.photoUrl == null
                      ? const ColoredBox(
                          color: AppColors.canvas,
                          child: Icon(Icons.directions_car_outlined),
                        )
                      : Image.network(
                          option.photoUrl!,
                          fit: BoxFit.cover,
                          errorBuilder: (context, error, stackTrace) =>
                              const ColoredBox(
                                color: AppColors.canvas,
                                child: Icon(Icons.directions_car_outlined),
                              ),
                        ),
                ),
              ),
              Padding(
                padding: const EdgeInsets.symmetric(
                  horizontal: AppSpacing.xs,
                  vertical: AppSpacing.xxs,
                ),
                child: Text(
                  option.name,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  textAlign: TextAlign.center,
                  style: Theme.of(context).textTheme.bodySmall,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Swatch-above-name cards for colors, 4 to a row — matching web's color
/// grid (a visible swatch plus its name, not a chip with the name inline).
class _ColorGrid extends StatelessWidget {
  const _ColorGrid({
    required this.values,
    required this.selectedId,
    required this.enabled,
    required this.onSelected,
    required this.dense,
  });

  final List<ListingCatalogOption> values;
  final String? selectedId;
  final bool enabled;
  final ValueChanged<ListingCatalogOption> onSelected;

  /// A long color catalog stretches into a 4-column grid edge to edge,
  /// same as [_IconGrid]'s make grid — a fixed tile width otherwise
  /// leaves a gap on the right once the row stops dividing evenly.
  final bool dense;

  static const _tileWidth = 72.0;
  static const _crossAxisCount = 4;

  @override
  Widget build(BuildContext context) {
    if (dense) {
      return GridView.builder(
        shrinkWrap: true,
        physics: const NeverScrollableScrollPhysics(),
        itemCount: values.length,
        gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
          crossAxisCount: _crossAxisCount,
          crossAxisSpacing: AppSpacing.xs,
          mainAxisSpacing: AppSpacing.xs,
          mainAxisExtent: 96,
        ),
        itemBuilder: (context, index) {
          final option = values[index];
          return _ColorCard(
            option: option,
            selected: option.id == selectedId,
            onTap: enabled ? () => onSelected(option) : null,
          );
        },
      );
    }
    return Wrap(
      spacing: AppSpacing.xs,
      runSpacing: AppSpacing.xs,
      children: [
        for (final option in values)
          SizedBox(
            width: _tileWidth,
            child: _ColorCard(
              option: option,
              selected: option.id == selectedId,
              onTap: enabled ? () => onSelected(option) : null,
            ),
          ),
      ],
    );
  }
}

/// Matches web's `ColorMenu` exactly: no outer card/chip border — the round
/// swatch itself is already the recognizable shape, and a rectangular
/// border around it just adds visual noise (web's own comment on this).
/// Selection shows as a ring around the swatch (with a visible gap, same
/// as web's `ring-offset-2`) plus a checkmark, not a bordered box.
class _ColorCard extends StatelessWidget {
  const _ColorCard({
    required this.option,
    required this.selected,
    required this.onTap,
  });

  final ListingCatalogOption option;
  final bool selected;
  final VoidCallback? onTap;

  static const _diameter = 40.0;
  static const _ringWidth = 2.0;
  static const _ringGap = 2.0;

  @override
  Widget build(BuildContext context) {
    final color = option.hex != null
        ? parseSwatchHex(option.hex!)
        : AppColors.border;
    // Perceived brightness (YIQ), same threshold web's isLightColor uses —
    // decides checkmark contrast on light swatches (e.g. white, yellow).
    final isLight =
        (color.r * 255 * 299 + color.g * 255 * 587 + color.b * 255 * 114) /
            1000 >
        168;
    return Material(
      color: selected ? AppColors.brandSoft : Colors.transparent,
      borderRadius: BorderRadius.circular(AppRadii.md),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadii.md),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(
            vertical: 10,
            horizontal: AppSpacing.xxs,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: _diameter,
                height: _diameter,
                decoration: selected
                    ? BoxDecoration(
                        shape: BoxShape.circle,
                        boxShadow: [
                          BoxShadow(
                            color: AppColors.brand,
                            spreadRadius: _ringWidth + _ringGap,
                          ),
                          BoxShadow(
                            color: Colors.white,
                            spreadRadius: _ringGap,
                          ),
                        ],
                      )
                    : null,
                child: Container(
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: color,
                    border: Border.all(
                      color: isLight
                          ? AppColors.border
                          : Colors.black.withValues(alpha: 0.1),
                    ),
                    boxShadow: AppShadows.card,
                  ),
                  child: selected
                      ? Icon(
                          Icons.check,
                          size: 16,
                          color: isLight ? AppColors.ink : Colors.white,
                        )
                      : null,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                option.name,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                textAlign: TextAlign.center,
                style: Theme.of(context).textTheme.labelSmall?.copyWith(
                  fontSize: 11,
                  height: 1.25,
                  color: selected ? AppColors.brand : AppColors.mutedInk,
                  fontWeight: selected ? FontWeight.w600 : FontWeight.normal,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// A chip styled like web's — a branded border and tint when selected,
/// rather than Material's default checkmark-and-blue-tint chip.
class _OptionChip extends StatelessWidget {
  const _OptionChip({
    required this.option,
    required this.selected,
    required this.onSelected,
  });

  final ListingCatalogOption option;
  final bool selected;
  final VoidCallback? onSelected;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: selected ? AppColors.brandSoft : Colors.transparent,
      borderRadius: BorderRadius.circular(AppRadii.pill),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadii.pill),
        onTap: onSelected,
        child: Container(
          padding: const EdgeInsets.symmetric(
            horizontal: AppSpacing.sm,
            vertical: AppSpacing.xs,
          ),
          decoration: BoxDecoration(
            border: Border.all(
              color: selected ? AppColors.brand : AppColors.border,
              width: selected ? 1.5 : 1,
            ),
            borderRadius: BorderRadius.circular(AppRadii.pill),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (option.hex != null) ...[
                CircleAvatar(
                  radius: 7,
                  backgroundColor: parseSwatchHex(option.hex!),
                ),
                const SizedBox(width: AppSpacing.xs),
              ],
              // Flexible, not a bare Text: a long label (e.g. a condition
              // like "Sertifikatlı işlənmiş") wraps to a second line
              // instead of overflowing the chip past the available width.
              Flexible(
                child: Text(
                  option.name,
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    color: selected ? AppColors.brand : AppColors.ink,
                    fontWeight: selected ? FontWeight.w600 : FontWeight.normal,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _NetworkGlyph extends StatelessWidget {
  const _NetworkGlyph({
    required this.url,
    required this.size,
    this.fallbackIcon,
  });

  final String? url;
  final double size;

  /// Shown when there's no [url] at all, or the network/asset load fails.
  /// Makes/body types fall back to a generic car glyph (see [_IconCard]'s
  /// default); `null` renders nothing rather than a placeholder icon —
  /// only reached here if [url] itself was non-null but failed to load.
  final IconData? fallbackIcon;

  @override
  Widget build(BuildContext context) {
    final value = url;
    if (value == null) {
      return Icon(fallbackIcon, size: size);
    }
    // A bundled fallback icon (see body_category_icons.dart) is a local
    // asset path, not a network URL — anything else is fetched as usual.
    if (value.startsWith('assets/')) {
      return Image.asset(
        value,
        height: size,
        width: size,
        // Body-category icons are wide (~2:1) car silhouettes; without
        // an explicit fit, constraining both dimensions stretches them
        // out of shape instead of scaling proportionally.
        fit: BoxFit.contain,
        errorBuilder: (context, error, stackTrace) =>
            Icon(fallbackIcon, size: size),
      );
    }
    return Image.network(
      value,
      height: size,
      width: size,
      fit: BoxFit.contain,
      errorBuilder: (context, error, stackTrace) =>
          Icon(fallbackIcon, size: size),
    );
  }
}

/// Closed, tappable field shown for an unanswered [ListingOptionGrid] in
/// [ListingOptionGrid.startCollapsed] mode — a neutral pill (not the
/// brand-tinted [_CollapsedSummary], which implies "already chosen") with a
/// chevron signaling there's a panel behind it, matching web's
/// closed-until-clicked `FilterSuggestInput`.
class _CollapsedPlaceholder extends StatelessWidget {
  const _CollapsedPlaceholder({
    required this.text,
    required this.onTap,
    this.fullWidth = false,
    super.key,
  });

  final String text;
  final VoidCallback? onTap;
  final bool fullWidth;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Material(
      color: Colors.transparent,
      borderRadius: BorderRadius.circular(AppRadii.md),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadii.md),
        onTap: onTap,
        child: Container(
          width: fullWidth ? double.infinity : null,
          constraints: fullWidth
              ? null
              : const BoxConstraints(minWidth: 96, maxWidth: 180),
          padding: const EdgeInsets.symmetric(
            horizontal: AppSpacing.sm,
            vertical: AppSpacing.xs,
          ),
          decoration: BoxDecoration(
            border: Border.all(color: AppColors.border),
            borderRadius: BorderRadius.circular(AppRadii.md),
          ),
          child: Row(
            mainAxisSize: fullWidth ? MainAxisSize.max : MainAxisSize.min,
            children: [
              // Expanded pins the chevron to the field's far right edge —
              // Flexible alone would leave it floating right after the
              // text once the container is stretched to fill a row.
              fullWidth
                  ? Expanded(
                      child: Text(
                        text,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: theme.textTheme.bodyMedium,
                      ),
                    )
                  : Flexible(
                      child: Text(
                        text,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: theme.textTheme.bodyMedium,
                      ),
                    ),
              const SizedBox(width: AppSpacing.xxs),
              Icon(
                Icons.keyboard_arrow_down,
                size: 18,
                color: AppColors.mutedInk,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _CollapsedSummary extends StatelessWidget {
  const _CollapsedSummary({
    required this.label,
    required this.option,
    required this.onClear,
    this.fullWidth = false,
    super.key,
  });

  final String label;
  final ListingCatalogOption option;
  final VoidCallback? onClear;
  final bool fullWidth;

  /// A generation's photo is noticeably wider than an icon/logo (matches
  /// web's own `h-16 w-[6.5rem]` generation thumbnail vs `h-7 w-7` make
  /// logo) — so a pill carrying one gets more room to work with instead
  /// of being squeezed to the same cap as every other field.
  bool get _hasPhoto => option.photoUrl != null;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Material(
      color: AppColors.brandSoft,
      borderRadius: BorderRadius.circular(AppRadii.md),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadii.md),
        onTap: onClear,
        child: Container(
          width: fullWidth ? double.infinity : null,
          constraints: fullWidth
              ? null
              : BoxConstraints(maxWidth: _hasPhoto ? 220 : 180),
          padding: const EdgeInsets.symmetric(
            horizontal: AppSpacing.xs,
            vertical: AppSpacing.xxs,
          ),
          decoration: BoxDecoration(
            border: Border.all(color: AppColors.brand.withValues(alpha: 0.3)),
            borderRadius: BorderRadius.circular(AppRadii.md),
          ),
          child: Row(
            mainAxisSize: fullWidth ? MainAxisSize.max : MainAxisSize.min,
            children: [
              if (_hasPhoto) ...[
                ClipRRect(
                  borderRadius: BorderRadius.circular(AppRadii.sm),
                  child: Image.network(
                    option.photoUrl!,
                    width: 56,
                    height: 40,
                    fit: BoxFit.cover,
                    errorBuilder: (context, error, stackTrace) =>
                        const SizedBox(width: 56, height: 40),
                  ),
                ),
                const SizedBox(width: AppSpacing.xs),
              ] else if (option.logoUrl != null || option.iconUrl != null) ...[
                SizedBox.square(
                  dimension: 28,
                  child: _NetworkGlyph(
                    url: option.logoUrl ?? option.iconUrl,
                    size: 28,
                  ),
                ),
                const SizedBox(width: AppSpacing.xs),
              ] else if (option.hex != null) ...[
                CircleAvatar(
                  radius: 8,
                  backgroundColor: parseSwatchHex(option.hex!),
                ),
                const SizedBox(width: AppSpacing.xxs),
              ],
              (fullWidth ? Expanded.new : Flexible.new)(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      label,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: theme.textTheme.labelSmall?.copyWith(
                        color: AppColors.brand,
                        fontSize: 12,
                      ),
                    ),
                    Text(
                      option.name,
                      maxLines: _hasPhoto ? 2 : 1,
                      overflow: TextOverflow.ellipsis,
                      style: theme.textTheme.bodySmall?.copyWith(
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
              ),
              if (onClear != null) ...[
                const SizedBox(width: AppSpacing.xxs),
                Tooltip(
                  message: context.l10n.listingOptionClearTooltip,
                  child: const CircleAvatar(
                    radius: 8,
                    backgroundColor: AppColors.brand,
                    child: Icon(Icons.close, size: 11, color: Colors.white),
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
