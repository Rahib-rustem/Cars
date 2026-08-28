package com.cars.mobile;

import com.cars.dealer.Dealer;
import com.cars.dealer.DealerBusinessType;
import com.cars.user.User;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class MobileListingPolicyService {

    private static final int REGULAR_MINIMUM_IMAGES = 3;
    private static final int ORDER_MINIMUM_IMAGES = 7;

    @Value("${app.product.order-listings-enabled:false}")
    private boolean orderListingsEnabled;

    public MobileListingPolicyResponse getPolicy(User user) {
        Dealer dealer = user.getDealer();
        if (dealer == null) {
            return response(null, true, false, List.of());
        }

        DealerBusinessType businessType = dealer.getBusinessType();
        boolean orderRequired = businessType == DealerBusinessType.IMPORTER;
        boolean creationAllowed = !orderRequired || orderListingsEnabled;
        // Sifarişlə is a per-listing dealer choice, not a per-make admin grant.
        return response(businessType, creationAllowed, orderRequired, List.of());
    }

    private MobileListingPolicyResponse response(
            DealerBusinessType businessType,
            boolean creationAllowed,
            boolean orderRequired,
            List<String> eligibleMakes
    ) {
        return new MobileListingPolicyResponse(
                MobileListingPolicyResponse.sellerType(businessType),
                creationAllowed,
                orderListingsEnabled,
                orderRequired,
                REGULAR_MINIMUM_IMAGES,
                ORDER_MINIMUM_IMAGES,
                List.copyOf(eligibleMakes)
        );
    }
}
