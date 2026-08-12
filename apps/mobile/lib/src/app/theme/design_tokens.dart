import 'package:flutter/material.dart';

abstract final class AppColors {
  static const brand = Color(0xFF0B57D0);
  static const brandDark = Color(0xFFAEC6FF);
  static const success = Color(0xFF137333);
  static const warning = Color(0xFFF9AB00);
  static const danger = Color(0xFFB3261E);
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
