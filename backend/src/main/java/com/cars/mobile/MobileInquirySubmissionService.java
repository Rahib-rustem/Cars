package com.cars.mobile;

import com.cars.inquiry.Inquiry;
import com.cars.inquiry.InquiryMessageRepository;
import com.cars.inquiry.InquiryService;
import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

@Service
@RequiredArgsConstructor
public class MobileInquirySubmissionService {

    private final InquiryService inquiryService;
    private final InquiryMessageRepository inquiryMessageRepository;
    private final TransactionTemplate transactions;

    public Inquiry send(Long inquiryId, String body, User user, String submissionKey) {
        if (user == null) {
            throw ApiErrors.unauthorized(ErrorCode.AUTH_UNAUTHORIZED);
        }
        try {
            return transactions.execute(status ->
                    inquiryService.postMessage(inquiryId, body, user, submissionKey));
        } catch (DataIntegrityViolationException duplicate) {
            Inquiry existing = transactions.execute(status -> inquiryMessageRepository
                    .findByMobileSubmissionUserIdAndMobileSubmissionKey(user.getId(), submissionKey)
                    .map(message -> inquiryService.getThreadForParticipant(message.getInquiry().getId(), user))
                    .orElse(null));
            if (existing != null) {
                return existing;
            }
            throw duplicate;
        }
    }
}
