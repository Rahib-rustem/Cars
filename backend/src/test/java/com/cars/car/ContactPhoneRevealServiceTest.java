package com.cars.car;

import com.cars.common.ApiException;
import com.cars.user.User;
import jakarta.servlet.http.HttpServletRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ContactPhoneRevealServiceTest {

    @Mock private CarService carService;
    @Mock private ContactRevealRateLimiter rateLimiter;
    @Mock private HttpServletRequest request;
    @Mock private User viewer;

    private ContactPhoneRevealService service;

    @BeforeEach
    void setUp() {
        service = new ContactPhoneRevealService(carService, rateLimiter);
        when(request.getRemoteAddr()).thenReturn("203.0.113.10");
    }

    @Test
    void reveal_returnsPhoneAndRecordsSuccessfulReveal() {
        when(carService.revealContactPhone(42L, viewer)).thenReturn("+994501234567");

        assertEquals("+994501234567", service.reveal(42L, viewer, request));

        verify(rateLimiter).recordReveal("203.0.113.10");
    }

    @Test
    void reveal_normalizesMissingPhoneToEmptyString() {
        when(carService.revealContactPhone(42L, viewer)).thenReturn(null);

        assertEquals("", service.reveal(42L, viewer, request));
        verify(rateLimiter).recordReveal("203.0.113.10");
    }

    @Test
    void reveal_rejectsBlockedIpWithoutReadingPhoneOrConsumingBudget() {
        when(rateLimiter.isBlocked("203.0.113.10")).thenReturn(true);

        assertThrows(ApiException.class, () -> service.reveal(42L, viewer, request));

        verify(carService, never()).revealContactPhone(42L, viewer);
        verify(rateLimiter, never()).recordReveal("203.0.113.10");
    }
}
