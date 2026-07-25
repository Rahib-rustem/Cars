package com.cars.dealer;

import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.common.SlugService;
import com.cars.dealer.dto.DealerProfileUpdateRequest;
import com.cars.dealer.dto.DealerVerificationSubmitRequest;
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
    private final DealerSalonService dealerSalonService;

    public Dealer getDealerByUserId(Long userId) {
        return dealerRepository.findByUserId(userId)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.DEALER_NOT_FOUND, "userId", userId));
    }

    public Dealer getDealerById(Long id) {
        return dealerRepository.findById(id)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.DEALER_NOT_FOUND, "id", id));
    }

    public Dealer getDealerBySlug(String slug) {
        return dealerRepository.findBySlug(slug)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.DEALER_NOT_FOUND, "slug", slug));
    }

    @Transactional
    public Dealer updateProfile(Long userId, DealerProfileUpdateRequest request) {
        // Public-facing fields go through salon moderation (draft / pending change)
        com.cars.dealer.dto.SalonProfileRequest salonReq = new com.cars.dealer.dto.SalonProfileRequest();
        salonReq.setDescription(request.getDescription());
        salonReq.setWebsite(request.getWebsite());
        salonReq.setAddress(request.getAddress());
        salonReq.setCity(request.getCity());
        salonReq.setPhone(request.getPhone());
        salonReq.setWhatsapp(request.getWhatsapp());
        salonReq.setWorkingHours(request.getWorkingHours());
        salonReq.setOffersFinancing(request.getOffersFinancing());
        salonReq.setOffersTradeIn(request.getOffersTradeIn());
        salonReq.setOffersWarranty(request.getOffersWarranty());
        salonReq.setOffersTestDrive(request.getOffersTestDrive());
        dealerSalonService.saveDraft(userId, salonReq);
        return getDealerByUserId(userId);
    }

    @Transactional
    public void generateSlugIfMissing(Long dealerId) {
        Dealer dealer = getDealerById(dealerId);
        if (dealer.getSlug() == null) {
            dealer.setSlug(slugService.generateDealerSlug(dealer.getCompanyName(), dealer.getId()));
            dealerRepository.save(dealer);
        }
    }

    @Transactional
    public DealerVerificationRequest submitVerificationRequest(Long userId, DealerVerificationSubmitRequest request) {
        Dealer dealer = getDealerByUserId(userId);

        if (dealer.isVerified()) {
            throw ApiErrors.conflict(ErrorCode.DEALER_ALREADY_VERIFIED);
        }
        if (verificationRepository.existsByDealerIdAndStatus(dealer.getId(), "PENDING")) {
            throw ApiErrors.conflict(ErrorCode.DEALER_VERIFICATION_PENDING);
        }

        // Keep profile address in sync when dealer applies for Salon
        if (dealer.getAddress() == null || dealer.getAddress().isBlank()) {
            dealer.setAddress(request.getShowroomAddress());
            dealerRepository.save(dealer);
        }
        generateSlugIfMissing(dealer.getId());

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
                .findFirstByDealerIdOrderByCreatedAtDesc(dealer.getId())
                .orElse(null);
    }
}
