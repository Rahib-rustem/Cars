package com.cars.car;

import com.cars.auth.RefreshTokenService;
import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import com.cars.common.ratelimit.RateLimitStore;
import com.cars.dealer.Dealer;
import com.cars.dealer.SalonStatus;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.startsWith;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/** 2026-11-05: an active salon gets its own volume quota (bulk import); everyone else keeps 5/10/5. */
class ListingAbuseGuardSalonQuotaTest {

    private RateLimitStore store;
    private CarRepository cars;
    private ListingAbuseGuard guard;
    private com.cars.dealer.DealerRepository dealers;

    @BeforeEach
    void setUp() {
        store = mock(RateLimitStore.class);
        cars = mock(CarRepository.class);
        dealers = mock(com.cars.dealer.DealerRepository.class);
        guard = new ListingAbuseGuard(store, cars, mock(UserRepository.class), mock(RefreshTokenService.class), dealers);
        ReflectionTestUtils.setField(guard, "maxPerHour", 5);
        ReflectionTestUtils.setField(guard, "maxPerDay", 10);
        ReflectionTestUtils.setField(guard, "maxPending", 5);
        ReflectionTestUtils.setField(guard, "salonMaxPerHour", 50);
        ReflectionTestUtils.setField(guard, "salonMaxPerDay", 200);
        ReflectionTestUtils.setField(guard, "salonMaxPending", 50);
    }

    private User seller(SalonStatus salon) {
        User user = User.builder().id(7L).role(salon == null ? Role.BUYER : Role.DEALER).enabled(true).build();
        when(dealers.findByUserId(7L)).thenReturn(salon == null
                ? java.util.Optional.empty()
                : java.util.Optional.of(Dealer.builder().id(70L).salonStatus(salon).build()));
        return user;
    }

    private void usage(long hour, long day, long pending) {
        when(store.getCount(startsWith("rl:listing-create-h:"), any())).thenReturn(hour);
        when(store.getCount(startsWith("rl:listing-create-d:"), any())).thenReturn(day);
        when(cars.countPendingBySellerUserId(anyLong())).thenReturn(pending);
    }

    @Test
    void activeSalon_sixthListingInAnHour_isFine_fiftiethIsNot() {
        usage(6, 6, 6);
        assertDoesNotThrow(() -> guard.assertCanPublishDraft(seller(SalonStatus.ACTIVE)));

        usage(50, 50, 0);
        ApiException ex = assertThrows(ApiException.class, () -> guard.assertCanPublishDraft(seller(SalonStatus.ACTIVE)));
        assertEquals(ErrorCode.LISTING_CREATE_RATE_LIMIT, ex.getErrorCode());
    }

    @Test
    void activeSalon_pendingCapIsFifty() {
        usage(0, 0, 50);
        ApiException ex = assertThrows(ApiException.class, () -> guard.assertCanPublishDraft(seller(SalonStatus.ACTIVE)));
        assertEquals(ErrorCode.LISTING_PENDING_LIMIT, ex.getErrorCode());
    }

    @Test
    void privateSeller_andSalonNotYetLive_keepTheOldQuota() {
        usage(5, 5, 0);
        assertThrows(ApiException.class, () -> guard.assertCanPublishDraft(seller(null)));
        assertThrows(ApiException.class, () -> guard.assertCanPublishDraft(seller(SalonStatus.PENDING_REVIEW)));

        usage(0, 0, 5);
        ApiException ex = assertThrows(ApiException.class, () -> guard.assertCanPublishDraft(seller(null)));
        assertEquals(ErrorCode.LISTING_PENDING_LIMIT, ex.getErrorCode());
    }

    @Test
    void disabledSeller_isRefusedBeforeAnyQuota() {
        User user = seller(SalonStatus.ACTIVE);
        user.setDisabled(true);
        ApiException ex = assertThrows(ApiException.class, () -> guard.assertCanPublishDraft(user));
        assertEquals(ErrorCode.AUTH_ACCOUNT_DISABLED, ex.getErrorCode());
    }
}
