package com.cars.mobile;

import com.cars.dealer.DealerBusinessType;
import com.cars.dealer.dto.DealerPublicResponse;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class MobileDealerSummaryResponseTest {

    @Test
    void from_mapsBusinessTypeToItsNameAndCarriesTheSummaryFields() {
        DealerPublicResponse source = DealerPublicResponse.builder()
                .id(1L)
                .companyName("Avtoline Motors MMC")
                .businessType(DealerBusinessType.IMPORTER)
                .description("Rəsmi idxalçı")
                .tagline("Avtomobil lizinqi")
                .logoUrl("https://cdn/logo.png")
                .address("Nizami r., 6")
                .city("Bakı")
                .slug("avtoline-motors")
                .verified(true)
                .officialRepresentative(true)
                .activeListingCount(8L)
                .build();

        MobileDealerSummaryResponse mapped = MobileDealerSummaryResponse.from(source);

        assertThat(mapped.companyName()).isEqualTo("Avtoline Motors MMC");
        assertThat(mapped.tagline()).isEqualTo("Avtomobil lizinqi");
        assertThat(mapped.businessType()).isEqualTo("IMPORTER");
        assertThat(mapped.logoUrl()).isEqualTo("https://cdn/logo.png");
        assertThat(mapped.address()).isEqualTo("Nizami r., 6");
        assertThat(mapped.city()).isEqualTo("Bakı");
        assertThat(mapped.slug()).isEqualTo("avtoline-motors");
        assertThat(mapped.verified()).isTrue();
        assertThat(mapped.officialRepresentative()).isTrue();
        assertThat(mapped.activeListingCount()).isEqualTo(8L);
    }

    @Test
    void from_nullBusinessType_mapsToNull() {
        DealerPublicResponse source = DealerPublicResponse.builder()
                .id(1L)
                .companyName("Plain")
                .slug("plain")
                .build();

        MobileDealerSummaryResponse mapped = MobileDealerSummaryResponse.from(source);

        assertThat(mapped.businessType()).isNull();
        assertThat(mapped.tagline()).isNull();
    }
}
