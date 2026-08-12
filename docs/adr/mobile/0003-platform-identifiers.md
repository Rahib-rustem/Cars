# ADR-0003 — Platform identifiers və dəstək sərhədi

- Status: Accepted
- Date: 2026-08-12

## Qərar

| Mühit | App ID suffix | Görünən ad |
|---|---|---|
| production | `az.avtoline.app` | Avtoline |
| staging | `az.avtoline.app.staging` | Avtoline Staging |
| development | `az.avtoline.app.dev` | Avtoline Dev |

- Minimum iOS: 15.
- Minimum Android: API 28 / Android 9.
- Flavor-lar ayrı API base URL, app icon marker və push project istifadə edir.
- Production app heç vaxt dev/staging endpoint-ə runtime keçid təqdim etmir.

Minimum versiyalar ilk store buraxılışından əvvəl real device/market coverage ilə yenidən
yoxlanacaq. Dəyişiklik tələb olunarsa bu ADR supersede ediləcək.
