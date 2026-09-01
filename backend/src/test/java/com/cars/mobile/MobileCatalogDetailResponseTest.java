package com.cars.mobile;

import com.cars.car.CarResponse;
import com.cars.car.CarStatus;
import com.cars.car.PriceCurrency;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;

/** contactName/ownerName were silently dropped from the mobile catalog detail DTO even
 * though CarResponse always carried both — a mobile detail page had no way to show a
 * private seller's name the way web does (dealerName → contactName → ownerName priority
 * in CarDetailView.tsx's resolveSellerName), only ever showing a dealer's name. */
class MobileCatalogDetailResponseTest {

    @Test
    void from_mapsContactNameAndOwnerName() {
        CarResponse source = CarResponse.builder()
                .id(1L)
                .make("Toyota")
                .model("Camry")
                .priceCurrency(PriceCurrency.AZN)
                .price(BigDecimal.valueOf(25000))
                .contactName("Rahib Rustemzade")
                .ownerName("Rahib Owner")
                .build();

        MobileCatalogDetailResponse mapped = MobileCatalogDetailResponse.from(source);

        assertThat(mapped.contactName()).isEqualTo("Rahib Rustemzade");
        assertThat(mapped.ownerName()).isEqualTo("Rahib Owner");
        assertThat(mapped.isOfficial()).isNull();
    }

    @Test
    void from_mapsIsOfficial() {
        CarResponse source = CarResponse.builder()
                .id(1L)
                .make("Toyota")
                .model("Camry")
                .priceCurrency(PriceCurrency.AZN)
                .price(BigDecimal.valueOf(25000))
                .isOfficial(true)
                .dealerOfficialRepresentative(true)
                .build();

        MobileCatalogDetailResponse mapped = MobileCatalogDetailResponse.from(source);

        assertThat(mapped.isOfficial()).isTrue();
        assertThat(mapped.dealerOfficialRepresentative()).isTrue();
    }

    @Test
    void from_mapsHasShowroom() {
        CarResponse source = CarResponse.builder()
                .id(1L)
                .make("Toyota")
                .model("Camry")
                .priceCurrency(PriceCurrency.AZN)
                .price(BigDecimal.valueOf(25000))
                .hasShowroom(true)
                .isOfficial(false)
                .build();

        MobileCatalogDetailResponse mapped = MobileCatalogDetailResponse.from(source);

        assertThat(mapped.hasShowroom()).isTrue();
    }

    /** The mobile detail page had no way to tell a SOLD listing from a live one — it rendered
     * exactly the same, contact actions and all, for a car that had already been sold. */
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

        MobileCatalogDetailResponse mapped = MobileCatalogDetailResponse.from(source);

        assertThat(mapped.status()).isEqualTo("SOLD");
    }
}
