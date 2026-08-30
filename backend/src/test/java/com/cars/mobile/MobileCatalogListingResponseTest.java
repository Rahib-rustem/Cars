package com.cars.mobile;

import com.cars.car.CarResponse;
import com.cars.car.CarStatus;
import com.cars.car.PriceCurrency;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;

/** forParts/availableByOrder/dealerVerified were silently dropped from the mobile catalog
 * list DTO even though CarResponse always carried them — a mobile card had no way to show
 * the "Qəzalı"/"Sifarişlə"/"Salon" badges web shows on every listing card. Unit-level (not
 * through the search endpoint) because getCars() forces availableByOrder to false whenever
 * the order-listings feature flag is off, regardless of a listing's real value — irrelevant
 * to whether this DTO's own mapping is correct. */
class MobileCatalogListingResponseTest {

    @Test
    void from_mapsForPartsAvailableByOrderAndDealerVerified() {
        CarResponse source = CarResponse.builder()
                .id(1L)
                .make("Toyota")
                .model("Camry")
                .priceCurrency(PriceCurrency.AZN)
                .price(BigDecimal.valueOf(25000))
                .forParts(true)
                .availableByOrder(true)
                .dealerVerified(true)
                .hasShowroom(true)
                .isOfficial(true)
                .build();

        MobileCatalogListingResponse mapped = MobileCatalogListingResponse.from(source);

        assertThat(mapped.forParts()).isTrue();
        assertThat(mapped.availableByOrder()).isTrue();
        assertThat(mapped.dealerVerified()).isTrue();
        assertThat(mapped.hasShowroom()).isTrue();
        assertThat(mapped.isOfficial()).isTrue();
    }

    @Test
    void from_mapsFalseForPartsAvailableByOrderAndDealerVerified() {
        CarResponse source = CarResponse.builder()
                .id(1L)
                .make("Toyota")
                .model("Camry")
                .priceCurrency(PriceCurrency.AZN)
                .price(BigDecimal.valueOf(25000))
                .forParts(false)
                .availableByOrder(false)
                .dealerVerified(false)
                .hasShowroom(false)
                .isOfficial(false)
                .build();

        MobileCatalogListingResponse mapped = MobileCatalogListingResponse.from(source);

        assertThat(mapped.forParts()).isFalse();
        assertThat(mapped.availableByOrder()).isFalse();
        assertThat(mapped.dealerVerified()).isFalse();
        assertThat(mapped.hasShowroom()).isFalse();
        assertThat(mapped.isOfficial()).isFalse();
    }

    /** A sold car looked identical to a live one in the catalog grid too. */
    @Test
    void from_mapsStatus() {
        CarResponse source = CarResponse.builder()
                .id(1L)
                .make("Toyota")
                .model("Camry")
                .priceCurrency(PriceCurrency.AZN)
                .price(BigDecimal.valueOf(25000))
                .status(CarStatus.SOLD)
                .build();

        MobileCatalogListingResponse mapped = MobileCatalogListingResponse.from(source);

        assertThat(mapped.status()).isEqualTo("SOLD");
    }
}
