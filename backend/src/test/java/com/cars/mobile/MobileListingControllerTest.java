package com.cars.mobile;

import com.cars.ai.PriceOutlierService;
import com.cars.car.CarCondition;
import com.cars.car.CarResponse;
import com.cars.car.CarService;
import com.cars.car.CreateCarRequest;
import com.cars.car.PriceAssessmentRequest;
import com.cars.car.PriceCurrency;
import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import com.cars.report.ListingReportReason;
import com.cars.report.ListingReportService;
import com.cars.report.ReportListingRequest;
import com.cars.user.Role;
import com.cars.user.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class MobileListingControllerTest {

    private CarService carService;
    private MobileListingController controller;
    private MobileListingSubmissionService submissionService;
    private MobileListingPolicyService policyService;
    private ListingReportService listingReportService;
    private PriceOutlierService priceOutlierService;
    private com.cars.customs.CustomsDutyService customsDutyService;
    private com.cars.dashboard.DashboardService dashboardService;
    private User buyer;

    @BeforeEach
    void setUp() {
        carService = mock(CarService.class);
        submissionService = mock(MobileListingSubmissionService.class);
        policyService = mock(MobileListingPolicyService.class);
        listingReportService = mock(ListingReportService.class);
        priceOutlierService = mock(PriceOutlierService.class);
        customsDutyService = mock(com.cars.customs.CustomsDutyService.class);
        dashboardService = mock(com.cars.dashboard.DashboardService.class);
        controller = new MobileListingController(
                carService, submissionService, policyService, listingReportService, priceOutlierService,
                customsDutyService, dashboardService, mock(com.cars.dashboard.BulkListingService.class),
                mock(com.cars.dealer.DealerRepository.class));
        buyer = User.builder().id(42L).phone("+994501112233").role(Role.BUYER).build();
    }

    /** Web/mobile parity (2026-10-24): the app's price warning comes from the very same service call
     * as the web form's POST /api/cars/price-assessment — same request in, same answer out. */
    @Test
    void priceAssessmentReturnsTheWebServicesAnswerUnchanged() {
        var request = new PriceAssessmentRequest("Hyundai", "Palisade", 2022, CarCondition.USED,
                new java.math.BigDecimal("9000"), PriceCurrency.AZN, "Bakı", false, false, false);
        var answer = new PriceOutlierService.PriceOutlierAssessment(true, true, 12,
                new java.math.BigDecimal("75000"), new java.math.BigDecimal("60000"),
                new java.math.BigDecimal("90000"), PriceCurrency.AZN, false);
        when(priceOutlierService.assess(request)).thenReturn(answer);

        assertEquals(answer, controller.assessPrice(buyer, request).getBody());
        verify(priceOutlierService).assess(request);
    }

    @Test
    void priceAssessmentRequiresASignedInUser() {
        var request = new PriceAssessmentRequest("Hyundai", "Palisade", 2022, CarCondition.USED,
                java.math.BigDecimal.TEN, PriceCurrency.AZN, null, null, null, null);
        assertThrows(ApiException.class, () -> controller.assessPrice(null, request));
    }

    /** By-order form (2026-11-04): the app's live customs figure is the web form's estimate. */
    @Test
    void customsPreviewReturnsTheWebEstimateForADealer() {
        var request = new com.cars.customs.CustomsDutyRequest(com.cars.car.FuelType.GASOLINE, 2000, 2020,
                new java.math.BigDecimal("27000"), PriceCurrency.USD, com.cars.customs.CustomsOrigin.OTHER);
        var answer = new com.cars.customs.CustomsDutyEstimate(new java.math.BigDecimal("11000"),
                new java.math.BigDecimal("45900"), new java.math.BigDecimal("1.7"), java.util.List.of(),
                java.time.LocalDateTime.now(), true);
        when(customsDutyService.estimateOrFail(request)).thenReturn(answer);
        User dealer = User.builder().id(7L).role(Role.DEALER).build();

        assertEquals(answer, controller.customsPreview(dealer, request).getBody());
    }

    @Test
    void customsPreviewIsForDealersOnly() {
        var request = new com.cars.customs.CustomsDutyRequest(com.cars.car.FuelType.GASOLINE, 2000, 2020,
                java.math.BigDecimal.TEN, PriceCurrency.USD, null);
        ApiException forbidden = assertThrows(ApiException.class, () -> controller.customsPreview(buyer, request));
        assertEquals(ErrorCode.AUTH_FORBIDDEN, forbidden.getErrorCode());
        assertThrows(ApiException.class, () -> controller.customsPreview(null, request));
    }

    @Test
    void createUsesTheSharedValidatedCarServiceBoundary() {
        var request = new CreateCarRequest();
        var response = CarResponse.builder().id(99L).build();
        when(submissionService.create(request, buyer.getId(), "mobile-submit-key-0001"))
                .thenReturn(response);

        assertEquals(response, controller.createListing(
                buyer,
                "mobile-submit-key-0001",
                request
        ).getBody());
        verify(submissionService).create(request, buyer.getId(), "mobile-submit-key-0001");
    }

    @Test
    void updateKeepsOwnershipEnforcementInCarService() {
        var request = new CreateCarRequest();
        var response = CarResponse.builder().id(99L).build();
        when(carService.updateCar(99L, request, buyer.getId())).thenReturn(response);

        assertEquals(response, controller.updateListing(buyer, 99L, request).getBody());
        verify(carService).updateCar(99L, request, buyer.getId());
    }

    @Test
    void anonymousAuthoringIsRejected() {
        ApiException error = assertThrows(
                ApiException.class,
                () -> controller.createListing(null, "mobile-submit-key-0001", new CreateCarRequest())
        );
        assertEquals(ErrorCode.AUTH_UNAUTHORIZED, error.getErrorCode());
    }

    @Test
    void invalidIdempotencyKeyIsRejectedBeforeCreation() {
        ApiException error = assertThrows(
                ApiException.class,
                () -> controller.createListing(buyer, "short", new CreateCarRequest())
        );
        assertEquals(ErrorCode.VALIDATION_FAILED, error.getErrorCode());
    }

    @Test
    void ownerManagementDelegatesToSharedOwnershipBoundary() {
        var sold = CarResponse.builder().id(99L).build();
        when(carService.markAsSold(99L, buyer.getId())).thenReturn(sold);

        assertEquals(sold, controller.markSold(buyer, 99L).getBody());
        assertEquals(204, controller.deleteListing(buyer, 99L).getStatusCode().value());
        verify(carService).markAsSold(99L, buyer.getId());
        verify(carService).deleteCar(99L, buyer.getId(), false);
    }

    @Test
    void bumpDelegatesToSharedOwnershipAndCooldownBoundary() {
        var bumped = CarResponse.builder().id(99L).build();
        when(carService.bumpListing(99L, buyer.getId())).thenReturn(bumped);

        assertEquals(bumped, controller.bump(buyer, 99L).getBody());
        verify(carService).bumpListing(99L, buyer.getId());
    }

    @Test
    void policyRequiresAuthenticationAndDelegatesAuthenticatedUser() {
        var policy = new MobileListingPolicyResponse(
                MobileListingPolicyResponse.SellerType.PERSONAL,
                true,
                false,
                false,
                3,
                7,
                java.util.List.of()
        );
        when(policyService.getPolicy(buyer)).thenReturn(policy);

        assertEquals(policy, controller.policy(buyer).getBody());
        assertThrows(ApiException.class, () -> controller.policy(null));
    }

    @Test
    void reportDelegatesToTheSharedReportServiceForAnyListingNotJustTheCallersOwn() {
        var request = new ReportListingRequest();
        request.setReason(ListingReportReason.OTHER);
        request.setMessage("Saxta qiymət göstərilib");

        // 314L is a stranger's listing, not something `buyer` owns — reporting must still work.
        assertEquals(204, controller.report(314L, request, buyer).getStatusCode().value());
        verify(listingReportService).report(314L, ListingReportReason.OTHER, "Saxta qiymət göstərilib", buyer);
    }

    @Test
    void reportRequiresAuthentication() {
        var request = new ReportListingRequest();
        request.setReason(ListingReportReason.OTHER);
        request.setMessage("Saxta qiymət göstərilib");

        assertThrows(ApiException.class, () -> controller.report(314L, request, null));
    }

    @Test
    void hasReportedDelegatesToTheSharedReportService() {
        when(listingReportService.hasReported(314L, buyer.getId())).thenReturn(true);

        var response = controller.hasReported(314L, buyer);

        assertEquals(200, response.getStatusCode().value());
        assertTrue(response.getBody().reported());
    }

    @Test
    void hasReportedRequiresAuthentication() {
        assertThrows(ApiException.class, () -> controller.hasReported(314L, null));
    }
}
