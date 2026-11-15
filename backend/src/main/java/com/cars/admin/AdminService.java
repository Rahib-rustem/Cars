package com.cars.admin;

import com.cars.account.UserDataDeletionService;
import com.cars.admin.dto.*;
import com.cars.ai.AiModerationEvent;
import com.cars.ai.AiModerationEventRepository;
import com.cars.ai.ModerationDecision;
import com.cars.ai.ModerationStage;
import com.cars.auth.RefreshTokenService;
import com.cars.car.*;
import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.common.SlugService;
import com.cars.content.FrontendRevalidateService;
import com.cars.dealer.*;
import com.cars.dealer.dto.DealerSalonResponse;
import com.cars.dealer.dto.BusinessApplicationResponse;
import com.cars.notification.NotificationService;
import com.cars.media.MediaService;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class AdminService {

    private static final Map<String, String> CAR_SORT = Map.of("dealerName", "dealer.companyName");
    private static final Map<String, String> DEALER_SORT = Map.of("email", "user.email");

    private final CarRepository carRepository;
    private final CarService carService;
    private final SlugService slugService;
    private final DealerRepository dealerRepository;
    private final DealerBrandAuthorizationRepository dealerBrandAuthorizationRepository;
    private final DealerService dealerService;
    private final DealerSalonService dealerSalonService;
    private final BusinessApplicationService businessApplicationService;
    private final UserRepository userRepository;
    private final DealerVerificationRepository verificationRepository;
    private final com.cars.dealer.DealerOperatorRepository dealerOperatorRepository;
    private final NotificationService notificationService;
    private final PasswordEncoder passwordEncoder;
    private final FrontendRevalidateService frontendRevalidateService;
    private final AiModerationEventRepository aiModerationEventRepository;
    private final RefreshTokenService refreshTokenService;
    private final UserDataDeletionService userDataDeletionService;
    private final ListingAbuseGuard listingAbuseGuard;
    private final MediaService mediaService;
    private final com.fasterxml.jackson.databind.ObjectMapper objectMapper;

    // ─────────────────────────────────────────────
    // CARS
    // ─────────────────────────────────────────────

    public Page<AdminCarResponse> getCars(CarStatus status, String search, Pageable pageable) {
        Pageable sorted = AdminPageUtils.remapSort(pageable, CAR_SORT);
        Specification<Car> spec = AdminSpecifications.cars(status, search);
        return carRepository.findAll(spec, sorted).map(AdminCarResponse::from);
    }

    public AdminCarResponse getCar(Long id) {
        Car car = getCarOrThrow(id);
        return AdminCarResponse.from(car);
    }

    // ─────────────────────────────────────────────
    // DEALER BRAND AUTHORIZATIONS
    // ─────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<DealerBrandAuthorizationResponse> getDealerBrandAuthorizations(Long dealerId) {
        getDealerOrThrow(dealerId);
        return dealerBrandAuthorizationRepository.findByDealerIdOrderByMakeAsc(dealerId).stream()
                .map(DealerBrandAuthorizationResponse::from)
                .toList();
    }

    @Transactional
    public DealerBrandAuthorizationResponse createDealerBrandAuthorization(
            Long dealerId,
            DealerBrandAuthorizationRequest request
    ) {
        Dealer dealer = getDealerOrThrow(dealerId);
        String make = request.getMake().trim();
        DealerBrandAuthorizationType authorizationType = request.getAuthorizationType() == null
                ? DealerBrandAuthorizationType.OFFICIAL_REPRESENTATIVE
                : request.getAuthorizationType();
        DealerBrandAuthorization authorization = dealerBrandAuthorizationRepository
                .findByDealerIdAndMakeIgnoreCaseAndAuthorizationType(dealerId, make, authorizationType)
                .orElseGet(DealerBrandAuthorization::new);
        authorization.setDealer(dealer);
        authorization.setMake(make);
        authorization.setAuthorizationType(authorizationType);
        authorization.setDocuments(request.getDocuments());
        authorization.setNotes(request.getNotes());
        if (authorization.getStatus() == null) {
            authorization.setStatus(DealerBrandAuthorizationStatus.PENDING);
        }
        return DealerBrandAuthorizationResponse.from(dealerBrandAuthorizationRepository.save(authorization));
    }

    @Transactional
    public DealerBrandAuthorizationResponse approveDealerBrandAuthorization(Long id, User admin) {
        DealerBrandAuthorization authorization = getDealerBrandAuthorizationOrThrow(id);
        authorization.setStatus(DealerBrandAuthorizationStatus.ACTIVE);
        authorization.setReviewedBy(admin);
        authorization.setReviewedAt(LocalDateTime.now());
        DealerBrandAuthorization saved = dealerBrandAuthorizationRepository.saveAndFlush(authorization);
        // a new official make: its in-stock listings get Rəsmi now (not only on their next edit)
        dealerSalonService.syncOfficialFlags(saved.getDealer());
        revalidateDealerListings(saved.getDealer().getId());
        return DealerBrandAuthorizationResponse.from(saved);
    }

    @Transactional
    public DealerBrandAuthorizationResponse revokeDealerBrandAuthorization(Long id, User admin) {
        DealerBrandAuthorization authorization = getDealerBrandAuthorizationOrThrow(id);
        authorization.setStatus(DealerBrandAuthorizationStatus.REVOKED);
        authorization.setReviewedBy(admin);
        authorization.setReviewedAt(LocalDateTime.now());
        DealerBrandAuthorization saved = dealerBrandAuthorizationRepository.saveAndFlush(authorization);
        // The make loses Rəsmi for good: the stamp now reads the grant, so a later edit or salon
        // activation no longer puts it back (before 2026-11-14 it did).
        carRepository.clearOfficialForDealerAndMake(saved.getDealer().getId(), saved.getMake());
        // A legacy ORDER_LISTING grant no longer gates Sifarişlə. Before 2026-11-14 revoking it
        // turned the make's by-order listings into "in stock" ones and sent them to review —
        // a listing then claimed a car was in stock that was not.
        revalidateDealerListings(saved.getDealer().getId());
        return DealerBrandAuthorizationResponse.from(saved);
    }

    @Transactional
    public AdminCarResponse createCar(AdminCreateCarRequest request) {
        CarResponse created = carService.createCarAsAdmin(request);
        Car car = getCarOrThrow(created.getId());
        frontendRevalidateService.revalidateCarListing(car);
        return AdminCarResponse.from(car);
    }

    @Transactional
    public AdminCarResponse updateCar(Long id, CreateCarRequest request) {
        carService.updateCarAsAdmin(id, request);
        Car car = getCarOrThrow(id);
        frontendRevalidateService.revalidateCarListing(car);
        return AdminCarResponse.from(car);
    }

    @Transactional
    public AdminCarResponse approveCar(Long id, Long adminUserId) {
        Car car = getCarOrThrow(id);
        if (!mediaService.watermarkApprovedListing(car)) {
            throw new IllegalStateException("Listing media watermarking failed");
        }
        car.setStatus(CarStatus.ACTIVE);
        car.setRejectionReason(null);
        String canonical = slugService.generateCarSlug(
                car.getMake(), car.getModel(), car.getYear(), car.getId());
        if (!canonical.equals(car.getSlug())) {
            car.setSlug(canonical);
        }
        Car saved = carRepository.save(car);
        aiModerationEventRepository.save(AiModerationEvent.builder()
                .carId(saved.getId())
                .userId(saved.getSellerUser() != null ? saved.getSellerUser().getId() : null)
                .adminUserId(adminUserId)
                .stage(ModerationStage.ADMIN)
                .decision(ModerationDecision.APPROVE)
                .provider("admin")
                .message("Admin approved listing")
                .build());
        User seller = car.getSellerUser();
        if (seller != null) {
            notificationService.carApproved(seller.getId(), car.getId(),
                    car.getMake() + " " + car.getModel(), car.getSlug());
        }
        frontendRevalidateService.revalidateCarListing(saved);
        return AdminCarResponse.from(saved);
    }

    @Transactional
    public AdminCarResponse rejectCar(Long id, String reason, Long adminUserId) {
        Car car = getCarOrThrow(id);
        // Read before saving our own ADMIN-stage event below, or that event would itself be
        // the "latest" row and mask whatever the AI pass had actually suggested.
        List<String> aiSuggestedCodes = latestAiReasonCodes(id);
        car.setStatus(CarStatus.REJECTED);
        car.setRejectionReason(reason);
        Car saved = carRepository.save(car);
        aiModerationEventRepository.save(AiModerationEvent.builder()
                .carId(saved.getId())
                .userId(saved.getSellerUser() != null ? saved.getSellerUser().getId() : null)
                .adminUserId(adminUserId)
                .stage(ModerationStage.ADMIN)
                .decision(ModerationDecision.REJECT)
                .provider("admin")
                .message(reason)
                .build());
        User seller = car.getSellerUser();
        if (seller != null) {
            notificationService.carRejected(seller.getId(), car.getId(),
                    car.getMake() + " " + car.getModel(), reason);
            // Abuse strikes only accumulate on a *human* reject — an AI auto-reject alone
            // never counts (ListingModerationService#reject), since AI misreads a legitimate
            // photo/listing often enough that disabling an account on its say-so alone would
            // hit real sellers. Reuse whichever abuse-category codes the AI pass had already
            // suggested for this car (if any) — admin choosing to reject it is what confirms
            // the classification; a reject for an unrelated reason (price, duplicate, etc.)
            // still carries no codes and stays a no-op in ListingAbuseGuard#isStrikeWorthy.
            listingAbuseGuard.onModerationReject(seller, aiSuggestedCodes);
        }
        frontendRevalidateService.revalidateCarListing(saved);
        return AdminCarResponse.from(saved);
    }

    private List<String> latestAiReasonCodes(Long carId) {
        return aiModerationEventRepository.findByCarIdOrderByCreatedAtDesc(carId, Pageable.ofSize(1))
                .stream()
                .findFirst()
                .map(AiModerationEvent::getReasonCodes)
                .map(json -> {
                    try {
                        return objectMapper.<List<String>>readValue(json, new com.fasterxml.jackson.core.type.TypeReference<List<String>>() {});
                    } catch (Exception e) {
                        return List.<String>of();
                    }
                })
                .orElse(List.of());
    }

    @Transactional
    public AdminCarResponse archiveCar(Long id) {
        Car car = getCarOrThrow(id);
        car.setStatus(CarStatus.ARCHIVED);
        Car saved = carRepository.save(car);
        frontendRevalidateService.revalidateCarListing(saved);
        return AdminCarResponse.from(saved);
    }

    @Transactional
    public void deleteCar(Long id) {
        Car car = getCarOrThrow(id);
        frontendRevalidateService.revalidateCarListing(car);
        carService.deleteCarAsAdmin(id);
    }

    @Transactional
    public BulkActionResponse bulkArchiveCars(List<Long> ids) {
        int count = 0;
        for (Long id : ids) {
            Car car = carRepository.findById(id).orElse(null);
            if (car != null) {
                car.setStatus(CarStatus.ARCHIVED);
                carRepository.save(car);
                frontendRevalidateService.revalidateCarListing(car);
                count++;
            }
        }
        return new BulkActionResponse(count);
    }

    @Transactional
    public BulkActionResponse bulkDeleteCars(List<Long> ids) {
        int count = 0;
        for (Long id : ids) {
            Car car = carRepository.findById(id).orElse(null);
            if (car != null) {
                frontendRevalidateService.revalidateCarListing(car);
                carService.deleteCarAsAdmin(id);
                count++;
            }
        }
        return new BulkActionResponse(count);
    }

    /** Defaults to PENDING_REVIEW (the actual "queue" to work through) when no status is
     * requested — but the admin can switch to any other status (Approved/Rejected/Archived/Sold)
     * to see how a past decision landed, e.g. a listing that got auto-rejected by AI moderation
     * and never showed up anywhere else in the admin UI. */
    public Page<AdminCarResponse> getModerationQueue(CarStatus status, String search, Pageable pageable) {
        Pageable sorted = AdminPageUtils.remapSort(pageable, CAR_SORT);
        Specification<Car> spec = AdminSpecifications.cars(status != null ? status : CarStatus.PENDING_REVIEW, search);
        return carRepository.findAll(spec, sorted).map(AdminCarResponse::from);
    }

    public long getModerationCount() {
        return carRepository.countByStatus(CarStatus.PENDING_REVIEW);
    }

    // ─────────────────────────────────────────────
    // DEALERS
    // ─────────────────────────────────────────────

    public Page<AdminDealerResponse> getDealers(
            Boolean verified,
            DealerBusinessType businessType,
            String search,
            Pageable pageable
    ) {
        Pageable sorted = AdminPageUtils.remapSort(pageable, DEALER_SORT);
        Specification<Dealer> spec = AdminSpecifications.dealers(verified, businessType, search);
        return dealerRepository.findAll(spec, sorted).map(this::mapDealer);
    }

    public AdminDealerResponse getDealer(Long id) {
        return mapDealer(getDealerOrThrow(id));
    }

    public BusinessApplicationResponse getDealerApplication(Long id) {
        Dealer dealer = getDealerOrThrow(id);
        return businessApplicationService.getForDealer(dealer.getUser().getId());
    }

    @Transactional
    public AdminDealerResponse verifyDealer(Long id, VerifyDealerRequest request, User admin) {
        Dealer dealer = getDealerOrThrow(id);
        // One-click admin verify → READY (dealer activates) unless already ACTIVE
        boolean activate = dealer.getSalonStatus() == SalonStatus.ACTIVE;
        dealerSalonService.adminMarkReady(dealer, admin, request.getTier(), activate);
        Dealer saved = getDealerOrThrow(id);
        notificationService.dealerVerified(saved.getUser().getId(), saved.getCompanyName());
        return mapDealer(saved);
    }

    @Transactional
    public AdminDealerResponse disableDealer(Long id) {
        Dealer dealer = getDealerOrThrow(id);
        boolean wasActive = dealer.getSalonStatus() == SalonStatus.ACTIVE;
        dealer.setVerified(false);
        if (wasActive) {
            dealer.setSalonStatus(SalonStatus.READY);
        }
        User user = dealer.getUser();
        user.setEnabled(false);
        userRepository.save(user);
        refreshTokenService.revokeAllForUser(user.getId());
        Dealer saved = dealerRepository.saveAndFlush(dealer);
        if (wasActive) {
            carRepository.clearShowroomForDealer(saved.getId());
            // Rəsmi needs a live salon too (before 2026-11-14 it stayed on the listings)
            carRepository.clearOfficialForDealer(saved.getId());
            revalidateDealerListings(saved.getId());
        }
        // The team cannot act for a blocked salon — DealerAccessService checks the owner.
        return mapDealer(saved);
    }

    @Transactional
    public AdminDealerResponse createDealer(AdminCreateDealerRequest request) {
        if (userRepository.existsByEmail(request.getEmail().trim().toLowerCase())) {
            throw ApiErrors.badRequest(ErrorCode.AUTH_EMAIL_IN_USE);
        }
        String phone = requireFreeLoginPhone(request.getPhone(), null);
        String companyName = com.cars.dealer.BusinessApplicationService.normalizeCompanyName(request.getCompanyName());
        if (dealerRepository.existsByCompanyNameIgnoreCase(companyName)) {
            throw ApiErrors.badRequest(ErrorCode.DEALER_COMPANY_NAME_TAKEN);
        }

        User user = User.builder()
                .firstName(request.getFirstName().trim())
                .lastName(request.getLastName().trim())
                .email(request.getEmail().trim().toLowerCase())
                .phone(phone)
                .password(passwordEncoder.encode(request.getPassword()))
                .role(Role.DEALER)
                .build();
        user = userRepository.save(user);

        Dealer dealer = Dealer.builder()
                .companyName(companyName)
                .city(blankToNull(request.getCity()))
                .website(blankToNull(request.getWebsite()))
                .address(blankToNull(request.getAddress()))
                .officialRepresentative(Boolean.TRUE.equals(request.getOfficialRepresentative()))
                .user(user)
                .build();
        dealer = dealerRepository.save(dealer);
        return mapDealer(dealer);
    }

    @Transactional
    public AdminDealerResponse updateDealer(Long id, AdminUpdateDealerRequest request) {
        Dealer dealer = getDealerOrThrow(id);
        User user = dealer.getUser();

        if (request.getFirstName() != null && !request.getFirstName().isBlank()) {
            user.setFirstName(request.getFirstName().trim());
        }
        if (request.getLastName() != null && !request.getLastName().isBlank()) {
            user.setLastName(request.getLastName().trim());
        }
        if (request.getEmail() != null && !request.getEmail().isBlank()) {
            String email = request.getEmail().trim().toLowerCase();
            if (!email.equals(user.getEmail()) && userRepository.existsByEmail(email)) {
                throw ApiErrors.badRequest(ErrorCode.AUTH_EMAIL_IN_USE);
            }
            user.setEmail(email);
        }
        if (request.getPhone() != null && !request.getPhone().isBlank()) {
            // the login (OTP) phone: one spelling, one account (before 2026-11-14 stored as typed,
            // and a second account could get the same number — sign-in then failed for both)
            user.setPhone(requireFreeLoginPhone(request.getPhone(), user.getId()));
        }
        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            user.setPassword(passwordEncoder.encode(request.getPassword()));
            refreshTokenService.revokeAllForUser(user.getId());
        }
        if (request.getEnabled() != null) {
            user.setEnabled(request.getEnabled());
            if (!request.getEnabled()) {
                refreshTokenService.revokeAllForUser(user.getId());
            }
        }
        if (request.getBusinessType() != null) {
            dealer.setBusinessType(request.getBusinessType());
        }
        boolean officialChanged = request.getOfficialRepresentative() != null
                && request.getOfficialRepresentative() != dealer.isOfficialRepresentative();
        if (request.getOfficialRepresentative() != null) {
            dealer.setOfficialRepresentative(request.getOfficialRepresentative());
        }
        if (request.getCompanyName() != null && !request.getCompanyName().isBlank()) {
            String companyName = com.cars.dealer.BusinessApplicationService.normalizeCompanyName(request.getCompanyName());
            if (dealerRepository.existsByCompanyNameIgnoreCaseAndIdNot(companyName, dealer.getId())) {
                throw ApiErrors.badRequest(ErrorCode.DEALER_COMPANY_NAME_TAKEN);
            }
            dealer.setCompanyName(companyName);
        }
        if (request.getCity() != null) {
            dealer.setCity(blankToNull(request.getCity()));
        }
        if (request.getWebsite() != null) {
            dealer.setWebsite(blankToNull(request.getWebsite()));
        }
        if (request.getAddresses() != null) {
            var addresses = DealerSalonResponse.resolveAddressList(request.getAddresses(), null);
            dealer.setAddresses(addresses);
            dealer.setAddress(addresses.isEmpty() ? null : addresses.get(0));
        } else if (request.getAddress() != null) {
            dealer.setAddress(blankToNull(request.getAddress()));
        }
        if (request.getDescription() != null) {
            dealer.setDescription(blankToNull(request.getDescription()));
        }
        if (request.getLogoUrl() != null) {
            dealer.setLogoUrl(blankToNull(request.getLogoUrl()));
        }
        if (request.getCoverPhotoUrls() != null || request.getCoverPhotoUrl() != null) {
            var covers = DealerSalonResponse.resolveCoverUrls(
                    request.getCoverPhotoUrls(), request.getCoverPhotoUrl());
            dealer.setCoverPhotoUrls(covers);
            dealer.setCoverPhotoUrl(covers.isEmpty() ? null : covers.get(0));
            // Keep pending review payload in sync so admin review/edit shows the same covers
            if (dealer.getPendingProfile() != null) {
                dealer.getPendingProfile().setCoverPhotoUrls(new java.util.ArrayList<>(covers));
                dealer.getPendingProfile().setCoverPhotoUrl(covers.isEmpty() ? null : covers.get(0));
            }
        }
        if (request.getSalonPhone() != null) {
            dealer.setPhone(blankToNull(request.getSalonPhone()));
        }
        if (request.getSalonEmail() != null) {
            dealer.setEmail(blankToNull(request.getSalonEmail()));
        }
        if (request.getWhatsapp() != null) {
            dealer.setWhatsapp(blankToNull(request.getWhatsapp()));
        }
        if (request.getWorkingHours() != null) {
            dealer.setWorkingHours(blankToNull(request.getWorkingHours()));
        }
        if (request.getOffersFinancing() != null) {
            dealer.setOffersFinancing(request.getOffersFinancing());
        }
        if (request.getOffersTradeIn() != null) {
            dealer.setOffersTradeIn(request.getOffersTradeIn());
        }
        if (request.getOffersWarranty() != null) {
            dealer.setOffersWarranty(request.getOffersWarranty());
        }
        if (request.getOffersTestDrive() != null) {
            dealer.setOffersTestDrive(request.getOffersTestDrive());
        }
        if (request.getTaxId() != null || request.getBusinessRegNo() != null) {
            verificationRepository.findFirstByDealerIdOrderByCreatedAtDesc(dealer.getId())
                    .ifPresentOrElse(ver -> {
                        if (request.getTaxId() != null) {
                            ver.setTaxId(blankToNull(request.getTaxId()));
                        }
                        if (request.getBusinessRegNo() != null) {
                            ver.setBusinessRegNo(blankToNull(request.getBusinessRegNo()));
                        }
                        verificationRepository.save(ver);
                    }, () -> {
                        if ((request.getTaxId() != null && !request.getTaxId().isBlank())
                                || (request.getBusinessRegNo() != null && !request.getBusinessRegNo().isBlank())) {
                            DealerVerificationRequest ver = DealerVerificationRequest.builder()
                                    .dealer(dealer)
                                    .taxId(blankToNull(request.getTaxId()))
                                    .businessRegNo(blankToNull(request.getBusinessRegNo()))
                                    .status("APPROVED")
                                    .build();
                            verificationRepository.save(ver);
                        }
                    });
        }

        userRepository.save(user);
        Dealer saved = dealerRepository.saveAndFlush(dealer);
        if (officialChanged) {
            // Rəsmi follows the flag AND the make grants (before 2026-11-14: every in-stock make)
            dealerSalonService.syncOfficialFlags(saved);
            revalidateDealerListings(saved.getId());
        }
        return mapDealer(saved);
    }

    /**
     * Deletes the salon through the same purge as account deletion: every listing leaves the
     * public cache and storage, then the owner account and (cascade) the salon go. Team members
     * fall back to buyers. Before 2026-11-14 the rows were dropped directly — listing photos
     * stayed in storage, cached pages showed deleted cars, and an owner with an older rejected
     * application could not be deleted at all (foreign key).
     */
    @Transactional
    public void deleteDealer(Long id) {
        Dealer dealer = getDealerOrThrow(id);
        User owner = dealer.getUser();
        dealerOperatorRepository.findByDealerIdAndStatusOrderByCreatedAtAsc(
                        dealer.getId(), com.cars.dealer.DealerOperator.Status.ACTIVE)
                .forEach(member -> {
                    User u = member.getUser();
                    if (u.getRole() == Role.DEALER) {
                        u.setRole(Role.BUYER);
                        userRepository.save(u);
                    }
                });
        log.warn("Deleting dealer {} ({}) with owner account {}", dealer.getId(), dealer.getCompanyName(), owner.getId());
        // purges the salon's listings (it finds them through the dealer, so the dealer row must
        // still exist), then deletes the owner — the database cascades the salon itself
        userDataDeletionService.purgeUserData(owner);
    }

    private void revalidateDealerListings(Long dealerId) {
        carRepository.findByDealerId(dealerId, org.springframework.data.domain.Pageable.unpaged())
                .forEach(frontendRevalidateService::revalidateCarListing);
    }

    /** Login phone in its one stored spelling, not used by another account. */
    private String requireFreeLoginPhone(String raw, Long selfId) {
        String phone = com.cars.common.AzPhone.normalize(raw == null ? null : raw.trim());
        if (phone == null || !phone.matches("^\\+994\\d{9}$")) {
            throw ApiErrors.badRequest(ErrorCode.VALIDATION_PHONE);
        }
        userRepository.findByPhone(phone)
                .filter(other -> !other.getId().equals(selfId))
                .ifPresent(other -> {
                    throw ApiErrors.badRequest(ErrorCode.AUTH_PHONE_IN_USE);
                });
        return phone;
    }

    // ─────────────────────────────────────────────
    // USERS
    // ─────────────────────────────────────────────

    public Page<AdminUserResponse> getUsers(String search, Pageable pageable) {
        Specification<User> spec = AdminSpecifications.users(search);
        return userRepository.findAll(spec, pageable).map(AdminUserResponse::from);
    }

    public AdminUserResponse getUser(Long id) {
        return AdminUserResponse.from(getUserOrThrow(id));
    }

    @Transactional
    public AdminUserResponse toggleUserEnabled(Long id, boolean enabled, Long adminUserId) {
        User user = getUserOrThrow(id);
        if (user.getRole() == com.cars.user.Role.ADMIN) {
            throw ApiErrors.badRequest(ErrorCode.ADMIN_MANAGE_VIA_ADMIN_USERS);
        }
        log.info("Admin {} {} user {}", adminUserId, enabled ? "enabled" : "disabled", id);
        user.setEnabled(enabled);
        if (!enabled) {
            refreshTokenService.revokeAllForUser(user.getId());
        } else {
            // ListingAbuseGuard's auto-disable (3 abuse strikes) sets both `enabled=false`
            // and `disabled=true`; re-enabling here must clear both, or an admin "reinstate"
            // silently does nothing — the user stays blocked from creating listings since
            // ListingAbuseGuard#assertCanCreate checks `disabled` independently of `enabled`.
            user.setDisabled(false);
        }
        return AdminUserResponse.from(userRepository.save(user));
    }

    @Transactional
    public AdminUserResponse createUser(AdminCreateUserRequest request) {
        if (request.getRole() == Role.ADMIN) {
            throw ApiErrors.badRequest(ErrorCode.ADMIN_MANAGE_VIA_ADMIN_USERS);
        }
        if (userRepository.existsByEmail(request.getEmail().trim().toLowerCase())) {
            throw ApiErrors.badRequest(ErrorCode.AUTH_EMAIL_IN_USE);
        }

        User user = User.builder()
                .firstName(request.getFirstName().trim())
                .lastName(request.getLastName().trim())
                .email(request.getEmail().trim().toLowerCase())
                .phone(request.getPhone().trim())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(request.getRole())
                .build();
        user = userRepository.save(user);

        if (user.getRole() == Role.DEALER) {
            Dealer dealer = Dealer.builder()
                    .companyName(request.getCompanyName().trim())
                    .user(user)
                    .build();
            dealerRepository.save(dealer);
        }

        return AdminUserResponse.from(userRepository.findById(user.getId()).orElseThrow());
    }

    @Transactional
    public AdminUserResponse updateUser(Long id, AdminUpdateUserRequest request) {
        User user = getUserOrThrow(id);
        if (user.getRole() == Role.ADMIN) {
            throw ApiErrors.badRequest(ErrorCode.ADMIN_MANAGE_VIA_ADMIN_USERS);
        }
        if (request.getRole() == Role.ADMIN) {
            throw ApiErrors.badRequest(ErrorCode.ADMIN_CANNOT_ASSIGN_ADMIN_ROLE);
        }

        if (request.getFirstName() != null && !request.getFirstName().isBlank()) {
            user.setFirstName(request.getFirstName().trim());
        }
        if (request.getLastName() != null && !request.getLastName().isBlank()) {
            user.setLastName(request.getLastName().trim());
        }
        if (request.getEmail() != null && !request.getEmail().isBlank()) {
            String email = request.getEmail().trim().toLowerCase();
            if (!email.equals(user.getEmail()) && userRepository.existsByEmail(email)) {
                throw ApiErrors.badRequest(ErrorCode.AUTH_EMAIL_IN_USE);
            }
            user.setEmail(email);
        }
        if (request.getPhone() != null && !request.getPhone().isBlank()) {
            user.setPhone(request.getPhone().trim());
        }
        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            user.setPassword(passwordEncoder.encode(request.getPassword()));
            refreshTokenService.revokeAllForUser(user.getId());
        }
        if (request.getEnabled() != null) {
            user.setEnabled(request.getEnabled());
            if (!request.getEnabled()) {
                refreshTokenService.revokeAllForUser(user.getId());
            }
        }
        if (request.getRole() != null && request.getRole() != user.getRole()) {
            if (user.getRole() == Role.DEALER && request.getRole() == Role.BUYER) {
                if (user.getDealer() != null) {
                    dealerRepository.delete(user.getDealer());
                }
            } else if (request.getRole() == Role.DEALER && user.getRole() == Role.BUYER) {
                if (user.getDealer() == null) {
                    dealerRepository.save(Dealer.builder()
                            .companyName(user.getFirstName() + " " + user.getLastName())
                            .user(user)
                            .build());
                }
            }
            user.setRole(request.getRole());
        }

        return AdminUserResponse.from(userRepository.save(user));
    }

    @Transactional
    public void deleteUser(Long id, Long adminUserId) {
        User user = getUserOrThrow(id);
        if (user.getRole() == Role.ADMIN) {
            throw ApiErrors.badRequest(ErrorCode.ADMIN_MANAGE_VIA_ADMIN_USERS);
        }
        // The row is hard-purged below (GDPR-style deletion, see UserDataDeletionService) —
        // unlike approveCar/rejectCar's ai_moderation_events trail, there's no surviving row
        // to attribute this to afterward, so a structured log line is the only audit trail
        // for "which admin deleted this account" that can exist once it's gone.
        log.warn("Admin {} deleted user {} ({})", adminUserId, id, user.getEmail());
        userDataDeletionService.purgeUserData(user);
    }

    // ─────────────────────────────────────────────
    // VERIFICATION REQUESTS
    // ─────────────────────────────────────────────

    public Page<AdminVerificationRequestResponse> getVerificationRequests(String status, Pageable pageable) {
        return verificationRepository.findByStatusOrderByCreatedAtAsc(status, pageable)
                .map(AdminVerificationRequestResponse::from);
    }

    @Transactional
    public AdminVerificationRequestResponse approveVerificationRequest(Long id, User admin) {
        DealerVerificationRequest req = getVerificationRequestOrThrow(id);
        if (!"PENDING".equals(req.getStatus())) {
            throw ApiErrors.conflict(ErrorCode.VERIFICATION_NOT_PENDING);
        }
        Long dealerId = req.getDealer().getId();
        // Bridge legacy verification-only rows into salon moderation state
        Dealer dealer = getDealerOrThrow(dealerId);
        if (dealer.getSalonStatus() != SalonStatus.PENDING_REVIEW
                && dealer.getProfileChangeStatus() != ProfileChangeStatus.PENDING) {
            if (dealer.getPendingProfile() == null) {
                SalonProfileData pending = com.cars.dealer.dto.DealerSalonResponse.publishedFrom(dealer);
                pending.setAddress(req.getShowroomAddress());
                pending.setBusinessRegNo(req.getBusinessRegNo());
                pending.setTaxId(req.getTaxId());
                pending.setDocuments(req.getDocuments());
                dealer.setPendingProfile(pending);
            }
            dealer.setSalonStatus(SalonStatus.PENDING_REVIEW);
            dealerRepository.save(dealer);
        }
        dealerSalonService.approve(dealerId, admin);
        DealerVerificationRequest refreshed = getVerificationRequestOrThrow(id);
        return AdminVerificationRequestResponse.from(refreshed);
    }

    @Transactional
    public AdminVerificationRequestResponse rejectVerificationRequest(
            Long id, String reason, User admin
    ) {
        DealerVerificationRequest req = getVerificationRequestOrThrow(id);
        if (!"PENDING".equals(req.getStatus())) {
            throw ApiErrors.conflict(ErrorCode.VERIFICATION_NOT_PENDING);
        }
        Long dealerId = req.getDealer().getId();
        Dealer dealer = getDealerOrThrow(dealerId);
        if (dealer.getSalonStatus() != SalonStatus.PENDING_REVIEW
                && dealer.getProfileChangeStatus() != ProfileChangeStatus.PENDING) {
            dealer.setSalonStatus(SalonStatus.PENDING_REVIEW);
            dealerRepository.save(dealer);
        }
        dealerSalonService.reject(dealerId, reason, admin);
        DealerVerificationRequest refreshed = getVerificationRequestOrThrow(id);
        return AdminVerificationRequestResponse.from(refreshed);
    }

    public Page<com.cars.dealer.dto.AdminSalonReviewResponse> getSalonReviews(Pageable pageable) {
        return dealerSalonService.findPendingReviewResponses(pageable);
    }

    public java.util.List<Long> getPendingSalonReviewIds() {
        return dealerRepository.findPendingSalonReviewIds();
    }

    @Transactional
    public com.cars.dealer.dto.DealerSalonResponse approveSalonReview(Long dealerId, User admin) {
        return dealerSalonService.approve(dealerId, admin);
    }

    @Transactional
    public com.cars.dealer.dto.DealerSalonResponse rejectSalonReview(Long dealerId, String reason, User admin) {
        return dealerSalonService.reject(dealerId, reason, admin);
    }

    private DealerVerificationRequest getVerificationRequestOrThrow(Long id) {
        return verificationRepository.findById(id)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.VERIFICATION_NOT_FOUND, "id", id));
    }

    // ─────────────────────────────────────────────
    // STATISTICS
    // ─────────────────────────────────────────────

    public AdminStatsResponse getStats() {
        long totalListings = carRepository.count();
        long pendingModeration = carRepository.countByStatus(CarStatus.PENDING_REVIEW);
        long activeListings = carRepository.countByStatus(CarStatus.ACTIVE);
        long totalDealers = dealerRepository.count();
        long verifiedDealers = dealerRepository.countByVerified(true);
        long totalUsers = userRepository.count();

        List<AdminStatsResponse.MonthlyCount> monthlyListings =
                toMonthlyCounts(carRepository.findMonthlyListingCounts(12));
        List<AdminStatsResponse.MonthlyCount> monthlyDealers =
                toMonthlyCounts(dealerRepository.findMonthlyDealerCounts(12));

        Map<String, Long> fuelDist = new LinkedHashMap<>();
        carRepository.findFuelTypeDistribution()
                .forEach(row -> fuelDist.put(String.valueOf(row[0]), ((Number) row[1]).longValue()));

        return AdminStatsResponse.builder()
                .totalListings(totalListings)
                .pendingModeration(pendingModeration)
                .activeListings(activeListings)
                .totalDealers(totalDealers)
                .verifiedDealers(verifiedDealers)
                .totalUsers(totalUsers)
                .monthlyListings(monthlyListings)
                .monthlyDealers(monthlyDealers)
                .fuelTypeDistribution(fuelDist)
                .build();
    }

    // ─────────────────────────────────────────────
    // Helpers
    // ─────────────────────────────────────────────

    private Car getCarOrThrow(Long id) {
        return carRepository.findById(id)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.CAR_NOT_FOUND, "id", id));
    }

    private Dealer getDealerOrThrow(Long id) {
        return dealerRepository.findById(id)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.DEALER_NOT_FOUND, "id", id));
    }

    private DealerBrandAuthorization getDealerBrandAuthorizationOrThrow(Long id) {
        return dealerBrandAuthorizationRepository.findById(id)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.DEALER_NOT_FOUND, "brandAuthorizationId", id));
    }

    private User getUserOrThrow(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.USER_NOT_FOUND, "id", id));
    }

    private AdminDealerResponse mapDealer(Dealer dealer) {
        long activeCars = carRepository.countByDealerIdAndStatus(dealer.getId(), CarStatus.ACTIVE);
        long totalCars = carRepository.countByDealerId(dealer.getId());
        AdminDealerResponse response = AdminDealerResponse.from(dealer, activeCars, totalCars);
        SalonProfileData published = response.getPublishedProfile();
        if (published != null) {
            verificationRepository.findFirstByDealerIdOrderByCreatedAtDesc(dealer.getId()).ifPresent(ver -> {
                if (published.getTaxId() == null || published.getTaxId().isBlank()) {
                    published.setTaxId(ver.getTaxId());
                }
                if (published.getBusinessRegNo() == null || published.getBusinessRegNo().isBlank()) {
                    published.setBusinessRegNo(ver.getBusinessRegNo());
                }
            });
        }
        return response;
    }

    private List<AdminStatsResponse.MonthlyCount> toMonthlyCounts(List<Object[]> rows) {
        return rows.stream()
                .map(row -> new AdminStatsResponse.MonthlyCount(
                        String.valueOf(row[0]),
                        ((Number) row[1]).longValue()
                ))
                .toList();
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
