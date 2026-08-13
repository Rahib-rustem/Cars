import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:avtoline_mobile/src/core/config/environment_provider.dart';
import 'package:avtoline_mobile/src/features/legal/application/legal_document_opener.dart';
import 'package:avtoline_mobile/src/features/legal/domain/legal_document.dart';

final legalDocumentLinksProvider = Provider<LegalDocumentLinks>(
  (ref) => LegalDocumentLinks(ref.watch(appEnvironmentProvider).publicSiteUri),
);

final legalDocumentOpenerProvider = Provider<LegalDocumentOpener>(
  (ref) => const ExternalLegalDocumentOpener(),
);
