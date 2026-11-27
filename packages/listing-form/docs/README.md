# `@cars/listing-form`

Elan yaratma axınının **tək** kodu: avtomobil kaskadı, şəkil/video yükləmə, validatorlar, dərc. Sayt
(`/elanlar/yarat`, `/dashboard/create`) və admin paneli ("Yeni elan") eyni formanı render edir — sahibin qərarı,
2026-11-25.

| Sənəd | Nə var |
|---|---|
| [`architecture.md`](architecture.md) | niyə var, paket ↔ tətbiq sərhədi (env portları), qovluqlar, köçürmə qaydası |
| [`docs/flows/create-listing/FLOW.md`](../../../docs/flows/create-listing/FLOW.md) | axın addım-addım, qaydalar, xətalar, risklər |
| [`docs/flows/create-listing/CASES.md`](../../../docs/flows/create-listing/CASES.md) | bütün hallar və onları yoxlayan testlər |

## İstifadə

```tsx
import { ListingFormEnvProvider } from '@cars/listing-form';

<ListingFormEnvProvider env={{ http, t, locale, auth, Link, renderSignIn }}>
  {/* forma komponentləri */}
</ListingFormEnvProvider>
```

Hər tətbiq `env`-i bir dəfə qurur; forma heç vaxt `@/…`, `next/*` və ya Redux import etmir.

HTTP çağırışları React-sız ayrıca girişdədir (`@cars/listing-form/api`):

```ts
import { catalogApiFor, mediaApiFor } from '@cars/listing-form/api';

const catalog = catalogApiFor(apiClient); // eyni klient → eyni obyekt, `meta()` səhifədə bir sorğu
const media = mediaApiFor(apiClient);     // uploadListingPhoto, uploadFileViaPresign, discardUpload, …
```

Sayt köhnə ünvanları saxlayır, onlar indi paketə bağlanır:
`apps/public/src/modules/dashboard/services/vehicleCatalogApi.ts` və `apps/public/src/shared/hooks/useMediaUpload.ts`.

## Vəziyyət

| Addım | Vəziyyət |
|---|---|
| Skelet, env portları, sənədlər | ✅ 2026-11-25 |
| API modulları: kataloq ✅, media ✅ (2026-11-25, yalnız yerdəyişmə); elan çağırışları komponentlərlə birlikdə | 🟡 yazılıb, test edilməyib |
| Forma komponentlərinin köçürülməsi, sayt paketi istifadə edir | 🟡 yazılıb (2026-11-25), test edilməyib |
| Saytın yaratma axını `CreateListingForm`-a köçür | 🟡 yazılıb (2026-11-25), test edilməyib |
| Admin "Yeni elan" paketin formasına keçir, `CarFormModal` yaratma yolu silinir | 🟡 yazılıb (2026-11-25), test edilməyib |
| Redaktə `EditListingForm`-a köçür; admin redaktəsi (`/cars/:id/edit`) eyni formanı işlədir, `CarFormModal` və `AdminListingVideoField` silinir | 🟡 yazılıb və unit testlər keçib (2026-11-25), e2e işlədilməyib |
| `apps/admin/src/shared/media/upload.ts` silinməsi | ⏳ hələ `DealerFormModal` işlədir — salon forması paketə keçəndə (REUSE_MAP A2) |
| Testlər (sahib "test et" deyəndə) | ⏳ |
