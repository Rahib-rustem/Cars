/// Product flags — must match packages/shared/src/catalog/listings-api-contract.json
/// (enforced by test/catalog/listings_api_parity_test.dart).
library;

/// Public showroom / avtosalon program (Salon + Rəsmi badges, sellerType filter).
const publicShowroomProgramEnabled = true;

/// By-order listings (“Sifarişlə”). Also requires backend ORDER_LISTINGS_ENABLED=true.
const publicOrderListingsEnabled = true;
