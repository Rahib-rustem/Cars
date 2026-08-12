# ADR-0004 — API client və native auth

- Status: Accepted
- Date: 2026-08-12

## Qərar

Web tətbiqin HttpOnly cookie + CSRF axını dəyişmədən qalır. Native tətbiq üçün ayrıca Bearer
session contract hazırlanır:

- qısaömürlü JWT access token response body-də qaytarılır;
- opaque rotating refresh token secure storage-da saxlanır;
- access token diskə yazılmır;
- refresh token hər istifadədə rotate olunur, reuse bütün uyğun session-ları revoke edir;
- hər cihazın session/device identity-si ayrıca idarə olunur;
- logout-current-device və logout-all-devices ayrı əməliyyatlardır;
- native token endpoint-ləri browser cookie endpoint-lərindən route və DTO səviyyəsində ayrılır.

API client CI-də versioned OpenAPI artifact-dan generasiya edilir. Generated kod əl ilə dəyişmir.
Breaking schema dəyişiklikləri compatibility check keçmədən merge edilmir.

## Təhlükəsizlik

Tokenlər URL, analytics, crash report, log və screenshot-a düşmür. Refresh single-flight olur;
concurrent `401` sorğuları yalnız uğurlu refresh-dən sonra bir dəfə replay edilir. Refresh uğursuz
olduqda local session atomik təmizlənir.
