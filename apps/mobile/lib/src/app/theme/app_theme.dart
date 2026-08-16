import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';

abstract final class AppTheme {
  static ThemeData light() => _theme(Brightness.light, AppColors.brand);

  static ThemeData dark() => _theme(Brightness.dark, AppColors.brandDark);

  static ThemeData _theme(Brightness brightness, Color seedColor) {
    final isLight = brightness == Brightness.light;
    final colors =
        ColorScheme.fromSeed(
          seedColor: seedColor,
          brightness: brightness,
        ).copyWith(
          primary: seedColor,
          surface: isLight ? Colors.white : null,
          surfaceContainer: isLight ? Colors.white : null,
          surfaceContainerLow: isLight ? AppColors.canvas : null,
          surfaceContainerLowest: isLight ? Colors.white : null,
          surfaceContainerHigh: isLight ? const Color(0xFFF3F4F6) : null,
          surfaceContainerHighest: isLight ? const Color(0xFFE5E7EB) : null,
          outline: isLight ? const Color(0xFFD1D5DB) : null,
          outlineVariant: isLight ? AppColors.border : null,
        );
    return ThemeData(
      brightness: brightness,
      colorScheme: colors,
      useMaterial3: true,
      visualDensity: VisualDensity.standard,
      scaffoldBackgroundColor: isLight ? AppColors.canvas : colors.surface,
      appBarTheme: AppBarTheme(
        centerTitle: false,
        elevation: 0,
        backgroundColor: isLight ? Colors.white : colors.surface,
        foregroundColor: colors.onSurface,
      ),
      cardTheme: CardThemeData(
        elevation: 1,
        color: colors.surface,
        shadowColor: Colors.black.withValues(alpha: 0.12),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppRadii.lg),
          side: BorderSide(color: colors.outlineVariant),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          minimumSize: const Size(0, AppSizes.minimumTouchTarget),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(AppRadii.md),
          ),
          textStyle: const TextStyle(fontWeight: FontWeight.w600),
        ),
      ),
      // Matches filledButtonTheme's size/shape so a Clear+Search button pair
      // (OutlinedButton next to FilledButton) reads as one consistent pair
      // instead of two different heights/corner radii.
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          minimumSize: const Size(0, AppSizes.minimumTouchTarget),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(AppRadii.md),
          ),
          side: BorderSide(color: colors.outlineVariant),
          textStyle: const TextStyle(fontWeight: FontWeight.w600),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: colors.surface,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppRadii.md),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppRadii.md),
          borderSide: BorderSide(color: colors.outlineVariant),
        ),
      ),
    );
  }
}
