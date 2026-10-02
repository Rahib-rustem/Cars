import 'package:flutter/material.dart';

abstract final class AppColors {
  static const brand = Color(0xFFEA580C);
  static const brandDark = Color(0xFFFB923C);
  static const brandSoft = Color(0xFFFFF7ED);
  static const success = Color(0xFF16A34A);
  static const warning = Color(0xFFD97706);
  static const danger = Color(0xFFDC2626);
  static const info = Color(0xFF2563EB);
  static const accent = Color(0xFF7C3AED);
  // Tailwind gray-600 — matches web's Mesaj button exactly (istifadəçi, after many
  // hue attempts: solid, same weight as Zəng et's fill, clearly gray not black).
  static const neutral = Color(0xFF4B5563);
  static const canvas = Color(0xFFF9FAFB);
  static const ink = Color(0xFF111827);
  static const mutedInk = Color(0xFF6B7280);
  static const border = Color(0xFFE5E7EB);
}

abstract final class AppSpacing {
  static const xxs = 4.0;
  static const xs = 8.0;
  static const sm = 12.0;
  static const md = 16.0;
  static const lg = 24.0;
  static const xl = 32.0;
  static const xxl = 48.0;
}

abstract final class AppRadii {
  static const sm = 8.0;
  static const md = 12.0;
  static const lg = 16.0;
  static const pill = 999.0;
}

abstract final class AppSizes {
  static const minimumTouchTarget = 48.0;
  static const contentMaxWidth = 720.0;
}

abstract final class AppShadows {
  static const card = <BoxShadow>[
    BoxShadow(color: Color(0x14000000), blurRadius: 3, offset: Offset(0, 1)),
    BoxShadow(color: Color(0x0D000000), blurRadius: 2, offset: Offset(0, 1)),
  ];
}
