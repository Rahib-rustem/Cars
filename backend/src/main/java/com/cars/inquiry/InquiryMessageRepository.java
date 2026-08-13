package com.cars.inquiry;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface InquiryMessageRepository extends JpaRepository<InquiryMessage, Long> {
    List<InquiryMessage> findByInquiryIdOrderByCreatedAtAscIdAsc(Long inquiryId);

    Optional<InquiryMessage> findByMobileSubmissionUserIdAndMobileSubmissionKey(
            Long userId,
            String submissionKey
    );
}
