package com.cars.mobile;

import com.cars.car.CarResponse;
import com.cars.car.CarService;
import com.cars.car.PriceCurrency;
import com.cars.dealer.DealerBusinessType;
import com.cars.dealer.DealerPublicService;
import com.cars.dealer.ImporterApplicationService;
import com.cars.dealer.ImporterApplicationStatus;
import com.cars.dealer.dto.DealerPublicResponse;
import com.cars.dealer.dto.ImporterApplicationRequest;
import com.cars.dealer.dto.ImporterApplicationResponse;
import com.cars.user.Role;
import com.cars.user.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Same style as MobileAccountControllerTest — this controller is a thin mirror of
 * DealerController's importer-application endpoints under the mobile Bearer-token
 * namespace (see its class javadoc for why a separate mobile copy exists at all);
 * ImporterApplicationServiceTest already covers the actual business rules
 * (makes required for IMPORTER, resubmitting a PENDING application updates it in
 * place, etc.), so this only needs to prove the controller delegates correctly.
 */
class MobileDealerControllerTest {

    private ImporterApplicationService importerApplicationService;
    private DealerPublicService dealerPublicService;
    private CarService carService;
    private MobileDealerController controller;
    private User user;

    @BeforeEach
    void setUp() {
        importerApplicationService = mock(ImporterApplicationService.class);
        dealerPublicService = mock(DealerPublicService.class);
        carService = mock(CarService.class);
        controller = new MobileDealerController(importerApplicationService, dealerPublicService, carService);
        user = User.builder().id(42L).phone("+994501112233").role(Role.BUYER).build();
    }

    @Test
    void getImporterApplication_returnsNoContentWhenNoneExists() {
        when(importerApplicationService.getForDealer(42L)).thenReturn(null);

        var response = controller.getImporterApplication(user);

        assertEquals(HttpStatus.NO_CONTENT, response.getStatusCode());
        assertNull(response.getBody());
    }

    @Test
    void getImporterApplication_returnsTheApplicantsMostRecentApplication() {
        var application = new ImporterApplicationResponse(
                1L, null, "Avtoline Motors", "1234567890", null, null, null, null, null,
                "Salon proqramına qoşulmaq istəyirik.", DealerBusinessType.SHOWROOM,
                List.of(), false, true, List.of(), ImporterApplicationStatus.PENDING,
                null, null, LocalDateTime.now(), "Rahib Rustemzade", "+994501112233", "rahib@example.com",
                "+994501112233"
        );
        when(importerApplicationService.getForDealer(42L)).thenReturn(application);

        var response = controller.getImporterApplication(user);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(application, response.getBody());
    }

    @Test
    void submitImporterApplication_delegatesToServiceForThisUser() {
        var request = new ImporterApplicationRequest(
                "Rahib", "Rustemzade", "rahib@example.com", "Avtoline Motors", "1234567890",
                null, null, "Salon proqramına qoşulmaq istəyirik.", DealerBusinessType.SHOWROOM,
                List.of("BMW", "Audi"), List.of(), null, true, "+994501112233"
        );
        var expected = new ImporterApplicationResponse(
                1L, null, "Avtoline Motors", "1234567890", null, null, null, null, null,
                request.notes(), DealerBusinessType.SHOWROOM, request.makes(), false, true, request.documents(),
                ImporterApplicationStatus.PENDING, null, null, LocalDateTime.now(),
                "Rahib Rustemzade", "+994501112233", "rahib@example.com", request.whatsapp()
        );
        when(importerApplicationService.submit(42L, request)).thenReturn(expected);

        var response = controller.submitImporterApplication(request, user);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(expected, response.getBody());
        verify(importerApplicationService).submit(42L, request);
    }

    @Test
    void getProfile_mapsThePublicServiceResultForTheRequestedSlug() {
        var dealer = DealerPublicResponse.builder()
                .id(7L)
                .companyName("Avtoline Motors MMC")
                .businessType(DealerBusinessType.SHOWROOM)
                .logoUrl("https://cdn/logo.png")
                .address("Nizami r., Əlişir Nəvai küç., 6")
                .city("Bakı")
                .slug("avtoline-motors")
                .verified(true)
                .officialRepresentative(true)
                .activeListingCount(8L)
                .build();
        when(dealerPublicService.getPublicBySlug("avtoline-motors")).thenReturn(dealer);

        var response = controller.getProfile("avtoline-motors");

        assertEquals(HttpStatus.OK, response.getStatusCode());
        var body = response.getBody();
        assertEquals("Avtoline Motors MMC", body.companyName());
        assertEquals("SHOWROOM", body.businessType());
        assertEquals("avtoline-motors", body.slug());
        assertTrue(body.verified());
        assertTrue(body.officialRepresentative());
        assertEquals(8L, body.activeListingCount());
    }

    @Test
    void getDealers_delegatesSearchAndPagingToThePublicServiceAndMapsThePage() {
        var dealer = DealerPublicResponse.builder()
                .id(7L)
                .companyName("Avtoline Motors MMC")
                .businessType(DealerBusinessType.SHOWROOM)
                .logoUrl("https://cdn/logo.png")
                .address("Nizami r., Əlişir Nəvai küç., 6")
                .city("Bakı")
                .slug("avtoline-motors")
                .verified(true)
                .activeListingCount(8L)
                .build();
        var pageable = PageRequest.of(0, 12);
        var page = new PageImpl<>(List.of(dealer), pageable, 1);
        when(dealerPublicService.getPublicDealers("avtoline", pageable)).thenReturn(page);

        var response = controller.getDealers("avtoline", pageable);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        var body = response.getBody();
        assertEquals(1, body.items().size());
        assertEquals("Avtoline Motors MMC", body.items().getFirst().companyName());
        assertEquals(1, body.totalItems());
        assertEquals(0, body.page());
    }

    @Test
    void getDealerListings_delegatesToCarServiceAndMapsThePage() {
        var car = CarResponse.builder()
                .id(99L)
                .make("Toyota")
                .model("Camry")
                .priceCurrency(PriceCurrency.AZN)
                .price(BigDecimal.valueOf(25000))
                .build();
        var bumpAwarePageable = PageRequest.of(0, 12, com.cars.car.CatalogSort.NEWEST);
        var page = new PageImpl<>(List.of(car), bumpAwarePageable, 1);
        when(carService.getDealerCars(7L, null, bumpAwarePageable)).thenReturn(page);

        var response = controller.getDealerListings(7L, PageRequest.of(0, 12));

        assertEquals(HttpStatus.OK, response.getStatusCode());
        var body = response.getBody();
        assertEquals(1, body.items().size());
        assertEquals("Toyota", body.items().getFirst().make());
        assertEquals(1, body.totalItems());
    }

    @Test
    void getDealerListings_substitutesBumpAwareSort_soABumpedListingOutranksACreatedAtOnlySort() {
        var car = CarResponse.builder().id(1L).make("BMW").model("X5")
                .priceCurrency(PriceCurrency.AZN).price(BigDecimal.valueOf(45000)).build();
        var requested = PageRequest.of(0, 12, org.springframework.data.domain.Sort.by(
                org.springframework.data.domain.Sort.Direction.DESC, "createdAt"));
        var bumpAware = PageRequest.of(0, 12, com.cars.car.CatalogSort.NEWEST);
        when(carService.getDealerCars(7L, null, bumpAware))
                .thenReturn(new PageImpl<>(List.of(car), bumpAware, 1));

        controller.getDealerListings(7L, requested);

        verify(carService).getDealerCars(7L, null, bumpAware);
    }
}
