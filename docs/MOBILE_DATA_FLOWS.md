# Mobile Security and Data Flows

## 1. Native authentication

```mermaid
sequenceDiagram
  participant U as User
  participant M as Flutter app
  participant A as Mobile auth API
  participant S as Secure storage
  U->>M: Phone + OTP
  M->>A: Verify OTP
  A-->>M: Access token + rotating refresh token
  M->>S: Store refresh token
  M->>M: Keep access token in memory only
  M->>A: API request with Bearer access token
  A-->>M: 401 when expired
  M->>A: Single-flight refresh
  A-->>M: New token pair; old refresh revoked
  M->>S: Atomically replace refresh token
```

Token, OTP və Authorization header observability pipeline-a ötürülmür. Refresh uğursuz olduqda
secure storage və bütün user-scoped cache atomik təmizlənir.

## 2. Push notification

```mermaid
flowchart LR
  App[Flutter app] -->|permission granted + token| API[Device API]
  API --> DB[(push_subscriptions)]
  Event[Backend domain event] --> NS[Notification service]
  NS --> Provider[FCM/APNs]
  Provider --> App
  App -->|validated route payload| Screen[Typed destination]
```

Push payload həssas elan/inquiry mətni daşımır; yalnız opaque notification/resource ID və typed
route məlumatı daşıyır. App məlumatı authenticated API-dən alır. Logout device subscription-u
revoke edir; provider token rotation upsert kimi işləyir.

## 3. Deep links

Universal/App Link yalnız allowlist edilmiş route-lara çevrilir. Auth tələb edən destination
əvvəl session bootstrap-dan keçir; uğurlu auth-dan sonra pending destination bir dəfə açılır.
Naməlum route, xarici redirect və arbitrary URL tətbiq daxilində icra edilmir.

Elan linkləri yalnız canonical `https://avtoline.az/elanlar/{id-slug}` formatında paylaşılır.
Mobil tətbiq həmin host və path-i allowlist edib typed katalog detal route-na çevirir. Platform
association-ın production-da tamamlanması üçün aşağıdakı credential-lar release prosesində daxil
edilməlidir; repository-yə təxmini və ya saxta dəyər yazılmır:

- iOS: Apple Developer Team ID ilə `https://avtoline.az/.well-known/apple-app-site-association`;
- Android: production app-signing SHA-256 fingerprint-i ilə
  `https://avtoline.az/.well-known/assetlinks.json`.

Hər iki fayl HTTPS üzərindən redirect olmadan və düzgün `application/json` content type ilə
xidmət edilməli, store signing tamamlandıqdan sonra real cihazda cold-start və foreground link
ssenariləri yoxlanmalıdır.

## 4. Analytics və crash reporting

```text
UI event → allowlisted event mapper → PII/token redaction → approved provider
Crash     → stack sanitization       → PII/token redaction → approved provider
```

Provider hələ seçilməyib. Provider seçilənədək production analytics/crash SDK əlavə edilmir.
Telefon, email, OTP, token, inquiry mətni, dəqiq ünvan və media URL-i payload-a daxil edilmir.
Consent və data residency provider ADR-nin qəbul meyarıdır.

## 5. Privacy və local data

- Secure storage: refresh token və device-scoped secret.
- App database/cache: public catalog və minimum user data; expiry və schema version məcburidir.
- Logout: user-scoped cache, pending deep link və memory token təmizlənir.
- Account deletion: server təsdiqindən sonra bütün local/secure data təmizlənir.
- Media permission: yalnız user action zamanı soruşulur; rədd cavabı üçün settings yönləndirməsi var.
- Kamera/qalereya faylları upload tamamlandıqdan və ya draft silindikdən sonra app temp storage-dan
  təmizlənir.

## 6. Environment sərhədi

Dev, staging və production ayrı app ID, API origin, push project və signing identity istifadə
edir. Production credential başqa flavor-a daxil edilmir. Runtime API-origin dəyişdiricisi
production build-də mövcud deyil.
