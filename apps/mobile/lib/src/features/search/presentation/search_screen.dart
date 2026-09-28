import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/app/localization/localization.dart';
import 'package:avtoline_mobile/src/app/router/app_router.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/features/search/domain/search_match.dart';
import 'package:avtoline_mobile/src/features/search/presentation/search_controller.dart'
    as search;
import 'package:avtoline_mobile/src/features/search/presentation/search_providers.dart';
import 'package:avtoline_mobile/src/features/search/presentation/widgets/typewriter_text.dart';

/// Typo-tolerant make/model search — mirrors the web app's SearchView.tsx
/// (same backend: MobileSearchController → SearchService → Postgres
/// pg_trgm, no external AI call). The animated placeholder is pure UI
/// (TypewriterText cycling through real example queries) so a first-time
/// visitor sees how to search without reading instructions.
class SearchScreen extends ConsumerStatefulWidget {
  const SearchScreen({super.key});

  @override
  ConsumerState<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends ConsumerState<SearchScreen> {
  late final search.SearchController _controller;
  final _textController = TextEditingController();
  final _focusNode = FocusNode();

  @override
  void initState() {
    super.initState();
    _controller = search.SearchController(ref.read(searchRepositoryProvider))
      ..addListener(_refresh);
    WidgetsBinding.instance.addPostFrameCallback(
      (_) => _focusNode.requestFocus(),
    );
  }

  @override
  void dispose() {
    _controller
      ..removeListener(_refresh)
      ..dispose();
    _textController.dispose();
    _focusNode.dispose();
    super.dispose();
  }

  void _refresh() {
    if (mounted) setState(() {});
  }

  void _clear() {
    _textController.clear();
    _controller.clear();
    _focusNode.requestFocus();
    setState(() {});
  }

  void _openMatch(SearchMatch match) {
    CatalogRoute(make: match.make, model: match.model).push<void>(context);
  }

  @override
  Widget build(BuildContext context) {
    final examples = [
      context.l10n.searchExample1,
      context.l10n.searchExample2,
      context.l10n.searchExample3,
      context.l10n.searchExample4,
    ];
    final showHint = _textController.text.isEmpty;
    final hintColor = Theme.of(context).hintColor;

    return Scaffold(
      appBar: AppBar(title: Text(context.l10n.searchTitle)),
      // bottom: false — see home_screen.dart's build() for why: AppShell's
      // bar owns the bottom safe area now, not each tab-root screen.
      body: SafeArea(
        bottom: false,
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(
              maxWidth: AppSizes.contentMaxWidth,
            ),
            child: Padding(
              padding: const EdgeInsets.all(AppSpacing.md),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Stack(
                    alignment: Alignment.centerLeft,
                    children: [
                      TextField(
                        controller: _textController,
                        focusNode: _focusNode,
                        onChanged: (value) {
                          _controller.setQuery(value);
                          setState(() {});
                        },
                        decoration: InputDecoration(
                          prefixIcon: const Icon(Icons.search),
                          suffixIcon: _textController.text.isNotEmpty
                              ? IconButton(
                                  icon: const Icon(Icons.close),
                                  tooltip: context.l10n.searchClear,
                                  onPressed: _clear,
                                )
                              : null,
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(AppRadii.lg),
                          ),
                        ),
                      ),
                      if (showHint)
                        IgnorePointer(
                          child: Padding(
                            padding: const EdgeInsets.only(left: 48),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Text(
                                  '${context.l10n.searchPlaceholderPrefix} ',
                                  style: TextStyle(color: hintColor),
                                ),
                                Flexible(
                                  child: TypewriterText(
                                    examples: examples,
                                    style: TextStyle(color: hintColor),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                    ],
                  ),
                  const SizedBox(height: AppSpacing.md),
                  if (_controller.loading)
                    Padding(
                      padding: const EdgeInsets.symmetric(
                        vertical: AppSpacing.md,
                      ),
                      child: Text(
                        context.l10n.searchLoading,
                        style: TextStyle(color: hintColor),
                      ),
                    )
                  else if (_controller.searched && _controller.results.isEmpty)
                    Padding(
                      padding: const EdgeInsets.symmetric(
                        vertical: AppSpacing.xl,
                      ),
                      child: Center(
                        child: Text(
                          context.l10n.searchEmpty,
                          style: Theme.of(context).textTheme.bodyLarge,
                        ),
                      ),
                    )
                  else if (_controller.results.isNotEmpty)
                    Expanded(
                      child: ListView.separated(
                        itemCount: _controller.results.length,
                        separatorBuilder: (context, index) =>
                            const Divider(height: 1),
                        itemBuilder: (context, index) {
                          final match = _controller.results[index];
                          return ListTile(
                            leading: const Icon(
                              Icons.search,
                              color: AppColors.mutedInk,
                            ),
                            title: Text(match.label),
                            trailing: Text(
                              context.l10n.searchResultCount(match.count),
                              style: Theme.of(context).textTheme.bodySmall,
                            ),
                            onTap: () => _openMatch(match),
                          );
                        },
                      ),
                    ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
