/**
 * @cars/listing-form/schema — the form's state, validators and request mapping, without React.
 * Safe to import from any module (services, profile forms reusing `isValidOptionalEmail`).
 */
export * from '../create-listing/listingFormSchema';
export { mapCatalogFuelName, mapCatalogTransmissionName } from '../create-listing/catalogMappers';
