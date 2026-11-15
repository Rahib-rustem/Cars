package com.cars.dealer;

import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.common.SlugService;
import com.cars.dealer.dto.AdminUpdateBusinessApplicationRequest;
import com.cars.dealer.dto.BusinessApplicationRequest;
import com.cars.dealer.dto.BusinessApplicationResponse;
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
public class BusinessApplicationService {
    private final DealerRepository dealerRepository;
    private final BusinessApplicationRepository businessApplicationRepository;
    private final DealerBrandAuthorizationRepository authorizationRepository;
    private final UserRepository userRepository;
    private final SlugService slugService;
    private final NotificationService notificationService;
    private final MediaService mediaService;
    private final DealerVerificationRepository verificationRepository;
    private final DealerSalonService dealerSalonService;

    @Transactional(readOnly = true)
    public BusinessApplicationResponse getForDealer(Long userId) {
        return businessApplicationRepository.findFirstByUserIdOrderByCreatedAtDesc(userId)
                .map(this::toResponse)
                .orElse(null);
    }

    @Transactional
    public BusinessApplicationResponse submit(Long userId, BusinessApplicationRequest request) {
        User user = requireUser(userId);

        // Business type is exclusive and permanent once granted — an existing dealer can't
        // add/switch to the other type in place. To change type they must delete the account
        // and reapply fresh as a new user.
        if (dealerRepository.findByUserId(userId).isPresent()) {
            throw ApiErrors.conflict(ErrorCode.DEALER_ALREADY_HAS_BUSINESS_TYPE);
        }

        String companyName = normalizeCompanyName(request.companyName());
        // Company name is the public identity — one live dealer (any status) or one other
        // user's pending application per name. Re-submitting your own pending row is fine.
        if (dealerRepository.existsByCompanyNameIgnoreCase(companyName)
                || businessApplicationRepository.existsPendingWithCompanyNameForOtherUser(companyName, userId)) {
            throw ApiErrors.badRequest(ErrorCode.DEALER_COMPANY_NAME_TAKEN);
        }

        // Account data: guests submit the applicant name in the form (written here after OTP
        // links the account); older clients may still send firstName/lastName/email. Update
        // only what's explicitly supplied and preserve everything else.
        boolean accountChanged = applyAccountFields(user, request);
        if (accountChanged) {
            userRepository.save(user);
        }

        boolean officialRequested = Boolean.TRUE.equals(request.officialRequested());
        List<String> makes = !officialRequested || request.makes() == null
                ? List.of()
                : request.makes().stream().map(String::trim).filter(s -> !s.isEmpty()).distinct().toList();
        // Rəsmi is granted per make — "official" without a make would be approved with no grant
        // at all (the form required one, the server did not; before 2026-11-14).
        if (officialRequested && makes.isEmpty()) {
            throw ApiErrors.badRequest(ErrorCode.BUSINESS_APPLICATION_MAKES_REQUIRED);
        }
        BusinessApplication application = businessApplicationRepository
                .findFirstByUserIdOrderByCreatedAtDesc(userId)
                .filter(current -> current.getStatus() == BusinessApplicationStatus.PENDING)
                .orElseGet(BusinessApplication::new);
        if (request.coverPhotoUrls() != null) {
            List<String> previous = application.getCoverPhotoUrls() == null ? List.of() : application.getCoverPhotoUrls();
            for (String cover : request.coverPhotoUrls()) {
                if (!previous.contains(cover.trim())) mediaService.confirmUpload(userId, cover.trim(), "COVER");
            }
        }
        // logo and documents were stored as free strings — any URL, another user's file
        // (MEDIA-SEC-006). A new value must be this applicant's own confirmed upload.
        String logo = trimToNull(request.logoUrl());
        if (logo != null && !logo.equals(application.getLogoUrl())) {
            mediaService.requireOwnConfirmedUpload(userId, logo, java.util.Set.of("LOGO"));
        }
        if (request.documents() != null) {
            List<String> previousDocs = application.getDocuments() == null ? List.of() : application.getDocuments();
            for (String doc : request.documents()) {
                String d = doc.trim();
                if (!d.isEmpty() && !previousDocs.contains(d)) {
                    mediaService.requireOwnConfirmedUpload(userId, d, java.util.Set.of("DOCUMENT"));
                }
            }
        }
        application.setUser(user);
        // Every application is an Avtosalon; the Diler/Distributor distinction is officialRequested.
        application.setBusinessType(DealerBusinessType.SHOWROOM);
        application.setOfficialRequested(officialRequested);
        application.setOperatesSalon(true);
        application.setCompanyName(companyName);
        application.setTaxId(trimToNull(request.taxId()));
        application.setBusinessRegNo(trimToNull(request.businessRegNo()));
        // Full (optional) salon profile is collected up front now — whatever's left blank
        // the owner completes later from the dashboard.
        application.setPhone(trimToNull(request.phone()));
        application.setCity(trimToNull(request.city()));
        List<String> addresses = request.addresses() == null
                ? null
                : request.addresses().stream().map(String::trim).filter(s -> !s.isEmpty()).distinct().toList();
        application.setAddresses(addresses);
        application.setAddress(addresses == null || addresses.isEmpty() ? null : addresses.get(0));
        application.setWorkingHours(trimToNull(request.workingHours()));
        application.setLogoUrl(trimToNull(request.logoUrl()));
        application.setCoverPhotoUrls(request.coverPhotoUrls() == null
                ? null
                : request.coverPhotoUrls().stream().map(String::trim).filter(s -> !s.isEmpty()).distinct().toList());
        application.setOffersFinancing(Boolean.TRUE.equals(request.offersFinancing()));
        application.setOffersTradeIn(Boolean.TRUE.equals(request.offersTradeIn()));
        application.setOffersWarranty(Boolean.TRUE.equals(request.offersWarranty()));
        application.setOffersTestDrive(Boolean.TRUE.equals(request.offersTestDrive()));
        application.setWebsite(trimToNull(request.website()));
        application.setContactEmail(trimToNull(request.contactEmail()));
        application.setTagline(trimToNull(request.tagline()));
        application.setContactPersonName(trimToNull((user.getFirstName() + " " + user.getLastName()).trim()));
        application.setNotes(trimToNull(request.notes()));
        application.setMakes(makes);
        application.setDocuments(request.documents() == null
                ? List.of()
                : request.documents().stream().map(String::trim).filter(s -> !s.isEmpty()).distinct().toList());
        application.setWhatsapp(normalizeOptionalWhatsapp(request.whatsapp()));
        application.setStatus(BusinessApplicationStatus.PENDING);
        application.setReviewNote(null);
        application.setReviewedAt(null);
        application.setReviewedBy(null);
        return toResponse(businessApplicationRepository.save(application));
    }

