package com.cars.dealer;

import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.common.SlugService;
import com.cars.dealer.dto.AdminUpdateImporterApplicationRequest;
import com.cars.dealer.dto.ImporterApplicationRequest;
import com.cars.dealer.dto.ImporterApplicationResponse;
import com.cars.media.MediaService;
import com.cars.notification.NotificationService;
import com.cars.user.User;
import com.cars.user.UserRepository;
import com.cars.user.Role;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ImporterApplicationService {
    private final DealerRepository dealerRepository;
    private final ImporterApplicationRepository importerApplicationRepository;
    private final DealerBrandAuthorizationRepository authorizationRepository;
    private final UserRepository userRepository;
    private final SlugService slugService;
    private final NotificationService notificationService;
    private final MediaService mediaService;
    private final DealerVerificationRepository verificationRepository;

    @Transactional(readOnly = true)
    public ImporterApplicationResponse getForDealer(Long userId) {
        return importerApplicationRepository.findFirstByUserIdOrderByCreatedAtDesc(userId)
                .map(this::toResponse)
                .orElse(null);
    }

    @Transactional
    public ImporterApplicationResponse submit(Long userId, ImporterApplicationRequest request) {
        User user = requireUser(userId);

        // Business type is exclusive and permanent once granted — an existing dealer can't
        // add/switch to the other type in place. To change type they must delete the account
        // and reapply fresh as a new user.
        if (dealerRepository.findByUserId(userId).isPresent()) {
            throw ApiErrors.conflict(ErrorCode.DEALER_ALREADY_HAS_BUSINESS_TYPE);
        }

        // Name/email belong on the account, not the application — a business applicant needs
        // real contact info on file, not the blank/placeholder defaults from OTP-only signup.
        user.setFirstName(request.firstName().trim());
        user.setLastName(request.lastName().trim());
        String email = request.email().trim().toLowerCase();
        if (!email.equals(user.getEmail())) {
            if (userRepository.existsByEmail(email)) {
                throw ApiErrors.badRequest(ErrorCode.AUTH_EMAIL_IN_USE);
            }
            user.setEmail(email);
        }
        userRepository.save(user);

        DealerBusinessType businessType = DealerBusinessType.SHOWROOM;
        boolean officialRequested = Boolean.TRUE.equals(request.officialRequested());
        boolean operatesSalon = request.operatesSalon() != null
                ? request.operatesSalon()
                : request.businessType() != DealerBusinessType.IMPORTER;
        List<String> makes = request.makes() == null
                ? List.of()
                : request.makes().stream().map(String::trim).filter(s -> !s.isEmpty()).distinct().toList();
        if (officialRequested && makes.isEmpty()) {
            throw ApiErrors.badRequest(ErrorCode.VALIDATION_REQUIRED);
        }
        if (!officialRequested) {
            makes = List.of();
        }
        ImporterApplication application = importerApplicationRepository
                .findFirstByUserIdOrderByCreatedAtDesc(userId)
                .filter(current -> current.getStatus() == ImporterApplicationStatus.PENDING)
                .orElseGet(ImporterApplication::new);
        application.setUser(user);
        application.setBusinessType(businessType);
        application.setOfficialRequested(officialRequested);
        application.setOperatesSalon(operatesSalon);
        application.setCompanyName(request.companyName().trim());
        application.setTaxId(trimToNull(request.taxId()));
        application.setBusinessRegNo(trimToNull(request.businessRegNo()));
        // City/address are no longer collected here — the dealer sets them on the salon
        // profile (second step) instead, so they're only ever entered once.
        application.setWebsite(trimToNull(request.website()));
        application.setContactPersonName(trimToNull((user.getFirstName() + " " + user.getLastName()).trim()));
        application.setNotes(trimToNull(request.notes()));
        application.setMakes(makes);
        application.setDocuments(request.documents() == null
                ? List.of()
                : request.documents().stream().map(String::trim).filter(s -> !s.isEmpty()).distinct().toList());
        application.setWhatsapp(normalizeWhatsapp(request.whatsapp()));
        application.setStatus(ImporterApplicationStatus.PENDING);
        application.setReviewNote(null);
        application.setReviewedAt(null);
        application.setReviewedBy(null);
        return toResponse(importerApplicationRepository.save(application));
    }

    @Transactional(readOnly = true)
    public Page<ImporterApplicationResponse> pending(Pageable pageable) {
        return importerApplicationRepository.findByStatusOrderByCreatedAtAsc(ImporterApplicationStatus.PENDING, pageable)
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public List<Long> pendingIds() {
        return importerApplicationRepository.findIdsByStatusOrderByCreatedAtAsc(ImporterApplicationStatus.PENDING);
    }

    @Transactional(readOnly = true)
    public long pendingCount() {
        return importerApplicationRepository.countByStatus(ImporterApplicationStatus.PENDING);
    }

    /** Lets an admin correct typos (company name, tax ID, business reg. no, website, notes)
     * spotted during review, before deciding. Locked once the application has been reviewed —
     * a decided application's submitted data is a record of what was actually approved/rejected. */
    @Transactional
    public ImporterApplicationResponse adminUpdate(Long id, AdminUpdateImporterApplicationRequest request) {
        ImporterApplication application = getOrThrow(id);
        if (application.getStatus() != ImporterApplicationStatus.PENDING) {
            throw ApiErrors.conflict(ErrorCode.IMPORTER_APPLICATION_NOT_PENDING);
        }
        application.setCompanyName(request.companyName().trim());
        application.setTaxId(trimToNull(request.taxId()));
        application.setWebsite(trimToNull(request.website()));
        application.setNotes(trimToNull(request.notes()));
        return toResponse(importerApplicationRepository.save(application));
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
        dealer.setBusinessType(DealerBusinessType.SHOWROOM);
        dealer.setOperatesSalon(application.isOperatesSalon());
        dealer.setCompanyName(application.getCompanyName());
        if (dealer.getSlug() == null || dealer.getSlug().isBlank()) {
            dealer.setSlug(slugService.generateDealerSlug(dealer.getCompanyName(), dealer.getId()));
        }
        // Every dealer completes a profile after this first approval — physical salon
        // is optional profile info, not a skip of the profile step.
        seedShowroomProfileFromApplication(dealer, application, user);
        dealerRepository.save(dealer);
        if (user.getRole() == Role.BUYER) {
            user.setRole(Role.DEALER);
            userRepository.save(user);
        }

        if (application.isOfficialRequested()) {
            grantMakes(
                    dealer,
                    application.getMakes(),
                    DealerBrandAuthorizationType.OFFICIAL_REPRESENTATIVE,
                    admin,
                    application.getDocuments());
        }

        application.setStatus(ImporterApplicationStatus.APPROVED);
        application.setReviewNote(null);
        application.setReviewedBy(admin);
        application.setReviewedAt(LocalDateTime.now());
        ImporterApplication saved = importerApplicationRepository.save(application);
        notificationService.businessApplicationApproved(
                user.getId(),
                application.getCompanyName(),
                false
        );
        return toResponse(saved);
    }

    @Transactional
    public ImporterApplicationResponse reject(Long id, String reason, User admin) {
        ImporterApplication application = getOrThrow(id);
        application.setStatus(ImporterApplicationStatus.REJECTED);
        application.setReviewNote(trimToNull(reason));
        application.setReviewedBy(admin);
        application.setReviewedAt(LocalDateTime.now());
        ImporterApplication saved = importerApplicationRepository.save(application);
        notificationService.businessApplicationRejected(
                application.getUser().getId(),
                application.getCompanyName(),
                application.getReviewNote()
        );
        return toResponse(saved);
    }

    private ImporterApplicationResponse toResponse(ImporterApplication application) {
        ImporterApplicationResponse base = ImporterApplicationResponse.from(application);
        return base.withDocuments(mediaService.toReadableUrls(base.documents()));
    }

    /**
     * After business approval every dealer opens the profile step with company fields
     * (and the "Haqqında" text as a starting description) already filled. Logo / cover
     * photos are optional on /dashboard/verification.
     */
    private void seedShowroomProfileFromApplication(Dealer dealer, ImporterApplication application, User user) {
        if (application.getCity() != null && !application.getCity().isBlank()) {
            dealer.setCity(application.getCity().trim());
        }
        if (application.getAddress() != null && !application.getAddress().isBlank()) {
            dealer.setAddress(application.getAddress().trim());
        }
        if (application.getWebsite() != null && !application.getWebsite().isBlank()) {
            dealer.setWebsite(application.getWebsite().trim());
        }
        // Dealer.phone is an optional *extra* salon contact number — deliberately left unseeded
        // so it doesn't look like a second, editable copy of the account's login phone.
        if (application.getNotes() != null && !application.getNotes().isBlank()
                && (dealer.getDescription() == null || dealer.getDescription().isBlank())) {
            dealer.setDescription(application.getNotes().trim());
        }
        if (application.getWhatsapp() != null && !application.getWhatsapp().isBlank()
                && (dealer.getWhatsapp() == null || dealer.getWhatsapp().isBlank())) {
            dealer.setWhatsapp(application.getWhatsapp().trim());
        }
        SalonStatus status = dealer.getSalonStatus() != null ? dealer.getSalonStatus() : SalonStatus.NONE;
        if (status == SalonStatus.NONE) {
            dealer.setSalonStatus(SalonStatus.DRAFT);
        }
        ensureBusinessVerificationSeed(dealer, application);
    }

    private void ensureBusinessVerificationSeed(Dealer dealer, ImporterApplication application) {
        var existing = verificationRepository.findFirstByDealerIdOrderByCreatedAtDesc(dealer.getId());
        DealerVerificationRequest ver = existing.orElseGet(() -> DealerVerificationRequest.builder()
                .dealer(dealer)
                .status("PENDING")
                .build());
        if (application.getTaxId() != null && !application.getTaxId().isBlank()) {
            ver.setTaxId(application.getTaxId().trim());
        }
        if (application.getBusinessRegNo() != null && !application.getBusinessRegNo().isBlank()) {
            ver.setBusinessRegNo(application.getBusinessRegNo().trim());
        }
        if (application.getAddress() != null && !application.getAddress().isBlank()) {
            ver.setShowroomAddress(application.getAddress().trim());
        }
        if (application.getDocuments() != null && !application.getDocuments().isEmpty()) {
            ver.setDocuments(new ArrayList<>(application.getDocuments()));
        }
        verificationRepository.save(ver);
    }

    private void grantMakes(
            Dealer dealer,
            List<String> makes,
            DealerBrandAuthorizationType type,
            User admin,
            List<String> documents
    ) {
        if (makes == null || makes.isEmpty()) {
            return;
        }
        String joinedDocuments = documents == null ? "" : String.join("\n", documents);
        for (String make : makes) {
            DealerBrandAuthorization authorization = authorizationRepository
                    .findByDealerIdAndMakeIgnoreCaseAndAuthorizationType(dealer.getId(), make, type)
                    .orElseGet(DealerBrandAuthorization::new);
            authorization.setDealer(dealer);
            authorization.setMake(make);
            authorization.setAuthorizationType(type);
            authorization.setDocuments(joinedDocuments);
            authorization.setStatus(DealerBrandAuthorizationStatus.ACTIVE);
            authorization.setReviewedBy(admin);
            authorization.setReviewedAt(LocalDateTime.now());
            authorizationRepository.save(authorization);
        }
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

    /** Same local-digit rules as the public/mobile clients: 9 subscriber digits → +994XXXXXXXXX. */
    static String normalizeWhatsapp(String raw) {
        if (raw == null || raw.isBlank()) {
            throw ApiErrors.badRequest(ErrorCode.VALIDATION_PHONE);
        }
        String digits = raw.replaceAll("\\D", "");
        if (digits.startsWith("994")) {
            digits = digits.substring(3);
        }
        if (digits.startsWith("0")) {
            digits = digits.substring(1);
        }
        if (digits.length() > 9) {
            digits = digits.substring(0, 9);
        }
        if (digits.length() != 9) {
            throw ApiErrors.badRequest(ErrorCode.VALIDATION_PHONE);
        }
        return "+994" + digits;
    }
}
