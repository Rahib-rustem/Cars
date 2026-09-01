import contractJson from './listings-api-contract.json';

export type ListingsApiContract = typeof contractJson;

/** Buyer catalog parity contract — web and mobile must stay aligned with this file. */
export const listingsApiContract: ListingsApiContract = contractJson;

export const LISTINGS_FILTER_PARAMS = listingsApiContract.filterParams as readonly string[];

export const LISTINGS_SORT_OPTIONS = listingsApiContract.sortOptions as readonly string[];

export const LISTINGS_CARD_FIELDS = listingsApiContract.listingCardFields as readonly string[];

export const LISTINGS_WEB_DEFAULT_PAGE_SIZE = listingsApiContract.pagination.webDefaultPageSize;

export const LISTINGS_MOBILE_DEFAULT_PAGE_SIZE = listingsApiContract.pagination.mobileDefaultPageSize;
