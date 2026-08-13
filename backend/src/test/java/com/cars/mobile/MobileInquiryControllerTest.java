package com.cars.mobile;

import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import com.cars.inquiry.Inquiry;
import com.cars.inquiry.InquiryResponse;
import com.cars.inquiry.InquirySender;
import com.cars.inquiry.InquiryService;
import com.cars.inquiry.SendInquiryRequest;
import com.cars.notification.WsTicketStore;
import com.cars.user.Role;
import com.cars.user.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class MobileInquiryControllerTest {

    private InquiryService inquiryService;
    private MobileInquirySubmissionService submissionService;
    private MobileInquiryController controller;
    private User seller;

    @BeforeEach
    void setUp() {
        inquiryService = mock(InquiryService.class);
        submissionService = mock(MobileInquirySubmissionService.class);
        controller = new MobileInquiryController(inquiryService, submissionService, mock(WsTicketStore.class));
        seller = User.builder().id(7L).phone("+994501112233").role(Role.BUYER).build();
    }

    @Test
    void sendUsesTheIdempotentSubmissionBoundary() {
        var request = new SendInquiryRequest();
        request.setMessage("Salam");
        Inquiry thread = Inquiry.builder().id(42L).build();
        when(submissionService.send(42L, "Salam", seller, "mobile-submit-key-0001")).thenReturn(thread);
        when(inquiryService.viewerRole(thread, seller)).thenReturn(InquirySender.SELLER);

        InquiryResponse body = controller.send(42L, "mobile-submit-key-0001", request, seller).getBody();

        assertEquals(thread.getId(), body.getId());
        verify(submissionService).send(42L, "Salam", seller, "mobile-submit-key-0001");
    }

    @Test
    void invalidIdempotencyKeyIsRejectedBeforeSending() {
        var request = new SendInquiryRequest();
        request.setMessage("Salam");

        ApiException error = assertThrows(
                ApiException.class,
                () -> controller.send(42L, "short", request, seller));

        assertEquals(ErrorCode.VALIDATION_FAILED, error.getErrorCode());
        verifyNoInteractions(submissionService);
    }
}