    @Transactional(readOnly = true)
    public Page<BusinessApplicationResponse> pending(Pageable pageable) {
        return byStatus(BusinessApplicationStatus.PENDING, pageable);
    }

    /** Admin "Səhifə müraciətləri" queue, filtered by the status chip. */
    @Transactional(readOnly = true)
    public Page<BusinessApplicationResponse> byStatus(BusinessApplicationStatus status, Pageable pageable) {
        return businessApplicationRepository.findByStatusOrderByCreatedAtAsc(status, pageable)
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public List<Long> pendingIds() {
        return businessApplicationRepository.findIdsByStatusOrderByCreatedAtAsc(BusinessApplicationStatus.PENDING);
    }

    @Transactional(readOnly = true)
    public long pendingCount() {
        return businessApplicationRepository.countByStatus(BusinessApplicationStatus.PENDING);
    }

    /** Lets an admin correct typos (company name, tax ID, business reg. no, website, notes)
     * spotted during review, before deciding. Locked once the application has been reviewed —
     * a decided application's submitted data is a record of what was actually approved/rejected. */
    @Transactional
    public BusinessApplicationResponse adminUpdate(Long id, AdminUpdateBusinessApplicationRequest request) {
        BusinessApplication application = getOrThrow(id);
        requirePending(application);
        String companyName = normalizeCompanyName(request.companyName());
        // the same uniqueness the applicant faced on submit — a correction must not take
        // another salon's name
        if (dealerRepository.existsByCompanyNameIgnoreCase(companyName)
                || businessApplicationRepository.existsPendingWithCompanyNameForOtherUser(
                        companyName, application.getUser().getId())) {
            throw ApiErrors.badRequest(ErrorCode.DEALER_COMPANY_NAME_TAKEN);
        }
        application.setCompanyName(companyName);
        application.setTaxId(trimToNull(request.taxId()));
        application.setWebsite(trimToNull(request.website()));
        application.setNotes(trimToNull(request.notes()));
        return toResponse(businessApplicationRepository.save(application));
    }

    @Transactional
    public BusinessApplicationResponse approve(Long id, User admin) {
        return approve(id, admin, false);
    }

    @Transactional
    public BusinessApplicationResponse approve(Long id, User admin, boolean publishNow) {
        BusinessApplication application = getOrThrow(id);
        // Only a waiting application is decided. Before 2026-11-14 an approved one could be
        // approved again (re-seeding the salon, resetting the admin's later Rəsmi change,
        // re-notifying) or rejected while the dealer stayed a dealer.
        requirePending(application);
        User user = application.getUser();
        // One salon per person: an applicant who joined another salon's team while waiting
        // would end up owner here and member there — every dealer request would then fail.
        dealerRepository.findByUserId(user.getId())
                .filter(other -> other.getUser() == null || !other.getUser().getId().equals(user.getId()))
                .ifPresent(other -> {
                    throw ApiErrors.conflict(ErrorCode.TEAM_ALREADY_IN_OTHER_SALON);
                });
        Dealer dealer = application.getDealer();
        if (dealer == null) {
            dealer = dealerRepository.findOwnedByUserId(user.getId()).orElseGet(() -> {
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
        dealer.setOfficialRepresentative(application.isOfficialRequested());
        dealer.setCompanyName(application.getCompanyName());
        if (dealer.getSlug() == null || dealer.getSlug().isBlank()) {
            dealer.setSlug(slugService.generateDealerSlug(dealer.getCompanyName(), dealer.getId()));
        }
        // Single-stage review, but the page is NOT auto-published: the profile is seeded and
        // left at SalonStatus.READY so the owner previews it and hits "Yayımla" themselves.
        // The admin can opt into publishing right away (publishNow) when the seeded data is
        // enough; the verified-trust badge stays a separate, optional flow.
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

        boolean published = publishNow && dealerSalonService.publishSeededSalon(dealer);

        application.setStatus(BusinessApplicationStatus.APPROVED);
        application.setReviewNote(null);
        application.setReviewedBy(admin);
        application.setReviewedAt(LocalDateTime.now());
        BusinessApplication saved = businessApplicationRepository.save(application);
        notificationService.businessApplicationApproved(user.getId(), application.getCompanyName(), published);
        return toResponse(saved);
    }

    @Transactional
    public BusinessApplicationResponse reject(Long id, String reason, User admin) {
        BusinessApplication application = getOrThrow(id);
        requirePending(application);
        application.setStatus(BusinessApplicationStatus.REJECTED);
        application.setReviewNote(trimToNull(reason));
        application.setReviewedBy(admin);
        application.setReviewedAt(LocalDateTime.now());
        BusinessApplication saved = businessApplicationRepository.save(application);
        notificationService.businessApplicationRejected(
                application.getUser().getId(),
                application.getCompanyName(),
                application.getReviewNote()
        );
        return toResponse(saved);
    }

    private BusinessApplicationResponse toResponse(BusinessApplication application) {
        BusinessApplicationResponse base = BusinessApplicationResponse.from(application);
        // a signed read link only for the applicant's own documents (MEDIA-SEC-008)
        Long applicantId = application.getUser() != null ? application.getUser().getId() : null;
        return base.withDocuments(mediaService.toReadableOwnDocumentUrls(base.documents(), applicantId));
    }

    /**
     * Copies whatever the applicant gave us onto the fresh dealer profile and marks it
     * {@link SalonStatus#READY} (seeded, not yet public). Address, logo, cover, hours and the
     * rest stay optional — the owner fills them in later; an empty logo/cover falls back to
     * the car glyph / name text on the public pages.
     */
    private void seedShowroomProfileFromApplication(Dealer dealer, BusinessApplication application, User user) {
        if (application.getCity() != null && !application.getCity().isBlank()) {
            dealer.setCity(application.getCity().trim());
        }
        if (application.getAddresses() != null && !application.getAddresses().isEmpty()
                && (dealer.getAddresses() == null || dealer.getAddresses().isEmpty())) {
            List<String> addrs = new ArrayList<>(application.getAddresses());
            dealer.setAddresses(addrs);
            dealer.setAddress(addrs.get(0));
        } else if (application.getAddress() != null && !application.getAddress().isBlank()
                && (dealer.getAddress() == null || dealer.getAddress().isBlank())) {
            dealer.setAddress(application.getAddress().trim());
        }
        if (application.getWebsite() != null && !application.getWebsite().isBlank()) {
            dealer.setWebsite(application.getWebsite().trim());
        }
        if (application.getContactEmail() != null && !application.getContactEmail().isBlank()
                && (dealer.getEmail() == null || dealer.getEmail().isBlank())) {
            dealer.setEmail(application.getContactEmail().trim());
        }
        if (application.getTagline() != null && !application.getTagline().isBlank()
                && (dealer.getTagline() == null || dealer.getTagline().isBlank())) {
            dealer.setTagline(application.getTagline().trim());
        }
        // Dealer.phone is the public, buyer-facing salon contact number — distinct from the
        // applicant's own verified account phone. Only what the applicant explicitly typed.
        if (application.getPhone() != null && !application.getPhone().isBlank()
                && (dealer.getPhone() == null || dealer.getPhone().isBlank())) {
            dealer.setPhone(application.getPhone().trim());
        }
        if (application.getNotes() != null && !application.getNotes().isBlank()
                && (dealer.getDescription() == null || dealer.getDescription().isBlank())) {
            dealer.setDescription(application.getNotes().trim());
        }
        if (application.getWhatsapp() != null && !application.getWhatsapp().isBlank()
                && (dealer.getWhatsapp() == null || dealer.getWhatsapp().isBlank())) {
            dealer.setWhatsapp(application.getWhatsapp().trim());
        }
        if (application.getWorkingHours() != null && !application.getWorkingHours().isBlank()
                && (dealer.getWorkingHours() == null || dealer.getWorkingHours().isBlank())) {
            dealer.setWorkingHours(application.getWorkingHours().trim());
        }
        if (application.getLogoUrl() != null && !application.getLogoUrl().isBlank()
                && (dealer.getLogoUrl() == null || dealer.getLogoUrl().isBlank())) {
            dealer.setLogoUrl(application.getLogoUrl().trim());
        }
        if (application.getCoverPhotoUrls() != null && !application.getCoverPhotoUrls().isEmpty()
                && (dealer.getCoverPhotoUrls() == null || dealer.getCoverPhotoUrls().isEmpty())) {
            List<String> covers = new ArrayList<>(application.getCoverPhotoUrls());
            dealer.setCoverPhotoUrls(covers);
            dealer.setCoverPhotoUrl(covers.get(0));
        }
        // "Əlavə xidmətlər" — the form is the source of truth for a fresh salon.
        dealer.setOffersFinancing(application.isOffersFinancing());
        dealer.setOffersTradeIn(application.isOffersTradeIn());
        dealer.setOffersWarranty(application.isOffersWarranty());
        dealer.setOffersTestDrive(application.isOffersTestDrive());
        // Seeded, but not public: the owner previews and publishes (READY → ACTIVE) from the
        // dashboard. Never downgrade a salon that is somehow already live.
        if (dealer.getSalonStatus() != SalonStatus.ACTIVE) {
            dealer.setSalonStatus(SalonStatus.READY);
        }
        ensureBusinessVerificationSeed(dealer, application);
    }

    private void ensureBusinessVerificationSeed(Dealer dealer, BusinessApplication application) {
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

    private BusinessApplication getOrThrow(Long id) {
        return businessApplicationRepository.findById(id)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.BUSINESS_APPLICATION_NOT_FOUND, "businessApplicationId", id));
    }

    private static void requirePending(BusinessApplication application) {
        if (application.getStatus() != BusinessApplicationStatus.PENDING) {
            throw ApiErrors.conflict(ErrorCode.BUSINESS_APPLICATION_NOT_PENDING);
        }
    }


    private static String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    /** Trim and collapse internal whitespace so " Acme   Motors " and "Acme Motors" clash. */
    public static String normalizeCompanyName(String raw) {
        return raw == null ? "" : raw.trim().replaceAll("\\s+", " ");
    }

    /**
     * The applicant name is the single "Ad Soyad" field on the new form; older clients send
     * firstName/lastName/email instead. Apply whatever is supplied to the account and report
     * whether anything changed (so we only save when needed).
     */
    private boolean applyAccountFields(User user, BusinessApplicationRequest request) {
        boolean changed = false;
        String applicantName = trimToNull(request.applicantName());
        if (applicantName != null) {
            int sep = applicantName.indexOf(' ');
            String first = sep < 0 ? applicantName : applicantName.substring(0, sep).trim();
            String last = sep < 0 ? "" : applicantName.substring(sep + 1).trim();
            user.setFirstName(first);
            user.setLastName(last);
            changed = true;
        } else {
            String firstName = trimToNull(request.firstName());
            String lastName = trimToNull(request.lastName());
            if (firstName != null) {
                user.setFirstName(firstName);
                changed = true;
            }
            if (lastName != null) {
                user.setLastName(lastName);
                changed = true;
            }
        }
        String email = trimToNull(request.email());
        if (email != null) {
            email = email.toLowerCase();
            if (!email.equals(user.getEmail())) {
                if (userRepository.existsByEmail(email)) {
                    throw ApiErrors.badRequest(ErrorCode.AUTH_EMAIL_IN_USE);
                }
                user.setEmail(email);
                changed = true;
            }
        }
        return changed;
    }

    /** WhatsApp is optional now: blank → null; otherwise validated like {@link #normalizeWhatsapp}. */
    static String normalizeOptionalWhatsapp(String raw) {
        return raw == null || raw.isBlank() ? null : normalizeWhatsapp(raw);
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
