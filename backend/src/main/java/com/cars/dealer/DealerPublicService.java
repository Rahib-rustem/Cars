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

    @Transactional(readOnly = true)
    public Page<DealerPublicResponse> getPublicDealers(String search, Pageable pageable) {
        String q = search != null && !search.isBlank() ? escapeLike(search.trim()) : null;
        Page<Dealer> page = dealerRepository.findActivePublic(q, pageable);
        // one count query for the page, not one per salon (before 2026-11-14)
        java.util.Map<Long, Long> counts = new java.util.HashMap<>();
        if (!page.isEmpty()) {
            carRepository.countByDealerIdsAndStatus(page.map(Dealer::getId).getContent(), CarStatus.ACTIVE)
                    .forEach(row -> counts.put((Long) row[0], (Long) row[1]));
        }
        return page.map(dealer -> toPublicResponse(dealer, false, counts.getOrDefault(dealer.getId(), 0L)));
    }

    @Transactional(readOnly = true)
    public DealerPublicResponse getPublicById(Long id) {
        Dealer dealer = dealerRepository.findById(id)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.DEALER_NOT_FOUND, "id", id));
        requireActive(dealer);
        return toPublicResponse(dealer, true, carRepository.countByDealerIdAndStatus(dealer.getId(), CarStatus.ACTIVE));
    }

    @Transactional(readOnly = true)
    public DealerPublicResponse getPublicBySlug(String slug) {
        Dealer dealer = dealerRepository.findBySlug(slug)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.DEALER_NOT_FOUND, "slug", slug));
        requireActive(dealer);
        return toPublicResponse(dealer, true, carRepository.countByDealerIdAndStatus(dealer.getId(), CarStatus.ACTIVE));
    }

    /** "%" and "_" are search text, not wildcards ("50%" used to match every salon). */
    private static String escapeLike(String raw) {
        return raw.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }

    /** Every dealer is public only after the profile is published (ACTIVE). */
    private void requireActive(Dealer dealer) {
        if (!dealer.isSalonActive()) {
            throw ApiErrors.notFound(ErrorCode.DEALER_NOT_FOUND, "id", dealer.getId());
        }
    }

    private DealerPublicResponse toPublicResponse(Dealer dealer, boolean detail, long activeCount) {
        List<String> covers = DealerSalonResponse.resolveCoverUrls(
                dealer.getCoverPhotoUrls(), dealer.getCoverPhotoUrl());

        return DealerPublicResponse.builder()
                .id(dealer.getId())
                .companyName(dealer.getCompanyName())
                .businessType(dealer.getBusinessType())
                .description(dealer.getDescription())
                .tagline(dealer.getTagline())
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
                // The admin trust flag. Before 2026-11-14 this was "the salon is published", so
                // a salon that published itself with a name and a phone read as verified.
                .verified(dealer.isVerified())
                .officialRepresentative(dealer.isOfficialRepresentative())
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
