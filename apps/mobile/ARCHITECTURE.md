# Mobile architecture boundaries

The application follows the accepted mobile ADRs in `docs/adr/mobile/`.

## Dependency direction

Each feature may contain `presentation`, `application`, `domain`, and `data`
folders. Dependencies flow inward:

```text
presentation -> application -> domain
data ------------------------> domain
```

- `domain` is plain Dart and does not import Flutter, Dio, storage, or generated API code.
- `application` coordinates use cases and exposes Riverpod providers.
- `data` implements domain repositories and is the only feature layer allowed to use Dio or
  the generated OpenAPI client.
- `presentation` uses application providers; widgets never call Dio/generated clients directly.
- `core` contains cross-cutting infrastructure only. Business rules stay inside features.
- Cross-feature imports go through the owning feature's public application/domain API.
- Generated OpenAPI types are restricted to feature `data` implementations. Domain and
  presentation layers use app-owned models and repository interfaces.

Riverpod is both state management and dependency injection. `go_router` typed routes are the
single navigation mechanism. Introducing another pattern requires a new ADR.

## Security boundaries

- Access tokens live only in `AccessTokenStore` memory and are never persisted.
- Refresh tokens are accessed only through `RefreshTokenStore`; the production implementation
  uses Android Keystore or iOS Keychain through `flutter_secure_storage`.
- HTTP logs contain method, path, and status only. Query values, headers, and bodies are excluded.
- Transport exceptions are converted to typed `AppFailure` values before reaching presentation.

## Generated API package

`packages/avtoline_mobile_api` is generated from `docs/openapi/mobile-v1.json`. Do not edit it
manually. Run `scripts/generate-mobile-api.sh` from the repository root; the command validates
the backend contract, replaces the package, generates serializers, formats it, and fails if any
step is incompatible.

## UI foundation

- User-facing copy is defined in ARB files with Azerbaijani as the fallback locale and matching
  Russian and English keys.
- Colors, spacing, radii, and component dimensions come from `app/theme/design_tokens.dart`.
- `AppTheme` owns Material 3 light/dark themes; feature widgets do not create ad-hoc themes.

## Platform environments

- Android and iOS expose `dev`, `staging`, and `production` build variants with matching IDs.
- Development loopback is platform-aware: Android Emulator uses `10.0.2.2`; iOS Simulator uses
  `127.0.0.1`. Staging and production remain HTTPS-only.
- Minimum supported build targets follow ADR-0003: Android API 28 and iOS 15.
