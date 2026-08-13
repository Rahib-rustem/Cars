package com.cars.mobile;

import com.cars.car.CarResponse;
import com.cars.car.CarService;
import com.cars.car.CreateCarRequest;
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

class MobileListingControllerTest {

    private CarService carService;
    private MobileListingController controller;
    private User buyer;

    @BeforeEach
    void setUp() {
        carService = mock(CarService.class);
        controller = new MobileListingController(carService);
        buyer = User.builder().id(42L).phone("+994501112233").role(Role.BUYER).build();
    }

    @Test
    void createUsesTheSharedValidatedCarServiceBoundary() {
        var request = new CreateCarRequest();
        var response = CarResponse.builder().id(99L).build();
        when(carService.createCar(request, buyer.getId())).thenReturn(response);

        assertEquals(response, controller.createListing(buyer, request).getBody());
        verify(carService).createCar(request, buyer.getId());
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
                () -> controller.createListing(null, new CreateCarRequest())
        );
        assertEquals(ErrorCode.AUTH_UNAUTHORIZED, error.getErrorCode());
    }
}
