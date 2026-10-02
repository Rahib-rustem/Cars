import 'package:avtoline_mobile/src/app/router/app_shell.dart';
import 'package:flutter_test/flutter_test.dart';

// Mirrors apps/public/src/shared/hooks/useHideOnScroll.test.ts case-for-case —
// same 8px threshold, same expected transitions.
void main() {
  test('starts visible', () {
    expect(ScrollHideTracker().hidden, isFalse);
  });

  test('hides once scrolled down past the threshold', () {
    final tracker = ScrollHideTracker(threshold: 8);
    tracker.update(100);
    expect(tracker.hidden, isTrue);
  });

  test('reappears as soon as the direction reverses', () {
    final tracker = ScrollHideTracker(threshold: 8);
    tracker.update(200);
    expect(tracker.hidden, isTrue);
    tracker.update(150);
    expect(tracker.hidden, isFalse);
  });

  test('stays visible for a small jitter under the threshold', () {
    final tracker = ScrollHideTracker(threshold: 8);
    tracker.update(100);
    expect(tracker.hidden, isTrue);
    tracker.update(103);
    // delta of 3 is under the threshold — direction shouldn't flip on noise
    expect(tracker.hidden, isTrue);
  });

  test('is always visible near the top regardless of prior direction', () {
    final tracker = ScrollHideTracker(threshold: 8);
    tracker.update(300);
    expect(tracker.hidden, isTrue);
    tracker.update(4);
    expect(tracker.hidden, isFalse);
  });

  test('update() reports whether hidden actually changed', () {
    final tracker = ScrollHideTracker(threshold: 8);
    expect(tracker.update(100), isTrue); // false -> true
    expect(tracker.update(103), isFalse); // jitter, no change
    expect(tracker.update(50), isTrue); // true -> false (direction reversed)
  });

  test('reset() clears hidden state and the tracked baseline', () {
    final tracker = ScrollHideTracker(threshold: 8);
    tracker.update(300);
    expect(tracker.hidden, isTrue);

    tracker.reset();

    expect(tracker.hidden, isFalse);
    // Baseline is back at 0 — a fresh scrollable starting at 0 shouldn't
    // read as a huge downward jump against the old (300) baseline.
    tracker.update(0);
    expect(tracker.hidden, isFalse);
  });
}
