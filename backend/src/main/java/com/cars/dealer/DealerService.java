package com.cars.dealer;

import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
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
