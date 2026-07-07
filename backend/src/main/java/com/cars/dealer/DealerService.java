package com.cars.dealer;

import com.cars.common.SlugService;
import com.cars.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class DealerService {

    private final DealerRepository dealerRepository;
    private final DealerVerificationRepository verificationRepository;
    private final SlugService slugService;

    // ─────────────────────────────────────────────
    // Profile
    // ─────────────────────────────────────────────

    public Dealer getDealerByUserId(Long userId) {
        return dealerRepository.findByUserId(userId)
                .orElseThrow(() -> new IllegalArgumentException("Dealer not found for user: " + userId));
    }

    public Dealer getDealerById(Long id) {
        return dealerRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Dealer not found: " + id));
    }

    public Dealer getDealerBySlug(String slug) {
        return dealerRepository.findBySlug(slug)
                .orElseThrow(() -> new IllegalArgumentException("Dealer not found: " + slug));
    }

    @Transactional
    public Dealer updateProfile(Long userId, DealerProfileUpdateRequest request) {
        Dealer dealer = getDealerByUserId(userId);
        dealer.setDescription(request.getDescription());
        dealer.setWebsite(request.getWebsite());
        dealer.setAddress(request.getAddress());
        dealer.setCity(request.getCity());
        dealer.setPhone(request.getPhone());
        dealer.setWhatsapp(request.getWhatsapp());
        dealer.setWorkingHours(request.getWorkingHours());
        dealer.setOffersFinancing(request.getOffersFinancing());
        dealer.setOffersTradeIn(request.getOffersTradeIn());
        dealer.setOffersWarranty(request.getOffersWarranty());
        dealer.setOffersTestDrive(request.getOffersTestDrive());
        return dealerRepository.save(dealer);
    }

    // ─────────────────────────────────────────────
    // Slug — called after dealer registration
    // ─────────────────────────────────────────────

    @Transactional
    public void generateSlugIfMissing(Long dealerId) {
        Dealer dealer = getDealerById(dealerId);
        if (dealer.getSlug() == null) {
            dealer.setSlug(slugService.generateDealerSlug(dealer.getCompanyName(), dealer.getId()));
            dealerRepository.save(dealer);
        }
    }

    // ─────────────────────────────────────────────
    // Verification request (self-service from dashboard)
    // ─────────────────────────────────────────────

    @Transactional
    public DealerVerificationRequest submitVerificationRequest(Long userId, DealerVerificationSubmitRequest request) {
        Dealer dealer = getDealerByUserId(userId);

        if (dealer.isVerified()) {
            throw new IllegalStateException("Dealer is already verified");
        }
        if (verificationRepository.existsByDealerIdAndStatus(dealer.getId(), "PENDING")) {
            throw new IllegalStateException("A verification request is already pending");
        }

        DealerVerificationRequest verReq = DealerVerificationRequest.builder()
                .dealer(dealer)
                .showroomAddress(request.getShowroomAddress())
                .businessRegNo(request.getBusinessRegNo())
                .taxId(request.getTaxId())
                .documents(request.getDocuments())
                .build();

        return verificationRepository.save(verReq);
    }

    public DealerVerificationRequest getVerificationStatus(Long userId) {
        Dealer dealer = getDealerByUserId(userId);
        return verificationRepository
                .findFirstByDealerIdAndStatusOrderByCreatedAtDesc(dealer.getId(), "PENDING")
                .orElse(null);
    }
}
