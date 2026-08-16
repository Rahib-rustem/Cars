package com.cars.mobile;

import com.cars.dealer.DealerBusinessType;
import com.cars.dealer.ImporterApplicationService;
import com.cars.dealer.ImporterApplicationStatus;
import com.cars.dealer.dto.ImporterApplicationRequest;
import com.cars.dealer.dto.ImporterApplicationResponse;
import com.cars.user.Role;
import com.cars.user.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Same style as MobileAccountControllerTest — this controller is a thin mirror of
 * DealerController's importer-application endpoints under the mobile Bearer-token
 * namespace (see its class javadoc for why a separate mobile copy exists at all);
 * ImporterApplicationServiceTest already covers the actual business rules
 * (makes required for IMPORTER, resubmitting a PENDING application updates it in
 * place, etc.), so this only needs to prove the controller delegates correctly.
 */
class MobileDealerControllerTest {

    private ImporterApplicationService importerApplicationService;
    private MobileDealerController controller;
    private User user;

    @BeforeEach
    void setUp() {
        importerApplicationService = mock(ImporterApplicationService.class);
        controller = new MobileDealerController(importerApplicationService);
        user = User.builder().id(42L).phone("+994501112233").role(Role.BUYER).build();
    }

    @Test
    void getImporterApplication_returnsNoContentWhenNoneExists() {
        when(importerApplicationService.getForDealer(42L)).thenReturn(null);

        var response = controller.getImporterApplication(user);

        assertEquals(HttpStatus.NO_CONTENT, response.getStatusCode());
        assertNull(response.getBody());
    }

    @Test
    void getImporterApplication_returnsTheApplicantsMostRecentApplication() {
        var application = new ImporterApplicationResponse(
                1L, null, "Avtoline Motors", "1234567890", null, null, null, null, null,
                "Salon proqramına qoşulmaq istəyirik.", DealerBusinessType.SHOWROOM,
                List.of(), List.of("https://cdn/doc1.pdf"), ImporterApplicationStatus.PENDING,
                null, null, LocalDateTime.now(), "Rahib Rustemzade", "+994501112233", "rahib@example.com"
        );
        when(importerApplicationService.getForDealer(42L)).thenReturn(application);

        var response = controller.getImporterApplication(user);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(application, response.getBody());
    }

    @Test
    void submitImporterApplication_delegatesToServiceForThisUser() {
        var request = new ImporterApplicationRequest(
                "Rahib", "Rustemzade", "rahib@example.com", "Avtoline Motors", "1234567890",
                null, null, "Salon proqramına qoşulmaq istəyirik.", DealerBusinessType.IMPORTER,
                List.of("BMW", "Audi"), List.of("https://cdn/doc1.pdf")
        );
        var expected = new ImporterApplicationResponse(
                1L, null, "Avtoline Motors", "1234567890", null, null, null, null, null,
                request.notes(), DealerBusinessType.IMPORTER, request.makes(), request.documents(),
                ImporterApplicationStatus.PENDING, null, null, LocalDateTime.now(),
                "Rahib Rustemzade", "+994501112233", "rahib@example.com"
        );
        when(importerApplicationService.submit(42L, request)).thenReturn(expected);

        var response = controller.submitImporterApplication(request, user);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(expected, response.getBody());
        verify(importerApplicationService).submit(42L, request);
    }
}
