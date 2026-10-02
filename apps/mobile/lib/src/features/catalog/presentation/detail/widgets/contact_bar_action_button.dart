import 'package:flutter/material.dart';

/// Circular icon action button with its label below (outside the circle) for
/// the listing detail's fixed contact bar (Zəng et / Mesaj) — istifadəçi:
/// "dairəvi olsa daha yaxşı görünər". The label always sits on the bar's own
/// background in one neutral dark color, not inside the button's own fill —
/// pairing a light label with a solid-color circle was what made an earlier
/// version hard to read (istifadəçi: "button fon rəngi və color rəngi
/// uyğunlaşmır və oxunaqsız alınır"). Both buttons are solid circles now,
/// distinguished by [color] alone (istifadəçi sent a reference: Zəng et
/// narıncı, Mesaj göy). The whole column (circle + label) is one tap target —
/// the label sits outside the circle visually, but a tap on it still works.
class ContactBarActionButton extends StatelessWidget {
  const ContactBarActionButton({
    required this.icon,
    required this.label,
    required this.onPressed,
    this.color,
    this.loading = false,
    super.key,
  });

  final IconData icon;
  final String label;
  final VoidCallback? onPressed;
  final Color? color;
  final bool loading;

  static const double _diameter = 48;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final background = color ?? colors.primary;
    return Opacity(
      opacity: onPressed == null ? 0.6 : 1,
      child: Material(
        type: MaterialType.transparency,
        child: InkWell(
          onTap: onPressed,
          borderRadius: BorderRadius.circular(12),
          child: Padding(
            // Horizontal-only — matching web's bar height exactly means not
            // adding vertical padding the web version doesn't have either
            // (istifadəçi: "mobil appda fixed panel daha çox hündərdü").
            padding: const EdgeInsets.symmetric(horizontal: 4),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: _diameter,
                  height: _diameter,
                  decoration: BoxDecoration(
                    color: background,
                    shape: BoxShape.circle,
                  ),
                  child: Center(
                    child: loading
                        ? const SizedBox.square(
                            dimension: 18,
                            child: CircularProgressIndicator(
                              strokeWidth: 2,
                              color: Colors.white,
                            ),
                          )
                        : Icon(icon, size: 22, color: Colors.white),
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  label,
                  style: Theme.of(context).textTheme.labelSmall?.copyWith(
                    color: colors.onSurface,
                    fontWeight: FontWeight.w600,
                    // height: 1 (tight line box, no extra leading) — matches
                    // web's leading-none exactly. Material 3's labelSmall
                    // otherwise carries its own generous line-height, which
                    // was the real remaining source of extra bar height
                    // (istifadəçi: "fixed panel hündürlük daha çoxdur").
                    height: 1,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
