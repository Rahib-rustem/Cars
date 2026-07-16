package com.cars.dealer;

import com.cars.car.CarRepository;
import com.cars.car.CarStatus;
import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.dealer.dto.DealerPublicResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class DealerPublicService {

    private final DealerRepository dealerRepository;
    private final CarRepository carRepository;

    @Transactional(readOnly = true)
    public Page<DealerPublicResponse> getPublicDealers(String search, Pageable pageable) {
        String q = search != null ? search.trim() : null;
        return dealerRepository.findActivePublic(q, pageable)
                .map(dealer -> toPublicResponse(dealer, false));
    }

    @Transactional(readOnly = true)
    public DealerPublicResponse getPublicById(Long id) {
        Dealer dealer = dealerRepository.findById(id)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.DEALER_NOT_FOUND, "id", id));
        requireActive(dealer);
        return toPublicResponse(dealer, true);
    }

    @Transactional(readOnly = true)
    public DealerPublicResponse getPublicBySlug(String slug) {
        Dealer dealer = dealerRepository.findBySlug(slug)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.DEALER_NOT_FOUND, "slug", slug));
        requireActive(dealer);
        return toPublicResponse(dealer, true);
    }

    private void requireActive(Dealer dealer) {
        if (!dealer.isSalonActive()) {
            throw ApiErrors.notFound(ErrorCode.DEALER_NOT_FOUND, "id", dealer.getId());
        }
    }

    private DealerPublicResponse toPublicResponse(Dealer dealer, boolean includeContactEmail) {
        long activeCount = carRepository.countByDealerIdAndStatus(dealer.getId(), CarStatus.ACTIVE);

        return DealerPublicResponse.builder()
                .id(dealer.getId())
                .companyName(dealer.getCompanyName())
                .description(dealer.getDescription())
                .logoUrl(dealer.getLogoUrl())
                .coverPhotoUrl(dealer.getCoverPhotoUrl())
                .website(dealer.getWebsite())
                .address(dealer.getAddress())
                .city(dealer.getCity())
                .country(dealer.getCountry())
                .phone(dealer.getPhone())
                .whatsapp(dealer.getWhatsapp())
                .workingHours(dealer.getWorkingHours())
                .slug(dealer.getSlug())
                .verified(dealer.isSalonActive())
                .tier(dealer.getTier())
                .offersFinancing(Boolean.TRUE.equals(dealer.getOffersFinancing()))
                .offersTradeIn(Boolean.TRUE.equals(dealer.getOffersTradeIn()))
                .offersWarranty(Boolean.TRUE.equals(dealer.getOffersWarranty()))
                .offersTestDrive(Boolean.TRUE.equals(dealer.getOffersTestDrive()))
                .createdAt(dealer.getCreatedAt())
                .activeListingCount(activeCount)
                .contactEmail(includeContactEmail && dealer.getUser() != null
                        ? dealer.getUser().getEmail()
                        : null)
                .build();
    }
}
