import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/app/theme/design_tokens.dart';
import 'package:avtoline_mobile/src/core/media/app_network_image.dart';

/// A stable soft (background, foreground) tone pair derived from the name —
/// mirrors web's `DealerLogo.tsx` `initialTone()` so the same salon reads
/// with the same accent color on web and mobile.
({Color background, Color foreground}) dealerTone(String name) {
  const tones = [
    (background: Color(0xFFFFE4E6), foreground: Color(0xFFBE123C)), // rose
    (background: Color(0xFFFEF3C7), foreground: Color(0xFFB45309)), // amber
    (background: Color(0xFFD1FAE5), foreground: Color(0xFF047857)), // emerald
    (background: Color(0xFFE0F2FE), foreground: Color(0xFF0369A1)), // sky
    (background: Color(0xFFEDE9FE), foreground: Color(0xFF6D28D9)), // violet
    (background: Color(0xFFE2E8F0), foreground: Color(0xFF334155)), // slate
  ];
  var hash = 0;
  for (final unit in name.runes) {
    hash = (hash * 31 + unit) & 0x7fffffff;
  }
  return tones[hash % tones.length];
}

/// Salon/dealer logo with a default car-glyph fallback (§6.3) — a real logo
/// is optional on the single-step application, so every list/grid surface
/// needs a graceful empty state instead of a blank box. Mirrors web's
/// `DealerLogo.tsx` (image, or a name-tinted tone with a car icon).
class DealerLogo extends StatelessWidget {
  const DealerLogo({
    required this.name,
    this.url,
    this.size = 52,
    this.borderRadius = AppRadii.md,
    this.badge = false,
    super.key,
  });

  final String? url;
  final String name;
  final double size;
  final double borderRadius;

  /// Wraps the logo in a solid white ring + soft shadow — for the one place
  /// it overlaps a photo (the directory grid card's header): without a
  /// defined edge of its own, a dark/near-black logo image read as a bare
  /// white smudge sitting on the cover photo (2026-09-05, istifadəçi:
  /// "qara logolarda kənar ağ görünür"). Mirrors web's own
  /// `border-2 border-white shadow-md` on that exact usage. [DealerInfoCard]'s
  /// plain inline row doesn't need this — logo isn't overlapping anything
  /// there, so it stays plain.
  final bool badge;

  @override
  Widget build(BuildContext context) {
    final ringWidth = badge ? 2.0 : 0.0;
    final innerSize = size - ringWidth * 2;
    final innerRadius = BorderRadius.circular(borderRadius);

    final Widget content;
    if (url case final url? when url.trim().isNotEmpty) {
      content = Container(
        width: innerSize,
        height: innerSize,
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: innerRadius,
          border: badge
              ? null
              : Border.all(
                  color: Theme.of(
                    context,
                  ).colorScheme.outlineVariant.withValues(alpha: 0.5),
                ),
        ),
        // Barely any inset — most uploaded logos are already a tightly
        // cropped square (often solid-colored, not a transparent PNG that
        // needs breathing room), so 8% padding just read as an unwanted
        // white gap around dark logos (2026-09-05, istifadəçi: "logonun
        // kənarında ağ boşluq olmasın").
        padding: EdgeInsets.all(innerSize * 0.02),
        child: ClipRRect(
          borderRadius: innerRadius,
          // contain, not cover — a rectangular logo/wordmark shouldn't get
          // cropped to fit the square frame the way a cover photo should.
          child: AppNetworkImage(
            url: url,
            fit: BoxFit.contain,
            memoryWidth: (innerSize * 2).round(),
          ),
        ),
      );
    } else {
      final tone = dealerTone(name);
      content = Container(
        width: innerSize,
        height: innerSize,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: tone.background,
          borderRadius: innerRadius,
        ),
        child: Icon(
          Icons.directions_car_rounded,
          size: innerSize * 0.55,
          color: tone.foreground,
        ),
      );
    }

    if (!badge) return content;
    return Container(
      width: size,
      height: size,
      padding: EdgeInsets.all(ringWidth),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(borderRadius + ringWidth),
        boxShadow: AppShadows.card,
      ),
      child: content,
    );
  }
}
