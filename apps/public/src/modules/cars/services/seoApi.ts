import type { Page, Car, SeoHubsData, SeoLandingEntry, SeoLandingsData } from '@cars/types';
import { CACHE_TAGS, serverApiGet } from '@/shared/libs/api/server';
import { buildCarsApiQuery } from '../components/carsListingUtils';

export const seoApi = {
  getMakeHub(makeSlug: string): Promise<SeoLandingEntry> {
    return serverApiGet<SeoLandingEntry>(`/seo/hubs/make/${encodeURIComponent(makeSlug)}`, {
      tags: [CACHE_TAGS.cars, CACHE_TAGS.hubMake(makeSlug), CACHE_TAGS.seoHubs],
    });
  },

  getModelHub(makeSlug: string, modelSlug: string): Promise<SeoLandingEntry> {
    return serverApiGet<SeoLandingEntry>(
      `/seo/hubs/make/${encodeURIComponent(makeSlug)}/${encodeURIComponent(modelSlug)}`,
      {
        tags: [
          CACHE_TAGS.cars,
          CACHE_TAGS.hubMake(makeSlug),
          CACHE_TAGS.hubModel(makeSlug, modelSlug),
          CACHE_TAGS.seoHubs,
        ],
      },
    );
  },

  getCityHub(citySlug: string): Promise<SeoLandingEntry> {
    return serverApiGet<SeoLandingEntry>(`/seo/hubs/city/${encodeURIComponent(citySlug)}`, {
      tags: [CACHE_TAGS.cars, CACHE_TAGS.hubCity(citySlug), CACHE_TAGS.seoHubs],
    });
  },

  /** Model hubs of one make — powers the crawlable mesh on hub pages. */
  getMakeModels(makeSlug: string): Promise<SeoLandingEntry[]> {
    return serverApiGet<SeoLandingEntry[]>(
      `/seo/hubs/make/${encodeURIComponent(makeSlug)}/models`,
      {
        tags: [CACHE_TAGS.cars, CACHE_TAGS.hubMake(makeSlug), CACHE_TAGS.seoHubs],
      },
    );
  },

  getModelYearHub(makeSlug: string, modelSlug: string, year: string): Promise<SeoLandingEntry> {
    return serverApiGet<SeoLandingEntry>(
      `/seo/hubs/make/${encodeURIComponent(makeSlug)}/${encodeURIComponent(modelSlug)}/${encodeURIComponent(year)}`,
      {
        tags: [
          CACHE_TAGS.cars,
          CACHE_TAGS.hubMake(makeSlug),
          CACHE_TAGS.hubModel(makeSlug, modelSlug),
          CACHE_TAGS.hubYear(makeSlug, modelSlug, year),
          CACHE_TAGS.seoHubs,
        ],
      },
    );
  },

  /** Year hubs of one make + model — powers the crawlable mesh on the model hub and sibling year hubs. */
  getModelYears(makeSlug: string, modelSlug: string): Promise<SeoLandingEntry[]> {
    return serverApiGet<SeoLandingEntry[]>(
      `/seo/hubs/make/${encodeURIComponent(makeSlug)}/${encodeURIComponent(modelSlug)}/years`,
      {
        tags: [
          CACHE_TAGS.cars,
          CACHE_TAGS.hubMake(makeSlug),
          CACHE_TAGS.hubModel(makeSlug, modelSlug),
          CACHE_TAGS.seoHubs,
        ],
      },
    );
  },

  getPopularHubs(): Promise<SeoHubsData> {
    return serverApiGet<SeoHubsData>('/seo/hubs', {
      tags: [CACHE_TAGS.cars, CACHE_TAGS.seoHubs],
    });
  },

  /** Full landings aggregation (incl. city×model combos) — used by generateStaticParams and
   * the sitemap, never rendered directly on a page. */
  getLandings(): Promise<SeoLandingsData> {
    return serverApiGet<SeoLandingsData>('/seo/landings', {
      tags: [CACHE_TAGS.cars, CACHE_TAGS.seoHubs],
    });
  },

  /** City × make × model intersection hub (e.g. "Chevrolet Equinox Bakıda"). */
  getCityModelHub(citySlug: string, makeSlug: string, modelSlug: string): Promise<SeoLandingEntry> {
    return serverApiGet<SeoLandingEntry>(
      `/seo/hubs/city/${encodeURIComponent(citySlug)}/make/${encodeURIComponent(makeSlug)}/${encodeURIComponent(modelSlug)}`,
      {
        tags: [
          CACHE_TAGS.cars,
          CACHE_TAGS.hubCity(citySlug),
          CACHE_TAGS.hubMake(makeSlug),
          CACHE_TAGS.hubModel(makeSlug, modelSlug),
          CACHE_TAGS.seoHubs,
        ],
      },
    );
  },

  getCarsPage(filter: Record<string, string>, page: number): Promise<Page<Car>> {
    const query = buildCarsApiQuery(filter, page);
    return serverApiGet<Page<Car>>(`/cars?${query}`, {
      tags: [CACHE_TAGS.cars],
    });
  },
};
