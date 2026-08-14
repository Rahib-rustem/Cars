/// Body-type (category) ids that ship a bundled fallback icon —
/// mirrors web's local `/body-categories/{id}.png` set
/// (`apps/public/public/body-categories/`), copied into
/// `assets/body_categories/`.
const _bundledBodyCategoryIds = {
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '8',
  '11',
  '14',
  '21',
  '28',
  '61',
  '62',
  '63',
  '64',
  '65',
  '66',
  '67',
  '68',
  '69',
  '70',
  '71',
  '72',
  '73',
  '74',
  '75',
};

/// The backend's per-category `iconUrl` is only populated for some
/// makes/models (the cascade/generation path); the legacy/live path
/// leaves it null. Same as web (`bodyCategoryIconUrl` in
/// `bodyCategoryIcons.ts`): prefer the API-provided icon, and only fall
/// back to the bundled local asset when the backend has nothing —
/// instead of a category simply rendering with no icon at all.
String? resolveBodyCategoryIcon(String categoryId, String? apiIconUrl) {
  final trimmed = apiIconUrl?.trim();
  if (trimmed != null && trimmed.isNotEmpty) return trimmed;
  if (!_bundledBodyCategoryIds.contains(categoryId)) return null;
  return 'assets/body_categories/$categoryId.png';
}
