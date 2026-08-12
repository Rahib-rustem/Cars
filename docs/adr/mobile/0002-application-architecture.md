# ADR-0002 — Tətbiq arxitekturası

- Status: Accepted
- Date: 2026-08-12

## Qərar

- State management: Riverpod.
- Navigation: go_router və typed route wrapper-ları.
- HTTP: Dio; auth refresh bir mərkəzi interceptor/coordinator tərəfindən idarə olunur.
- Struktur: feature-first presentation/domain/data qatları.
- API modelləri: versioned OpenAPI-dən generated Dart client.
- Token storage: refresh token platform secure storage-da; access token yalnız memory-də.
- Lokalizasiya: AZ əsas, RU və EN buraxılışdan əvvəl eyni feature parity ilə.

## Qaydalar

- Widget birbaşa Dio/generated client çağırmır; repository/use-case sərhədindən keçir.
- Feature-lər bir-birinin daxili data/presentation qatını import etmir.
- Exception UI-a sızmır; typed domain failure-a çevrilir.
- Global mutable singleton və service locator-dan gizli dependency qəbul edilmir.
- Riverpod-dan başqa ikinci state-management pattern-i yalnız yeni ADR ilə mümkündür.
