import { catalogApiFor } from '@cars/listing-form/api';
import { apiClient } from '@/shared/libs/api';

/**
 * The site's catalog calls. The code lives in `@cars/listing-form` (shared with the admin panel's
 * listing form, docs/REUSE_MAP.md A1); this is the same instance the form uses, so `meta()` is
 * still one request per page session.
 */
export const vehicleCatalogApi = catalogApiFor(apiClient);
