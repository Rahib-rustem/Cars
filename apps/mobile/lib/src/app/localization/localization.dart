import 'package:flutter/widgets.dart';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';

extension LocalizationBuildContext on BuildContext {
  AppLocalizations get l10n => AppLocalizations.of(this);
}
