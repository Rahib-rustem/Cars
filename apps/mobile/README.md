# Avtoline Mobile

Flutter application for the Avtoline marketplace.

## Toolchain

- Flutter `3.44.9` (stable)
- Dart `3.12.2`
- Android and iOS targets

The Flutter version is pinned in `.fvmrc`. Use that version through FVM when it
is available, or install the exact stable SDK version directly.

## Run

```bash
flutter run --flavor dev -t lib/main_dev.dart
flutter run --flavor staging -t lib/main_staging.dart
flutter run --flavor production -t lib/main_production.dart
```

Android application IDs are `az.avtoline.app.dev`, `az.avtoline.app.staging`, and
`az.avtoline.app`. iOS uses matching `dev`, `staging`, and `production` schemes and bundle IDs.
The development URL targets Android Emulator host alias `10.0.2.2` and iOS simulator loopback
`127.0.0.1`.

Regenerate the iOS flavor project after a Flutter scaffold migration:

```bash
cd apps/mobile/ios
bundle install
bundle exec ruby ../../../scripts/configure-mobile-ios-flavors.rb
```

Generate typed routes after route changes:

```bash
dart run build_runner build
```

See [ARCHITECTURE.md](./ARCHITECTURE.md) for dependency boundaries.

The API package is generated from the backend contract. From the repository root run:

```bash
scripts/generate-mobile-api.sh
```

Never modify `packages/avtoline_mobile_api` by hand.

## Getting Started

This project is a starting point for a Flutter application.

A few resources to get you started if this is your first Flutter project:

- [Learn Flutter](https://docs.flutter.dev/get-started/learn-flutter)
- [Write your first Flutter app](https://docs.flutter.dev/get-started/codelab)
- [Flutter learning resources](https://docs.flutter.dev/reference/learning-resources)

For help getting started with Flutter development, view the
[online documentation](https://docs.flutter.dev/), which offers tutorials,
samples, guidance on mobile development, and a full API reference.
