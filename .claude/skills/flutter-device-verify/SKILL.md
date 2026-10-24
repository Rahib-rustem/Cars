---
name: flutter-device-verify
description: Use this skill whenever a Flutter widget or screen needs real visual verification and there's no tap-automation tool available (check — `idb` is not installed in this environment), especially for anything using a native platform channel `flutter test` can't genuinely exercise (video_player, camera, native pickers). Trigger on requests like "real cihazda yoxla", "test it like a real user", "show me a screenshot of the real app", or "verify this renders correctly" for mobile. Also use proactively after building any new Flutter screen/widget that touches a platform plugin, before telling the user it's verified — `flutter analyze` and `flutter test` passing is NOT the same as confirming the real render, and that gap should be closed or at minimum stated honestly, not implied away.
---

# Flutter real-device/simulator visual verification

`flutter test` runs in a headless Dart VM with no real platform channels — `video_player`, `camera`, native pickers, and anything else backed by a plugin either doesn't work at all in a widget test or needs a hand-built platform-interface fake (often disproportionate effort for what it'd actually catch). The only way to see the *real* render of something like that is to actually run the app. This environment also has no tool that simulates a human tap on an iOS Simulator — confirm with `which idb` (returns nothing) and `xcrun simctl help` (no UI-tap subcommand exists; `simctl ui` is only for appearance toggles) before assuming otherwise, since a newer environment might have one installed and make this whole workaround unnecessary.

**Be upfront about the limitation.** This technique verifies *rendering* — layout, real decode, real data formatting, overflow — not *interaction*. State that plainly rather than letting a screenshot imply full end-to-end coverage it doesn't have.

## When a tap tool genuinely isn't available: static-render verification

### 1. Build a throwaway dev entry point

Create `lib/main_dev_<feature>_preview.dart` (never commit this) that skips auth, routing, and provider wiring entirely and pumps the target widget directly with a realistic, already-constructed state:

```dart
Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  // ...load/construct real data the widget needs...
  runApp(MaterialApp(
    localizationsDelegates: AppLocalizations.localizationsDelegates,
    supportedLocales: AppLocalizations.supportedLocales,
    locale: const Locale('az'),
    home: TheScreenUnderTest(/* real-shaped constructor args */),
  ));
}
```
Going around the router/providers isn't a compromise here — it's the point: it isolates exactly the widget in question, which is what needs checking.

### 2. Generate synthetic test assets locally — never download one

If the widget needs a file (video, image) it doesn't already have a fixture for, generate it with `ffmpeg` rather than fetching one from the internet (no network dependency, no asset-licensing question, and it's trivial to make it exercise a specific edge case):

```bash
# A video well over some duration cap, to exercise an over-limit code path:
ffmpeg -y -f lavfi -i "testsrc=size=640x360:rate=30:duration=150" \
  -c:v libx264 -pix_fmt yuv420p -an path/to/asset.mp4
```
Drop it into a directory the app's `pubspec.yaml` already declares under `assets:` (check the `assets:` list first — a whole-directory entry like `assets/qa/` picks up new files automatically, no pubspec edit needed) so `rootBundle.load(...)` can reach it, then write it out to a real filesystem path (`getTemporaryDirectory()` or `Directory.systemTemp`) before handing that path to anything that needs `File(...)`, like `VideoPlayerController.file(...)`.

### 3. Boot a simulator and run the preview entry point

```bash
xcrun simctl list devices                 # find/confirm a device id
xcrun simctl boot <deviceId>               # if not already booted
open -a Simulator

cd apps/mobile
nohup flutter run -t lib/main_dev_<feature>_preview.dart -d <deviceId> \
  > <scratchpad>/preview-run.log 2>&1 &
disown
```
Wait for the real readiness line before screenshotting — don't screenshot mid-build:
```bash
until grep -qE "Flutter run key commands|Lost connection|Error|Exception" <scratchpad>/preview-run.log; do sleep 3; done
```
(Run that `until` loop as a backgrounded Bash call so it notifies on completion instead of blocking.)

### 4. Screenshot and actually look at it

```bash
xcrun simctl io <deviceId> screenshot <scratchpad>/screen.png
```
Then view the PNG directly. Look specifically for what only a real render shows: overflow/clipping, real-data formatting (durations, truncated text), a broken/blank media decode, awkward dead space from a `Spacer()` with sparse content, anything that reads as unpolished even though it's not a crash. Also check the run's console log for silent `Exception`/`overflow` lines Flutter prints even without a visible crash.

### 5. Iterating on a fix

The detached `flutter run` process has no attached terminal to send a hot-reload keystroke to. Don't fight for that — kill and relaunch is simpler and just as fast given the build cache is warm:
```bash
kill <pid>
# re-run the same nohup flutter run command, re-screenshot
```

### 6. Judge what you actually found

Not everything that looks slightly off in a screenshot is a bug — a tall simulator screen with genuinely sparse content *will* have empty space even with a correctly-built layout (pinned bottom actions are a deliberate, common pattern, not automatically a flaw). Before "fixing" something, check whether a structural change actually changes the outcome, or whether the visual is just an honest consequence of the content — re-screenshot after any change to confirm it did something, rather than assuming a refactor fixed what might not have been broken.

### 7. Clean up afterward

These are throwaway verification artifacts, not part of the app:
```bash
pkill -f "flutter run -t lib/main_dev_<feature>_preview.dart"
rm -f lib/main_dev_<feature>_preview.dart assets/<wherever>/<synthetic-asset>
git status --short   # confirm neither was ever tracked
```
