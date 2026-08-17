package com.cars.car;

import com.cars.ai.PriceOutlierService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Pins down CatalogSort#withBumpPriority actually being applied before the query reaches
 * CarService — a listing pushed to the top via CarService#bumpListing must outrank newer
 * never-bumped listings in both the public catalog search and a dealer's own storefront
 * grid, not just record a timestamp nothing reads (the bug this session's live testing
 * caught: bumping did nothing visible because neither query ever sorted by bumpedAt).
 */
class CarControllerTest {

    private CarService carService;
    private CarController controller;

    @BeforeEach
    void setUp() {
        carService = mock(CarService.class);
        controller = new CarController(carService, mock(PriceOutlierService.class), mock(ContactPhoneRevealService.class));
    }

    /** getCars() takes 32 filter params ahead of Pageable — stub/verify with a matching
     * count of any() so only the Pageable argument is meaningfully asserted. */
    private Page<CarResponse> stubGetCars(Pageable expectedPageable, Page<CarResponse> toReturn) {
        when(carService.getCars(
                any(), any(), any(), any(), any(), any(), any(), any(),
                any(), any(), any(), any(), any(), any(), any(), any(),
                any(), any(), any(), any(), any(), any(), any(), any(),
                any(), any(), any(), any(), any(), any(), any(), any(),
                argThatEquals(expectedPageable)
        )).thenReturn(toReturn);
        return toReturn;
    }

    private static Pageable argThatEquals(Pageable expected) {
        return org.mockito.ArgumentMatchers.argThat(actual -> expected.equals(actual));
    }

    private void callGetCars(Pageable pageable) {
        controller.getCars(
                null, null, null, null, null, null, null, null,
                null, null, null, null, null, null, null, null,
                null, null, null, null, null, null, null, null,
                null, null, null, null, null, null, null, null,
                pageable
        );
    }

    @Test
    void getCars_substitutesBumpAwareSort_whenRequestedSortIsPlainCreatedAtDesc() {
        Pageable requested = PageRequest.of(0, 12, Sort.by(Sort.Direction.DESC, "createdAt"));
        Pageable bumpAware = PageRequest.of(0, 12, CatalogSort.NEWEST);
        stubGetCars(bumpAware, new PageImpl<>(java.util.List.of()));

        callGetCars(requested);

        ArgumentCaptor<Pageable> captor = ArgumentCaptor.forClass(Pageable.class);
        verify(carService).getCars(
                any(), any(), any(), any(), any(), any(), any(), any(),
                any(), any(), any(), any(), any(), any(), any(), any(),
                any(), any(), any(), any(), any(), any(), any(), any(),
                any(), any(), any(), any(), any(), any(), any(), any(),
                captor.capture()
        );
        assertEquals(bumpAware, captor.getValue());
    }

    @Test
    void getCars_leavesAnExplicitPriceSortUntouched() {
        Pageable requested = PageRequest.of(0, 12, Sort.by(Sort.Direction.ASC, "price"));
        stubGetCars(requested, new PageImpl<>(java.util.List.of()));

        callGetCars(requested);

        ArgumentCaptor<Pageable> captor = ArgumentCaptor.forClass(Pageable.class);
        verify(carService).getCars(
                any(), any(), any(), any(), any(), any(), any(), any(),
                any(), any(), any(), any(), any(), any(), any(), any(),
                any(), any(), any(), any(), any(), any(), any(), any(),
                any(), any(), any(), any(), any(), any(), any(), any(),
                captor.capture()
        );
        assertEquals(requested, captor.getValue());
    }

    @Test
    void getDealerCars_substitutesBumpAwareSort_whenNoExplicitSortIsRequested() {
        Pageable requested = PageRequest.of(0, 12);
        Pageable bumpAware = PageRequest.of(0, 12, CatalogSort.NEWEST);
        var car = CarResponse.builder().id(1L).make("BMW").model("X5")
                .priceCurrency(PriceCurrency.AZN).price(BigDecimal.valueOf(45000)).build();
        when(carService.getDealerCars(7L, null, bumpAware))
                .thenReturn(new PageImpl<>(java.util.List.of(car), bumpAware, 1));

        var response = controller.getDealerCars(7L, null, requested);

        assertEquals(1, response.getBody().getContent().size());
        verify(carService).getDealerCars(7L, null, bumpAware);
    }
}
