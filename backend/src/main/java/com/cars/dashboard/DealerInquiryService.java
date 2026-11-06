package com.cars.dashboard;

import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.dealer.Dealer;
import com.cars.dealer.DealerService;
import com.cars.inquiry.Inquiry;
import com.cars.inquiry.InquiryDealerStatus;
import com.cars.inquiry.InquiryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

/**
 * The salon's side of its inquiries: pipeline status, private note, counts per status, quick-reply
 * templates. Another dealer's inquiry or template answers like a missing one (404).
 */
@Service
@RequiredArgsConstructor
public class DealerInquiryService {

    public static final int MAX_TEMPLATES = 20;

    private final DealerService dealerService;
    private final InquiryRepository inquiryRepository;
    private final DealerReplyTemplateRepository templateRepository;
    private final com.cars.dealer.DealerAccessService dealerAccessService;

    @Transactional
    public DashboardInquiryResponse update(Long userId, Long inquiryId, UpdateDealerInquiryRequest request) {
        Dealer dealer = dealerService.getDealerByUserId(userId);
        Inquiry inquiry = inquiryRepository.findById(inquiryId)
                .filter(i -> i.getCar() != null && i.getCar().getDealer() != null
                        && dealer.getId().equals(i.getCar().getDealer().getId()))
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.INQUIRY_NOT_FOUND, "id", inquiryId));
        if (request.dealerStatus() != null && request.dealerStatus() != inquiry.getDealerStatus()) {
            inquiry.setDealerStatus(request.dealerStatus());
            inquiry.setDealerStatusChangedAt(LocalDateTime.now());
        }
        if (request.dealerNote() != null) {
            inquiry.setDealerNote(request.dealerNote().isBlank() ? null : request.dealerNote().trim());
        }
        return DashboardInquiryResponse.from(inquiryRepository.save(inquiry));
    }

    /** Every status with its count (zeros included) — the filter tabs. */
    @Transactional(readOnly = true)
    public Map<InquiryDealerStatus, Long> statusCounts(Long userId) {
        Dealer dealer = dealerService.getDealerByUserId(userId);
        Map<InquiryDealerStatus, Long> out = new EnumMap<>(InquiryDealerStatus.class);
        for (InquiryDealerStatus s : InquiryDealerStatus.values()) {
            out.put(s, 0L);
        }
        for (Object[] row : inquiryRepository.countByDealerStatus(dealer.getId())) {
            out.put((InquiryDealerStatus) row[0], (Long) row[1]);
        }
        return out;
    }

    // ─── reply templates ────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<ReplyTemplateResponse> templates(Long userId) {
        Dealer dealer = dealerService.getDealerByUserId(userId);
        return templateRepository.findByDealerIdOrderBySortOrderAscIdAsc(dealer.getId()).stream()
                .map(ReplyTemplateResponse::from).toList();
    }

    @Transactional
    public ReplyTemplateResponse create(Long userId, ReplyTemplateRequest request) {
        Dealer dealer = dealerAccessService.require(userId, com.cars.dealer.DealerPermission.MANAGE);
        long count = templateRepository.countByDealerId(dealer.getId());
        if (count >= MAX_TEMPLATES) {
            throw ApiErrors.conflict(ErrorCode.REPLY_TEMPLATE_LIMIT_REACHED);
        }
        DealerReplyTemplate saved = templateRepository.save(DealerReplyTemplate.builder()
                .dealer(dealer)
                .title(request.title().trim())
                .body(request.body().trim())
                .sortOrder(request.sortOrder() != null ? request.sortOrder() : (int) count)
                .build());
        return ReplyTemplateResponse.from(saved);
    }

    @Transactional
    public ReplyTemplateResponse update(Long userId, Long id, ReplyTemplateRequest request) {
        DealerReplyTemplate t = owned(userId, id);
        t.setTitle(request.title().trim());
        t.setBody(request.body().trim());
        if (request.sortOrder() != null) {
            t.setSortOrder(request.sortOrder());
        }
        return ReplyTemplateResponse.from(templateRepository.save(t));
    }

    @Transactional
    public void delete(Long userId, Long id) {
        templateRepository.delete(owned(userId, id));
    }

    /** Editing or deleting a template is a manager's job (STAFF only uses them). */
    private DealerReplyTemplate owned(Long userId, Long id) {
        Dealer dealer = dealerAccessService.require(userId, com.cars.dealer.DealerPermission.MANAGE);
        return templateRepository.findByIdAndDealerId(id, dealer.getId())
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.REPLY_TEMPLATE_NOT_FOUND, "id", id));
    }
}
