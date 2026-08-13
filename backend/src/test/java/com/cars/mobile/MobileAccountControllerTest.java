package com.cars.mobile;

import com.cars.account.AccountService;
import com.cars.account.dto.AccountProfileUpdateRequest;
import com.cars.account.dto.AccountSummaryResponse;
import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import com.cars.user.Role;
import com.cars.user.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class MobileAccountControllerTest {

    private AccountService accountService;
    private MobileAccountController controller;
    private User user;

    @BeforeEach
    void setUp() {
        accountService = mock(AccountService.class);
        controller = new MobileAccountController(accountService);
        user = User.builder().id(42L).phone("+994501112233").role(Role.BUYER).build();
    }

    @Test
    void profileDelegatesToSharedAccountService() {
        var summary = AccountSummaryResponse.builder().userId(42L).phone(user.getPhone()).build();
        when(accountService.getSummary(user)).thenReturn(summary);

        assertEquals(summary, controller.profile(user).getBody());
        verify(accountService).getSummary(user);
    }

    @Test
    void updateDelegatesToSharedValidationBoundary() {
        var request = new AccountProfileUpdateRequest();
        request.setFirstName("Aylin");
        var summary = AccountSummaryResponse.builder().userId(42L).firstName("Aylin").build();
        when(accountService.updateProfile(user, request)).thenReturn(summary);

        assertEquals(summary, controller.updateProfile(user, request).getBody());
        verify(accountService).updateProfile(user, request);
    }

    @Test
    void anonymousPrincipalIsRejected() {
        ApiException error = assertThrows(ApiException.class, () -> controller.profile(null));
        assertEquals(ErrorCode.AUTH_UNAUTHORIZED, error.getErrorCode());
    }
}
