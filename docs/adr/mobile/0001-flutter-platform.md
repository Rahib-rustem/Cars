# ADR-0001 — Flutter platforması

- Status: Accepted
- Date: 2026-08-12

## Qərar

Avtoline native mobil tətbiqi Flutter + Dart ilə, bir kod bazasından iOS və Android üçün
hazırlanacaq. Layihə `apps/mobile/` altında yerləşəcək. React Native/Expo mobil stack kimi
istifadə edilməyəcək.

## Səbəb

- iOS və Android arasında vahid UI və davranış;
- Flutter-in stabil native build və profiling alətləri;
- ayrıca mobil arxitekturanın web framework-dən asılı olmaması.

## Nəticə

TypeScript modelləri birbaşa paylaşılmır. Backend OpenAPI source-of-truth olur və Dart client
generasiya edilir. Paralel əl modelləri və manual endpoint string-ləri qəbul edilmir.
