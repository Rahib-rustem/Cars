import 'package:avtoline_mobile/src/app/theme/app_theme.dart';
import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('light and dark themes share accessible component dimensions', () {
    final light = AppTheme.light();
    final dark = AppTheme.dark();

    expect(light.brightness, Brightness.light);
    expect(dark.brightness, Brightness.dark);
    expect(light.useMaterial3, isTrue);
    expect(dark.useMaterial3, isTrue);
    expect(
      light.filledButtonTheme.style?.minimumSize?.resolve({})?.height,
      AppSizes.minimumTouchTarget,
    );
    expect(AppSizes.minimumTouchTarget, greaterThanOrEqualTo(48));
  });
}
