package com.cars.mobile;

import com.cars.dealer.DealerBusinessType;
import com.cars.dealer.DealerSalonService;
import com.cars.dealer.DealerTier;
import com.cars.dealer.ProfileChangeStatus;
import com.cars.dealer.SalonProfileData;
import com.cars.dealer.SalonStatus;
import com.cars.dealer.dto.DealerSalonResponse;
import com.cars.dealer.dto.SalonProfileRequest;
import com.cars.user.Role;
import com.cars.user.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Same style as MobileDealerControllerTest — this controller is a thin mirror of
 * DealerController's /me/salon* endpoints under the mobile Bearer-token namespace.
 * DealerSalonServiceTest already covers the actual state machine (draft/submit
 * completeness gating, activate/deactivate preconditions, etc.), so this only needs
 * to prove the controller delegates to the service for the authenticated user.
 */
class MobileSalonControllerTest {

    private DealerSalonService dealerSalonService;
    private MobileSalonController controller;
    private User user;

    @BeforeEach
    void setUp() {
        dealerSalonService = mock(DealerSalonService.class);
        controller = new MobileSalonController(dealerSalonService);
        user = User.builder().id(3572L).phone("+994123612964").role(Role.DEALER).build();
    }

    private DealerSalonResponse response(SalonStatus status) {
        return DealerSalonResponse.builder()
                .dealerId(169L)
                .salonStatus(status)
                .profileChangeStatus(ProfileChangeStatus.NONE)
                .verified(true)
                .tier(DealerTier.TIER_2)
                .businessType(DealerBusinessType.SHOWROOM)
                .slug("berlin-avto-test")
                .published(SalonProfileData.builder().companyName("Berlin Avto Test").build())
                .canActivate(status == SalonStatus.READY)
                .canDeactivate(status == SalonStatus.ACTIVE)
                .canSubmit(true)
                .canEdit(true)
                .build();
    }

    @Test
    void getSalon_delegatesForTheAuthenticatedUser() {
        var expected = response(SalonStatus.ACTIVE);
        when(dealerSalonService.getSalon(3572L)).thenReturn(expected);

        var result = controller.getSalon(user);

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertEquals(expected, result.getBody());
    }

    @Test
    void saveDraft_delegatesToServiceForThisUser() {
        var request = new SalonProfileRequest();
        request.setCompanyName("Berlin Avto Test");
        var expected = response(SalonStatus.DRAFT);
        when(dealerSalonService.saveDraft(3572L, request)).thenReturn(expected);

        var result = controller.saveDraft(request, user);

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertEquals(expected, result.getBody());
        verify(dealerSalonService).saveDraft(3572L, request);
    }

    @Test
    void submit_delegatesToServiceForThisUser() {
        var request = new SalonProfileRequest();
        request.setCompanyName("Berlin Avto Test");
        request.setAddresses(List.of("Baku"));
        var expected = response(SalonStatus.PENDING_REVIEW);
        when(dealerSalonService.submit(3572L, request)).thenReturn(expected);

        var result = controller.submit(request, user);

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertEquals(expected, result.getBody());
        verify(dealerSalonService).submit(3572L, request);
    }

    @Test
    void activate_delegatesForTheAuthenticatedUser() {
        var expected = response(SalonStatus.ACTIVE);
        when(dealerSalonService.activate(3572L)).thenReturn(expected);

        var result = controller.activate(user);

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertEquals(expected, result.getBody());
    }

    @Test
    void deactivate_delegatesForTheAuthenticatedUser() {
        var expected = response(SalonStatus.READY);
        when(dealerSalonService.deactivate(3572L)).thenReturn(expected);

        var result = controller.deactivate(user);

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertEquals(expected, result.getBody());
    }
}
