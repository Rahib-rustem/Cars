import 'package:url_launcher/url_launcher.dart';

abstract interface class LegalDocumentOpener {
  Future<bool> open(Uri uri);
}

final class ExternalLegalDocumentOpener implements LegalDocumentOpener {
  const ExternalLegalDocumentOpener();

  @override
  Future<bool> open(Uri uri) =>
      launchUrl(uri, mode: LaunchMode.externalApplication);
}
