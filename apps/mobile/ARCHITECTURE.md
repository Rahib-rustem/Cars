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

Riverpod is both state management and dependency injection. `go_router` typed routes are the
single navigation mechanism. Introducing another pattern requires a new ADR.

## Security boundaries

- Access tokens live only in `AccessTokenStore` memory and are never persisted.
- Refresh tokens are accessed only through `RefreshTokenStore`; the production implementation
  uses Android Keystore or iOS Keychain through `flutter_secure_storage`.
- HTTP logs contain method, path, and status only. Query values, headers, and bodies are excluded.
- Transport exceptions are converted to typed `AppFailure` values before reaching presentation.
