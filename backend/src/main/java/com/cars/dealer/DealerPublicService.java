package com.cars.dealer;

import com.cars.car.CarRepository;
import com.cars.car.CarStatus;
import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.dealer.dto.DealerPublicResponse;
import com.cars.dealer.dto.DealerSalonResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class DealerPublicService {

    private final DealerRepository dealerRepository;
    private final CarRepository carRepository;
    private final DealerBrandAuthorizationRepository dealerBrandAuthorizationRepository;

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

    /** SHOWROOM needs a live salon (isSalonActive) — that's the whole public-page concept for
     * them. IMPORTER has no salon lifecycle at all; a verified importer's minimal profile page
     * (name + their listings, no address/hours/logo required) is gated on the generic
     * dealer.verified flag instead, set true on business application approval. */
    private void requireActive(Dealer dealer) {
        boolean visible = dealer.getBusinessType() == DealerBusinessType.IMPORTER
                ? dealer.isVerified()
                : dealer.isSalonActive();
        if (!visible) {
            throw ApiErrors.notFound(ErrorCode.DEALER_NOT_FOUND, "id", dealer.getId());
        }
    }

    private DealerPublicResponse toPublicResponse(Dealer dealer, boolean detail) {
        long activeCount = carRepository.countByDealerIdAndStatus(dealer.getId(), CarStatus.ACTIVE);
        List<String> covers = DealerSalonResponse.resolveCoverUrls(
                dealer.getCoverPhotoUrls(), dealer.getCoverPhotoUrl());

        return DealerPublicResponse.builder()
                .id(dealer.getId())
                .companyName(dealer.getCompanyName())
                .businessType(dealer.getBusinessType())
                .description(dealer.getDescription())
                .logoUrl(dealer.getLogoUrl())
                .coverPhotoUrl(covers.isEmpty() ? null : covers.get(0))
                .coverPhotoUrls(covers)
                .website(dealer.getWebsite())
                .address(dealer.getAddress())
                .city(dealer.getCity())
                .country(dealer.getCountry())
                // Optional extra salon number; fall back to the dealer's own account
                // (login) number so a public profile is never contactless.
                .phone(dealer.getPhone() != null && !dealer.getPhone().isBlank()
                        ? dealer.getPhone()
                        : (dealer.getUser() != null ? dealer.getUser().getPhone() : null))
                .whatsapp(dealer.getWhatsapp())
                .workingHours(dealer.getWorkingHours())
                .slug(dealer.getSlug())
                .verified(dealer.getBusinessType() == DealerBusinessType.IMPORTER
                        ? dealer.isVerified()
                        : dealer.isSalonActive())
                .officialRepresentative(detail && dealerBrandAuthorizationRepository
                        .existsByDealerIdAndAuthorizationTypeAndStatus(
                                dealer.getId(),
                                DealerBrandAuthorizationType.OFFICIAL_REPRESENTATIVE,
                                DealerBrandAuthorizationStatus.ACTIVE))
                .tier(dealer.getTier())
                .offersFinancing(Boolean.TRUE.equals(dealer.getOffersFinancing()))
                .offersTradeIn(Boolean.TRUE.equals(dealer.getOffersTradeIn()))
                .offersWarranty(Boolean.TRUE.equals(dealer.getOffersWarranty()))
                .offersTestDrive(Boolean.TRUE.equals(dealer.getOffersTestDrive()))
                .createdAt(dealer.getCreatedAt())
                .activeListingCount(activeCount)
                // Salon's own public email — never the dealer's personal account login email.
                .contactEmail(detail ? dealer.getEmail() : null)
                .build();
    }
}
