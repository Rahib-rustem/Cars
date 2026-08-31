package com.cars.mobile;

import com.cars.dealer.Dealer;
import com.cars.dealer.DealerBusinessType;
import com.cars.user.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class MobileListingPolicyServiceTest {

    private MobileListingPolicyService service;

    @BeforeEach
    void setUp() {
        service = new MobileListingPolicyService();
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
    void nonSalonDealerDoesNotRequireOrderListing() {
        var response = service.getPolicy(businessUser(2L, DealerBusinessType.IMPORTER));

        assertEquals(MobileListingPolicyResponse.SellerType.IMPORTER, response.sellerType());
        assertTrue(response.listingCreationAllowed());
        assertFalse(response.orderListingRequired());
        assertTrue(response.eligibleOrderMakes().isEmpty());
        assertEquals(7, response.orderMinimumImages());
    }

    @Test
    void nonSalonDealerCanStillCreateWhenOrderFeatureIsUnavailable() {
        ReflectionTestUtils.setField(service, "orderListingsEnabled", false);

        var response = service.getPolicy(businessUser(3L, DealerBusinessType.IMPORTER));

        assertTrue(response.listingCreationAllowed());
        assertFalse(response.orderListingsEnabled());
        assertFalse(response.orderListingRequired());
        assertTrue(response.eligibleOrderMakes().isEmpty());
    }

    private static User businessUser(Long id, DealerBusinessType type) {
        User user = User.builder().id(id).build();
        Dealer dealer = Dealer.builder().businessType(type).user(user).build();
        user.setDealer(dealer);
        return user;
    }
}
