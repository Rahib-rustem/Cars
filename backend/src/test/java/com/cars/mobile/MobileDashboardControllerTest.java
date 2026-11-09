package com.cars.mobile;

import com.cars.car.CarResponse;
import com.cars.car.CarStatus;
import com.cars.car.MileageUnit;
import com.cars.car.PriceCurrency;
import com.cars.dashboard.DashboardInquiryResponse;
import com.cars.dashboard.DashboardService;
import com.cars.dashboard.DealerStatsResponse;
import com.cars.user.Role;
import com.cars.user.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/**
 * Same style as MobileSalonControllerTest — this controller is a thin mirror of
 * DashboardController's stats/listings/inquiries endpoints under the mobile
 * Bearer-token namespace. DashboardServiceTest already covers the KPI math and
 * query semantics, so this only needs to prove correct delegation and that
 * listings are mapped through the slim MobileDashboardListingResponse.
 */
class MobileDashboardControllerTest {

    private DashboardService dashboardService;
    private MobileDashboardController controller;
    private User user;

    @BeforeEach
    void setUp() {
        dashboardService = mock(DashboardService.class);
        controller = new MobileDashboardController(dashboardService, mock(com.cars.dashboard.DealerInquiryService.class));
        user = User.builder().id(3572L).phone("+994123612964").role(Role.DEALER).build();
    }

    @Test
    void stats_delegatesForTheAuthenticatedUser() {
        var expected = DealerStatsResponse.builder()
                .activeListings(3).pendingListings(0).totalViews(8).inquiriesThisMonth(0)
                .build();
        when(dashboardService.getStats(3572L, com.cars.dashboard.StatsPeriod.D30)).thenReturn(expected);

        var result = controller.stats(user, "30d");

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertEquals(expected, result.getBody());
    }

    @Test
    void listings_mapsEachCarResponseThroughTheSlimMobileDto() {
        var car = CarResponse.builder()
                .id(501L).make("Toyota").model("Camry").year(2026)
                .price(BigDecimal.valueOf(57500)).priceCurrency(PriceCurrency.AZN)
                .mileage(0).mileageUnit(MileageUnit.km)
                .status(CarStatus.ACTIVE)
                .primaryImageUrl("https://cdn/camry.jpg")
                .build();
        Pageable pageable = PageRequest.of(0, 5, Sort.by(Sort.Direction.DESC, "createdAt"));
        when(dashboardService.getMyListings(eq(3572L), isNull(), any()))
                .thenReturn(new PageImpl<>(List.of(car), pageable, 1));

        var result = controller.recentListings(user, pageable);

        assertEquals(HttpStatus.OK, result.getStatusCode());
        var body = result.getBody();
        assertEquals(1, body.getTotalElements());
        var mapped = body.getContent().get(0);
        assertEquals(501L, mapped.id());
        assertEquals("Toyota", mapped.make());
        assertEquals("Camry", mapped.model());
        assertEquals(CarStatus.ACTIVE, mapped.status());
        assertEquals("https://cdn/camry.jpg", mapped.primaryImageUrl());
    }

    @Test
    void inquiries_delegatesForTheAuthenticatedUser() {
        var inquiry = DashboardInquiryResponse.builder()
                .id(9L).message("Salam, hələ satılırmı?").contactName("Elvin")
                .read(false).carId(501L).carTitle("Toyota Camry 2026")
                .messages(List.of())
                .build();
        Pageable pageable = PageRequest.of(0, 3, Sort.by(Sort.Direction.DESC, "createdAt"));
        when(dashboardService.getMyInquiries(eq(3572L), isNull(), any()))
                .thenReturn(new PageImpl<>(List.of(inquiry), pageable, 1));

        var result = controller.recentInquiries(user, pageable);

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertEquals(List.of(inquiry), result.getBody().getContent());
    }
}
