package com.cars.inquiry;

import com.cars.car.Car;
import com.cars.car.CarRepository;
import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.notification.NotificationService;
import com.cars.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class InquiryService {

    private final InquiryRepository inquiryRepository;
    private final InquiryMessageRepository inquiryMessageRepository;
    private final CarRepository carRepository;
    private final NotificationService notificationService;
    private final com.cars.dealer.DealerAccessService dealerAccessService;

    @Transactional
    public Inquiry postAsBuyer(Long carId, String body, User buyer) {
        if (buyer == null) {
            throw ApiErrors.unauthorized(ErrorCode.AUTH_UNAUTHORIZED);
        }
        String text = requireBody(body);
        Car car = carRepository.findById(carId)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.CAR_NOT_FOUND, "id", carId));
        if (dealerAccessService.canWorkOn(car, buyer.getId())) {
            throw ApiErrors.forbidden(ErrorCode.INQUIRY_OWN_LISTING);
        }

        Inquiry existing = inquiryRepository.findByCarIdAndBuyerId(carId, buyer.getId()).orElse(null);
        Inquiry thread;
        if (existing == null) {
            thread = createThread(car, buyer, text);
        } else {
            appendMessage(existing, InquirySender.BUYER, text);
            thread = existing;
        }
        return reloadWithMessages(thread.getId());
    }

    @Transactional
    public Inquiry postMessage(Long inquiryId, String body, User user) {
        return postMessage(inquiryId, body, user, null);
    }

    @Transactional
    public Inquiry postMessage(Long inquiryId, String body, User user, String submissionKey) {
        if (user == null) {
            throw ApiErrors.unauthorized(ErrorCode.AUTH_UNAUTHORIZED);
        }
        if (submissionKey != null) {
            InquiryMessage existing = inquiryMessageRepository
                    .findByMobileSubmissionUserIdAndMobileSubmissionKey(user.getId(), submissionKey)
                    .orElse(null);
            if (existing != null) {
                return reloadWithMessages(existing.getInquiry().getId());
            }
        }
        String text = requireBody(body);
        Inquiry thread = inquiryRepository.findById(inquiryId)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.INQUIRY_NOT_FOUND, "id", inquiryId));

        InquirySender role = resolveSenderRole(thread, user);
        appendMessage(thread, role, text, user.getId(), submissionKey);
        return reloadWithMessages(thread.getId());
    }

    @Transactional(readOnly = true)
    public Optional<Inquiry> getThreadForBuyer(Long carId, User buyer) {
        if (buyer == null) {
            return Optional.empty();
        }
        carRepository.findById(carId)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.CAR_NOT_FOUND, "id", carId));
        return inquiryRepository.findByCarIdAndBuyerId(carId, buyer.getId())
                .map(inq -> reloadWithMessages(inq.getId()));
    }

    @Transactional(readOnly = true)
    public Inquiry getThreadForParticipant(Long inquiryId, User user) {
        if (user == null) {
            throw ApiErrors.unauthorized(ErrorCode.AUTH_UNAUTHORIZED);
        }
        Inquiry thread = reloadWithMessages(inquiryId);
        resolveSenderRole(thread, user); // auth check
        return thread;
    }

    /** Marks the caller's own half of the thread read — buyer and seller each track their own
     * unread state (`buyerRead` / `read`) independently, so either participant may call this
     * for their own side. Non-participants are forbidden. */
    @Transactional
    public Inquiry markAsRead(Long id, User user) {
        Inquiry inquiry = inquiryRepository.findById(id)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.INQUIRY_NOT_FOUND, "id", id));
        if (user == null) {
            throw ApiErrors.forbidden(ErrorCode.AUTH_FORBIDDEN);
        }
        boolean isBuyer = inquiry.getBuyer() != null && inquiry.getBuyer().getId().equals(user.getId());
        boolean isSeller = inquiry.getCar() != null && dealerAccessService.canWorkOn(inquiry.getCar(), user.getId());
        if (!isBuyer && !isSeller) {
            throw ApiErrors.forbidden(ErrorCode.AUTH_FORBIDDEN);
        }
        if (isSeller) {
            inquiry.setRead(true);
        }
        if (isBuyer) {
            inquiry.setBuyerRead(true);
        }
        inquiryRepository.save(inquiry);
        return reloadWithMessages(inquiry.getId());
    }

    public Page<Inquiry> getDealerInquiries(Long dealerId, Pageable pageable) {
        return inquiryRepository.findByCarDealerId(dealerId, pageable);
    }

    /** Incoming inquiries on a private seller's own (non-dealer) listings. */
    @Transactional(readOnly = true)
    public Page<Inquiry> getOwnerInquiries(Long ownerId, Pageable pageable) {
        return inquiryRepository.findByCarOwnerId(ownerId, pageable);
    }

    /** Unified inbox: everything the user sent as a buyer plus everything received on their
     * own (non-dealer) listings, in one chronological list. */
    @Transactional(readOnly = true)
    public Page<Inquiry> getMyInquiries(Long userId, Pageable pageable) {
        return inquiryRepository.findMyInquiries(userId, pageable);
    }

    /** A salon's inquiries at one stage of its own pipeline (mobile inbox filter). */
    @Transactional(readOnly = true)
    public Page<Inquiry> getDealerInquiriesByStatus(Long dealerId, InquiryDealerStatus status, Pageable pageable) {
        return inquiryRepository.findByCarDealerIdAndDealerStatus(dealerId, status, pageable);
    }

    @Transactional(readOnly = true)
    public Page<Inquiry> getMobileInquiries(Long userId, Pageable pageable) {
        return inquiryRepository.findMobileInquiries(userId, pageable);
    }

    public InquirySender viewerRole(Inquiry inquiry, User user) {
        return resolveSenderRole(inquiry, user);
    }

    @Transactional(readOnly = true)
    public long countAwaitingMyReply(Long userId) {
        return inquiryRepository.countAwaitingReplyByUserId(userId);
    }

    @Transactional(readOnly = true)
    public long countMobileUnread(Long userId) {
        return inquiryRepository.countMobileUnreadByUserId(userId);
    }

    @Transactional(readOnly = true)
    public Page<Inquiry> getBuyerInquiries(Long buyerId, Pageable pageable) {
        return inquiryRepository.findByBuyerId(buyerId, pageable);
    }

    public long countUnread(Long dealerId) {
        return inquiryRepository.countByCarDealerIdAndReadFalse(dealerId);
    }

    private Inquiry createThread(Car car, User buyer, String firstBody) {
        LocalDateTime now = LocalDateTime.now();
        Inquiry inquiry = Inquiry.builder()
                .message(firstBody)
                .contactName(buildContactName(buyer))
                .contactEmail(contactEmail(buyer))
                .contactPhone(buyer.getPhone())
                .car(car)
                .buyer(buyer)
                .read(false)
                .buyerRead(true)
                .lastMessageAt(now)
                .lastSender(InquirySender.BUYER)
                .build();

        Inquiry saved = inquiryRepository.save(inquiry);
        InquiryMessage msg = InquiryMessage.builder()
                .inquiry(saved)
                .sender(InquirySender.BUYER)
                .body(firstBody)
                .build();
        inquiryMessageRepository.save(msg);
        saved.getMessages().add(msg);

        notifySeller(car, saved.getId());
        return saved;
    }

    private void appendMessage(Inquiry thread, InquirySender sender, String text) {
        appendMessage(thread, sender, text, null, null);
    }

    private void appendMessage(
            Inquiry thread,
            InquirySender sender,
            String text,
            Long submissionUserId,
            String submissionKey
    ) {
        LocalDateTime now = LocalDateTime.now();
        InquiryMessage msg = InquiryMessage.builder()
                .inquiry(thread)
                .sender(sender)
                .body(text)
                .mobileSubmissionUserId(submissionKey == null ? null : submissionUserId)
                .mobileSubmissionKey(submissionKey)
                .sentByUserId(submissionUserId)
                .build();
        if (submissionKey == null) {
            inquiryMessageRepository.save(msg);
        } else {
            inquiryMessageRepository.saveAndFlush(msg);
        }

        thread.setMessage(text);
        thread.setLastMessageAt(now);
        thread.setLastSender(sender);
        // Each side's own unread flag: writing marks your own side read and the other
        // party's side unread — symmetric for buyer and seller.
        thread.setRead(sender == InquirySender.SELLER);
        thread.setBuyerRead(sender == InquirySender.BUYER);
        // The salon's first answer moves its own pipeline past "new" (only from NEW — a stage the
        // dealer set by hand is never overwritten by a message).
        if (sender == InquirySender.SELLER && thread.getDealerStatus() == InquiryDealerStatus.NEW) {
            thread.setDealerStatus(InquiryDealerStatus.CONTACTED);
            thread.setDealerStatusChangedAt(now);
        }
        inquiryRepository.save(thread);

        var car = thread.getCar();
        if (sender == InquirySender.BUYER) {
            notifySeller(car, thread.getId());
        } else if (thread.getBuyer() != null && car != null) {
            notificationService.inquiryReplied(
                    thread.getBuyer().getId(),
                    thread.getId(),
                    car.getMake() + " " + car.getModel(),
                    car.getSlug());
        }
    }

    private void notifySeller(Car car, Long inquiryId) {
        if (car == null) return;
        User seller = car.getSellerUser();
        if (seller != null) {
            notificationService.inquiryReceived(
                    seller.getId(),
                    inquiryId,
                    car.getMake() + " " + car.getModel());
        }
    }

    private Inquiry reloadWithMessages(Long id) {
        Inquiry inquiry = inquiryRepository.findById(id)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.INQUIRY_NOT_FOUND, "id", id));
        List<InquiryMessage> messages = inquiryMessageRepository
                .findByInquiryIdOrderByCreatedAtAscIdAsc(id);
        inquiry.getMessages().clear();
        inquiry.getMessages().addAll(messages);
        return inquiry;
    }

    private InquirySender resolveSenderRole(Inquiry thread, User user) {
        if (thread.getBuyer() != null && thread.getBuyer().getId().equals(user.getId())) {
            return InquirySender.BUYER;
        }
        if (thread.getCar() != null && dealerAccessService.canWorkOn(thread.getCar(), user.getId())) {
            return InquirySender.SELLER;
        }
        throw ApiErrors.forbidden(ErrorCode.AUTH_FORBIDDEN);
    }

    private static String requireBody(String body) {
        if (!StringUtils.hasText(body)) {
            throw ApiErrors.badRequest(ErrorCode.VALIDATION_REQUIRED);
        }
        return body.trim();
    }

    private static String contactEmail(User user) {
        if (StringUtils.hasText(user.getEmail())) {
            return user.getEmail().trim();
        }
        if (StringUtils.hasText(user.getPhone())) {
            return user.getPhone().trim() + "@otp.placeholder";
        }
        return "unknown@otp.placeholder";
    }

    private static String buildContactName(User user) {
        StringBuilder name = new StringBuilder();
        if (StringUtils.hasText(user.getFirstName())) {
            name.append(user.getFirstName().trim());
        }
        if (StringUtils.hasText(user.getLastName())) {
            if (!name.isEmpty()) name.append(' ');
            name.append(user.getLastName().trim());
        }
        if (!name.isEmpty()) {
            return name.toString();
        }
        if (StringUtils.hasText(user.getPhone())) {
            return user.getPhone().trim();
        }
        if (StringUtils.hasText(user.getEmail())) {
            return user.getEmail().trim();
        }
        return "Buyer";
    }
}
