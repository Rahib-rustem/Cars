package com.cars.dealer;

import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.common.SlugService;
import com.cars.dealer.dto.ImporterApplicationRequest;
import com.cars.dealer.dto.ImporterApplicationResponse;
import com.cars.user.User;
import com.cars.user.UserRepository;
import com.cars.user.Role;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ImporterApplicationService {
    private final DealerRepository dealerRepository;
    private final ImporterApplicationRepository importerApplicationRepository;
    private final DealerBrandAuthorizationRepository authorizationRepository;
    private final UserRepository userRepository;
    private final SlugService slugService;

    @Transactional(readOnly = true)
    public ImporterApplicationResponse getForDealer(Long userId) {
        return importerApplicationRepository.findFirstByUserIdOrderByCreatedAtDesc(userId)
                .map(ImporterApplicationResponse::from)
                .orElse(null);
    }

    @Transactional
    public ImporterApplicationResponse submit(Long userId, ImporterApplicationRequest request) {
        User user = requireUser(userId);
        DealerBusinessType businessType = request.businessType() != null
                ? request.businessType()
                : DealerBusinessType.IMPORTER;
        List<String> makes = request.makes() == null
                ? List.of()
                : request.makes().stream().map(String::trim).filter(s -> !s.isEmpty()).distinct().toList();
        if (businessType == DealerBusinessType.IMPORTER && makes.isEmpty()) {
            throw ApiErrors.badRequest(ErrorCode.VALIDATION_REQUIRED);
        }
        ImporterApplication application = importerApplicationRepository
                .findFirstByUserIdOrderByCreatedAtDesc(userId)
                .filter(current -> current.getStatus() == ImporterApplicationStatus.PENDING)
                .orElseGet(ImporterApplication::new);
        application.setUser(user);
        application.setBusinessType(businessType);
        application.setCompanyName(request.companyName().trim());
        application.setTaxId(trimToNull(request.taxId()));
        application.setBusinessRegNo(trimToNull(request.businessRegNo()));
        application.setMakes(makes);
        application.setDocuments(request.documents().stream().map(String::trim).distinct().toList());
        application.setStatus(ImporterApplicationStatus.PENDING);
        application.setReviewNote(null);
        application.setReviewedAt(null);
        application.setReviewedBy(null);
        return ImporterApplicationResponse.from(importerApplicationRepository.save(application));
    }

    @Transactional(readOnly = true)
    public Page<ImporterApplicationResponse> pending(Pageable pageable) {
        return importerApplicationRepository.findByStatusOrderByCreatedAtAsc(ImporterApplicationStatus.PENDING, pageable)
                .map(ImporterApplicationResponse::from);
    }

    @Transactional
    public ImporterApplicationResponse approve(Long id, User admin) {
        ImporterApplication application = getOrThrow(id);
        User user = application.getUser();
        Dealer dealer = application.getDealer();
        if (dealer == null) {
            dealer = dealerRepository.findByUserId(user.getId()).orElseGet(() -> {
                Dealer created = Dealer.builder()
                        .companyName(application.getCompanyName())
                        .user(user)
                        .build();
                return dealerRepository.save(created);
            });
            application.setDealer(dealer);
        }
        DealerBusinessType businessType = application.getBusinessType() != null
                ? application.getBusinessType()
                : DealerBusinessType.IMPORTER;
        dealer.setBusinessType(businessType);
        dealer.setCompanyName(application.getCompanyName());
        if (dealer.getSlug() == null || dealer.getSlug().isBlank()) {
            dealer.setSlug(slugService.generateDealerSlug(dealer.getCompanyName(), dealer.getId()));
        }
        if (businessType == DealerBusinessType.IMPORTER) {
            // Showrooms stay unverified here — they go through the salon review pipeline.
            dealer.setVerified(true);
        }
        dealerRepository.save(dealer);
        if (user.getRole() == Role.BUYER) {
            user.setRole(Role.DEALER);
            userRepository.save(user);
        }

        if (businessType == DealerBusinessType.IMPORTER) {
            for (String make : application.getMakes()) {
                DealerBrandAuthorization authorization = authorizationRepository
                        .findByDealerIdAndMakeIgnoreCaseAndAuthorizationType(
                                dealer.getId(), make, DealerBrandAuthorizationType.ORDER_LISTING
                        )
                        .orElseGet(DealerBrandAuthorization::new);
                authorization.setDealer(dealer);
                authorization.setMake(make);
                authorization.setAuthorizationType(DealerBrandAuthorizationType.ORDER_LISTING);
                authorization.setDocuments(String.join("\n", application.getDocuments()));
                authorization.setStatus(DealerBrandAuthorizationStatus.ACTIVE);
                authorization.setReviewedBy(admin);
                authorization.setReviewedAt(LocalDateTime.now());
                authorizationRepository.save(authorization);
            }
        }

        application.setStatus(ImporterApplicationStatus.APPROVED);
        application.setReviewNote(null);
        application.setReviewedBy(admin);
        application.setReviewedAt(LocalDateTime.now());
        return ImporterApplicationResponse.from(importerApplicationRepository.save(application));
    }

    @Transactional
    public ImporterApplicationResponse reject(Long id, String reason, User admin) {
        ImporterApplication application = getOrThrow(id);
        application.setStatus(ImporterApplicationStatus.REJECTED);
        application.setReviewNote(trimToNull(reason));
        application.setReviewedBy(admin);
        application.setReviewedAt(LocalDateTime.now());
        return ImporterApplicationResponse.from(importerApplicationRepository.save(application));
    }

    private User requireUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.USER_NOT_FOUND, "userId", userId));
    }

    private ImporterApplication getOrThrow(Long id) {
        return importerApplicationRepository.findById(id)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.DEALER_NOT_FOUND, "importerApplicationId", id));
    }

    private static String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
