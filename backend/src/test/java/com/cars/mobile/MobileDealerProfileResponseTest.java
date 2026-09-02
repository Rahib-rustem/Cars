package com.cars.mobile;

import com.cars.dealer.DealerBusinessType;
import com.cars.dealer.dto.DealerPublicResponse;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class MobileDealerProfileResponseTest {

    @Test
    void from_mapsBusinessTypeToItsNameAndCarriesEveryPublicField() {
        DealerPublicResponse source = DealerPublicResponse.builder()
                .id(1L)
                .companyName("Avtoline Motors MMC")
                .businessType(DealerBusinessType.IMPORTER)
                .description("Rəsmi idxalçı")
                .tagline("Avtomobil lizinqi")
                .logoUrl("https://cdn/logo.png")
                .coverPhotoUrl("https://cdn/cover.png")
                .address("Nizami r., 6")
                .city("Bakı")
                .country("Azərbaycan")
                .phone("+994501112233")
                .whatsapp("+994501112233")
                .workingHours("Hər gün: 10:00-19:00")
                .slug("avtoline-motors")
                .verified(true)
                .officialRepresentative(true)
                .activeListingCount(8L)
                .build();

        MobileDealerProfileResponse mapped = MobileDealerProfileResponse.from(source);

        assertThat(mapped.companyName()).isEqualTo("Avtoline Motors MMC");
        assertThat(mapped.businessType()).isEqualTo("IMPORTER");
        assertThat(mapped.description()).isEqualTo("Rəsmi idxalçı");
        assertThat(mapped.tagline()).isEqualTo("Avtomobil lizinqi");
        assertThat(mapped.logoUrl()).isEqualTo("https://cdn/logo.png");
        assertThat(mapped.coverPhotoUrl()).isEqualTo("https://cdn/cover.png");
        assertThat(mapped.address()).isEqualTo("Nizami r., 6");
        assertThat(mapped.city()).isEqualTo("Bakı");
        assertThat(mapped.country()).isEqualTo("Azərbaycan");
        assertThat(mapped.phone()).isEqualTo("+994501112233");
        assertThat(mapped.whatsapp()).isEqualTo("+994501112233");
        assertThat(mapped.workingHours()).isEqualTo("Hər gün: 10:00-19:00");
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

        MobileDealerProfileResponse mapped = MobileDealerProfileResponse.from(source);

        assertThat(mapped.businessType()).isNull();
        assertThat(mapped.tagline()).isNull();
        assertThat(mapped.officialRepresentative()).isFalse();
    }
}
