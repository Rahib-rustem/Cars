import 'package:avtoline_mobile/src/features/catalog/domain/catalog_detail.dart';

final class CatalogListingLink {
  const CatalogListingLink(this.publicSiteUri);

  final Uri publicSiteUri;

  Uri forDetail(CatalogDetail detail) {
    final slug = _canonicalSlug(detail);
    return publicSiteUri.replace(path: '/elanlar/$slug', query: null);
  }

  int? listingIdFrom(Uri uri) {
    if (uri.host != publicSiteUri.host || uri.pathSegments.length != 2) {
      return null;
    }
    if (uri.pathSegments.first != 'elanlar') return null;
    return int.tryParse(uri.pathSegments.last.split('-').first);
  }

  String _canonicalSlug(CatalogDetail detail) {
    final raw = detail.slug?.trim();
    if (raw != null && raw.isNotEmpty) {
      if (raw.startsWith('${detail.id}-')) return raw;
      final legacyId = RegExp(r'-(\d+)$').firstMatch(raw)?.group(1);
      if (legacyId == '${detail.id}') {
        return '${detail.id}-${raw.substring(0, raw.length - legacyId!.length - 1)}';
      }
    }
    final suffix = [detail.make, detail.model, detail.year]
        .where((value) => value != null && value.toString().trim().isNotEmpty)
        .join(' ')
        .toLowerCase()
        .replaceAll(RegExp(r'[^a-z0-9əğıöşüç]+'), '-')
        .replaceAll(RegExp(r'^-+|-+$'), '');
    return suffix.isEmpty ? '${detail.id}' : '${detail.id}-$suffix';
  }
}
