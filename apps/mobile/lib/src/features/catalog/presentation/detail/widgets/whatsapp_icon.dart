import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';

/// The real WhatsApp glyph (speech-bubble + handset silhouette), not a
/// generic Material chat icon — istifadəçi: "Vhatsap iconu düzgün deyil,
/// vhatsapın öz iconu olmalıdır". Same path as web's WhatsAppIcon.tsx, kept
/// in sync for visual parity across platforms.
class WhatsAppIcon extends StatelessWidget {
  const WhatsAppIcon({this.size = 20, this.color, super.key});

  final double size;
  final Color? color;

  static const _svg = '''
<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
  <path d="M12.004 2.003c-5.523 0-10 4.477-10 10 0 1.819.487 3.526 1.338 5l-1.402 5.097 5.237-1.375c1.402.772 3.015 1.213 4.727 1.213l.005.001c5.524 0 10-4.477 10-10s-4.476-9.936-10-9.936Zm4.823 14.313c-.203.573-1.185 1.095-1.654 1.165-.423.064-.958.09-1.544-.097a14.14 14.14 0 0 1-1.397-.516c-2.46-1.063-4.066-3.539-4.189-3.703-.123-.164-1.001-1.329-1.001-2.535s.634-1.8.858-2.046c.225-.245.49-.307.653-.307l.47.009c.15.007.352-.057.551.421.204.49.694 1.697.755 1.82.062.123.103.267.02.431-.083.164-.123.266-.245.41-.123.143-.258.32-.368.43-.123.122-.251.254-.108.5.144.246.638 1.049 1.37 1.699.937.836 1.726 1.095 1.972 1.218.246.123.389.102.532-.062.144-.164.613-.716.776-.961.164-.245.328-.204.552-.123.225.082 1.431.675 1.676.798.246.123.41.184.47.286.062.102.062.593-.141 1.166Z" fill="currentColor"/>
</svg>
''';

  @override
  Widget build(BuildContext context) {
    final resolved = color ?? IconTheme.of(context).color ?? Colors.white;
    return SvgPicture.string(
      _svg,
      width: size,
      height: size,
      colorFilter: ColorFilter.mode(resolved, BlendMode.srcIn),
    );
  }
}
