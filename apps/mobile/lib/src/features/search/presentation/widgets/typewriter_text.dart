import 'dart:async';

import 'package:flutter/material.dart';

const _typeSpeed = Duration(milliseconds: 55);
const _deleteSpeed = Duration(milliseconds: 30);
const _holdDuration = Duration(milliseconds: 1400);
const _pauseBetween = Duration(milliseconds: 400);

/// Cycles through [examples], typing each one out character-by-character
/// then deleting it — a lightweight "guide" so a first-time visitor sees
/// real, working search queries instead of a static "Search..." hint.
/// Mirrors the web app's useTypewriterPlaceholder hook. Respects the
/// platform's reduce-motion setting by just showing the first example,
/// unanimated.
class TypewriterText extends StatefulWidget {
  const TypewriterText({required this.examples, required this.style, super.key});

  final List<String> examples;
  final TextStyle? style;

  @override
  State<TypewriterText> createState() => _TypewriterTextState();
}

class _TypewriterTextState extends State<TypewriterText> {
  String _text = '';
  Timer? _timer;
  int _exampleIndex = 0;
  int _charIndex = 0;
  bool _deleting = false;
  bool _started = false;

  // MediaQuery isn't available yet in initState() — reading it there throws
  // ("dependOnInheritedWidgetOfExactType called before initState()
  // completed"). didChangeDependencies runs right after and is the correct
  // place; the _started guard keeps this from re-scheduling the timer on
  // every later MediaQuery change (e.g. a theme/orientation update).
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_started || widget.examples.isEmpty) return;
    _started = true;
    if (MediaQuery.maybeOf(context)?.disableAnimations ?? false) {
      _text = widget.examples.first;
      return;
    }
    _timer = Timer(_pauseBetween, _tick);
  }

  void _tick() {
    if (!mounted || widget.examples.isEmpty) return;
    final current = widget.examples[_exampleIndex];
    setState(() {
      if (!_deleting) {
        _charIndex += 1;
        _text = current.substring(0, _charIndex);
        if (_charIndex == current.length) {
          _deleting = true;
          _timer = Timer(_holdDuration, _tick);
          return;
        }
        _timer = Timer(_typeSpeed, _tick);
      } else {
        _charIndex -= 1;
        _text = current.substring(0, _charIndex);
        if (_charIndex == 0) {
          _deleting = false;
          _exampleIndex = (_exampleIndex + 1) % widget.examples.length;
          _timer = Timer(_pauseBetween, _tick);
          return;
        }
        _timer = Timer(_deleteSpeed, _tick);
      }
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Text(_text, style: widget.style);
}
