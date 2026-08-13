package com.cars.mobile;

import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import com.cars.inquiry.Inquiry;
import com.cars.inquiry.InquiryMessage;
import com.cars.inquiry.InquiryMessageRepository;
import com.cars.inquiry.InquiryService;
import com.cars.user.Role;
import com.cars.user.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.transaction.support.TransactionCallback;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class MobileInquirySubmissionServiceTest {

    private InquiryService inquiryService;
    private InquiryMessageRepository inquiryMessageRepository;
    private MobileInquirySubmissionService submissionService;
    private User seller;

    @BeforeEach
    void setUp() {
        inquiryService = mock(InquiryService.class);
        inquiryMessageRepository = mock(InquiryMessageRepository.class);
        TransactionTemplate transactions = mock(TransactionTemplate.class);
        when(transactions.execute(any())).thenAnswer(invocation -> {
            TransactionCallback<Object> callback = invocation.getArgument(0);
            return callback.doInTransaction(null);
        });
        submissionService = new MobileInquirySubmissionService(
                inquiryService, inquiryMessageRepository, transactions);
        seller = User.builder().id(7L).phone("+994501112233").role(Role.BUYER).build();
    }

    @Test
    void delegatesToInquiryServiceOnTheHappyPath() {
        Inquiry expected = Inquiry.builder().id(99L).build();
        when(inquiryService.postMessage(1L, "Salam", seller, "key-0001")).thenReturn(expected);

        Inquiry result = submissionService.send(1L, "Salam", seller, "key-0001");

        assertEquals(expected, result);
    }

    @Test
    void recoversTheExistingThreadWhenTheUniqueConstraintFires() {
        when(inquiryService.postMessage(1L, "Salam", seller, "key-0001"))
                .thenThrow(new DataIntegrityViolationException("duplicate"));
        InquiryMessage existingMessage = InquiryMessage.builder()
                .inquiry(Inquiry.builder().id(42L).build())
                .build();
        when(inquiryMessageRepository.findByMobileSubmissionUserIdAndMobileSubmissionKey(7L, "key-0001"))
                .thenReturn(Optional.of(existingMessage));
        Inquiry reloaded = Inquiry.builder().id(42L).build();
        when(inquiryService.getThreadForParticipant(42L, seller)).thenReturn(reloaded);

        Inquiry result = submissionService.send(1L, "Salam", seller, "key-0001");

        assertEquals(reloaded, result);
    }

    @Test
    void rethrowsWhenTheConstraintFiresButNoMatchingRowIsFound() {
        DataIntegrityViolationException failure = new DataIntegrityViolationException("duplicate");
        when(inquiryService.postMessage(1L, "Salam", seller, "key-0001")).thenThrow(failure);
        when(inquiryMessageRepository.findByMobileSubmissionUserIdAndMobileSubmissionKey(7L, "key-0001"))
                .thenReturn(Optional.empty());

        assertThrows(
                DataIntegrityViolationException.class,
                () -> submissionService.send(1L, "Salam", seller, "key-0001"));
    }

    @Test
    void anonymousSubmissionIsRejectedWithoutTouchingInquiryService() {
        ApiException error = assertThrows(
                ApiException.class,
                () -> submissionService.send(1L, "Salam", null, "key-0001"));

        assertEquals(ErrorCode.AUTH_UNAUTHORIZED, error.getErrorCode());
        verifyNoInteractions(inquiryService);
    }
}
