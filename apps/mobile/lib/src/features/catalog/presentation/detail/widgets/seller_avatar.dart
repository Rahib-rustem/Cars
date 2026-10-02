import 'package:flutter/material.dart';

/// First-letter initial avatar — mirrors web's SellerAvatar.tsx exactly (same
/// gray-900 circle, same font-weight) since private sellers have no profile
/// photo field today.
class SellerAvatar extends StatelessWidget {
  const SellerAvatar({required this.name, this.size = 36, super.key});

  final String name;
  final double size;

  @override
  Widget build(BuildContext context) {
    final trimmed = name.trim();
    final initial = trimmed.isEmpty ? '?' : trimmed[0].toUpperCase();
    return CircleAvatar(
      radius: size / 2,
      backgroundColor: const Color(0xFF1F2937),
      child: Text(
        initial,
        style: TextStyle(
          color: Colors.white,
          fontWeight: FontWeight.bold,
          fontSize: size * 0.42,
        ),
      ),
    );
  }
}
