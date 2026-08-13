# Mobile release operations

Bu qovluq Avtoline iOS və Android buraxılışının əməliyyat mənbəyidir.

- [Store metadata və screenshot planı](./store-listing.md)
- [Privacy disclosure matrisi](./privacy-disclosures.md)
- [Release, rollout və rollback runbook-u](./release-runbook.md)
- [Signing materiallarının idarəsi](./signing-runbook.md)
- [Smoke və upgrade test matrisi](./smoke-matrix.md)
- [Cari verification evidence](./verification.md)

Heç bir service-account JSON, APNs `.p8`, keystore, provisioning profile və parol
repository-yə əlavə edilmir. Production dəyərləri CI secret store və təşkilatın
şifrələnmiş backup sistemində saxlanılır.
