package com.cars.customs;

import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

/** With app.customs.enabled=false both endpoints say "switched off", never call the government. */
class CustomsDutyControllerDisabledTest {

    @Test
    void disabled_bothEndpointsAnswerDisabled() {
        CustomsDutyGovApiClient client = mock(CustomsDutyGovApiClient.class);
        CustomsDutyService service = new CustomsDutyService(client, false, new BigDecimal("1.7"), new BigDecimal("1.85"));
        CustomsDutyController controller = new CustomsDutyController(service, mock(CustomsCalculatorRateLimiter.class));
        CustomsDutyRequest req = new CustomsDutyRequest(com.cars.car.FuelType.GASOLINE, 2000, 2020,
                new BigDecimal("20000"), com.cars.car.PriceCurrency.USD, null);

        ApiException preview = assertThrows(ApiException.class, () -> controller.preview(req));
        ApiException calc = assertThrows(ApiException.class, () -> controller.calculate(req, new MockHttpServletRequest()));

        assertEquals(ErrorCode.CUSTOMS_CALCULATOR_DISABLED, preview.getErrorCode());
        assertEquals(ErrorCode.CUSTOMS_CALCULATOR_DISABLED, calc.getErrorCode());
        verify(client, never()).calculate(anyString(), anyInt(), anyString(), any(), any());
    }
}
