# Mobile release, rollout və rollback runbook-u

## Release hazırlığı

1. Version və build number artırılır; tag: `mobile-vX.Y.Z+N`.
2. CI format/analyze/unit/integration/native build və secret scan yaşıl olmalıdır.
3. Staging backend backward compatibility və minimum-version contract yoxlanır.
4. Internal Testing/TestFlight build-də [smoke matrisi](./smoke-matrix.md) bağlanır.
5. Store metadata/privacy cavabları dependency matrisi ilə ikinci şəxs tərəfindən
   review edilir.

## Phased rollout

- Gün 0: internal testers.
- Gün 1: production auditoriyanın 5%-i.
- Gün 2: 20%; crash-free users, ANR, startup və API error göstəriciləri müqayisə.
- Gün 3: 50%.
- Gün 4: 100%, yalnız alert threshold-ları aşılmayıbsa.

Rollout avtomatik artırılmır. Incident owner hər mərhələni təsdiqləyir.

## Stop/rollback threshold-ları

- Crash-free users `< 99.5%`.
- Android ANR `> 0.47%`.
- Login/listing submit uğursuzluğu baseline-dan `> 2x`.
- PII/token telemetry və ya log sızması: dərhal stop, credential rotation.
- Data loss, auth bypass və ya geniş 5xx: dərhal stop.

Store rollout pause edilir. Android-də əvvəlki stabil artifact yenidən yayımlanır;
iOS-da phased release pause edilir və düzəliş build-i expedited review-a göndərilir.
Database rollback yalnız əvvəlcədən təsdiqlənmiş backward-compatible migration
strategiyası ilə aparılır.

## Kill switch və minimum version

- Backend maintenance/minimum-version contract source-of-truth-dur.
- Kill switch əvvəlcə staging-də yoxlanır, sonra production remote config dəyişir.
- Minimum version yalnız kritik security/data-integrity problemi üçün məcburi edilir.
- Mesaj AZ/RU/EN, store linki və incident ID ehtiva etməlidir.
- Backend cari və əvvəlki iki mobil minor versiya ilə backward compatible saxlanır.

## Incident ownership

Release-dən əvvəl adlar doldurulmadan production approval verilmir:

- Release owner: `TƏYİN EDİLMƏLİDİR`
- Backend on-call: `TƏYİN EDİLMƏLİDİR`
- Mobile on-call: `TƏYİN EDİLMƏLİDİR`
- Security/privacy owner: `TƏYİN EDİLMƏLİDİR`
- Monitoring dashboard URL: `TƏYİN EDİLMƏLİDİR`

