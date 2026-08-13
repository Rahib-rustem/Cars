package com.cars.mobile;

import com.cars.dealer.Dealer;
import com.cars.dealer.DealerBusinessType;
import com.cars.dealer.DealerSalonService;
import com.cars.user.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MobileListingPolicyServiceTest {

    @Mock
    private DealerSalonService dealerSalonService;

    private MobileListingPolicyService service;

    @BeforeEach
    void setUp() {
        service = new MobileListingPolicyService(dealerSalonService);
        ReflectionTestUtils.setField(service, "orderListingsEnabled", true);
    }

    @Test
    void personalSellerUsesRegularListingPolicy() {
        var response = service.getPolicy(User.builder().id(1L).build());

        assertEquals(MobileListingPolicyResponse.SellerType.PERSONAL, response.sellerType());
        assertTrue(response.listingCreationAllowed());
        assertFalse(response.orderListingRequired());
        assertEquals(3, response.regularMinimumImages());
    }

    @Test
    void importerRequiresOrderListingAndApprovedMake() {
        User importer = businessUser(2L, DealerBusinessType.IMPORTER);
        when(dealerSalonService.getOrderEligibleMakes(2L)).thenReturn(List.of("Toyota"));

        var response = service.getPolicy(importer);

        assertEquals(MobileListingPolicyResponse.SellerType.IMPORTER, response.sellerType());
        assertTrue(response.listingCreationAllowed());
        assertTrue(response.orderListingRequired());
        assertEquals(List.of("Toyota"), response.eligibleOrderMakes());
        assertEquals(7, response.orderMinimumImages());
    }

    @Test
    void importerCannotCreateWhenOrderFeatureIsUnavailable() {
        ReflectionTestUtils.setField(service, "orderListingsEnabled", false);

        var response = service.getPolicy(businessUser(3L, DealerBusinessType.IMPORTER));

        assertFalse(response.listingCreationAllowed());
        assertFalse(response.orderListingsEnabled());
        assertTrue(response.orderListingRequired());
        assertTrue(response.eligibleOrderMakes().isEmpty());
    }

    private static User businessUser(Long id, DealerBusinessType type) {
        User user = User.builder().id(id).build();
        Dealer dealer = Dealer.builder().businessType(type).user(user).build();
        user.setDealer(dealer);
        return user;
    }
}
