package com.cars.dealer;

import com.cars.car.CarRepository;
import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.common.SlugService;
import com.cars.dealer.dto.AdminSalonReviewResponse;
import com.cars.dealer.dto.DealerSalonResponse;
import com.cars.dealer.dto.DealerVerificationStatusResponse;
import com.cars.dealer.dto.DealerVerificationSubmitRequest;
import com.cars.dealer.dto.SalonProfileRequest;
import com.cars.notification.NotificationService;
import com.cars.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@lombok.extern.slf4j.Slf4j
@Service
@RequiredArgsConstructor
public class DealerSalonService {

    private final DealerRepository dealerRepository;
    private final DealerBrandAuthorizationRepository dealerBrandAuthorizationRepository;
    private final DealerVerificationRepository verificationRepository;
    private final CarRepository carRepository;
    private final SlugService slugService;
    private final NotificationService notificationService;
    private final com.cars.media.MediaService mediaService;
    private final DealerAccessService dealerAccessService;

    @Transactional(readOnly = true)
    public DealerSalonResponse getSalon(Long userId) {
        Dealer dealer = requireDealer(userId);
        return forActor(toSalonResponse(dealer), dealer, userId);
    }

    /**
     * The action flags say what THIS user may do, not just what the salon's state allows: editing,
     * submitting and publishing need MANAGE, taking the salon offline needs OWN. Before 2026-11-14
     * they were state-only — a manager saw "Deaktiv et" (403 on click) and a seller an editable form.
     */
    private DealerSalonResponse forActor(DealerSalonResponse response, Dealer dealer, Long userId) {
        DealerTeamRole role = dealerAccessService.roleIn(dealer, userId).orElse(null);
        if (!DealerPermission.MANAGE.allows(role)) {
            response.setCanEdit(false);
            response.setCanSubmit(false);
            response.setCanActivate(false);
        }
        if (!DealerPermission.OWN.allows(role)) {
            response.setCanDeactivate(false);
        }
        return response;
    }

    /** Makes previously auto-granted as ORDER_LISTING on a business application.
     * Sifarişlə itself is no longer gated on this list (any live dealer may tick it);
     * the endpoint remains for older clients that still query it. */
    @Transactional(readOnly = true)
    public List<String> getOrderEligibleMakes(Long userId) {
        Dealer dealer = requireDealer(userId);
        if (!dealer.isSalonActive()) {
            return List.of();
        }
        return dealerBrandAuthorizationRepository.findByDealerIdOrderByMakeAsc(dealer.getId()).stream()
                .filter(authorization -> authorization.getStatus() == DealerBrandAuthorizationStatus.ACTIVE)
                .filter(authorization -> authorization.getAuthorizationType() == DealerBrandAuthorizationType.ORDER_LISTING)
                .map(DealerBrandAuthorization::getMake)
                .toList();
    }

    @Transactional
    public DealerSalonResponse saveDraft(Long userId, SalonProfileRequest request) {
        Dealer dealer = dealerAccessService.require(userId, DealerPermission.MANAGE);
        assertCanEdit(dealer);

        SalonProfileData pending = mergeRequest(dealer.getPendingProfile(), request, dealer, userId);
        dealer.setPendingProfile(pending);

        SalonStatus status = dealer.getSalonStatus() != null ? dealer.getSalonStatus() : SalonStatus.NONE;
        if (status == SalonStatus.NONE || status == SalonStatus.DRAFT) {
            dealer.setSalonStatus(SalonStatus.DRAFT);
            dealer.setProfileChangeStatus(ProfileChangeStatus.NONE);
        } else if (status == SalonStatus.READY || status == SalonStatus.ACTIVE) {
            // Keep as draft edit until submit; if previously rejected, clear reason on new edit
            if (dealer.getProfileChangeStatus() == ProfileChangeStatus.REJECTED) {
                dealer.setProfileRejectReason(null);
                dealer.setProfileChangeStatus(ProfileChangeStatus.NONE);
            }
        }

        return forActor(toSalonResponse(dealerRepository.save(dealer)), dealer, userId);
    }

    @Transactional
    public DealerSalonResponse submit(Long userId, SalonProfileRequest request) {
        Dealer dealer = dealerAccessService.require(userId, DealerPermission.MANAGE);
        assertCanEdit(dealer);

        SalonProfileData pending = mergeRequest(dealer.getPendingProfile(), request, dealer, userId);
        // Same minimal gate as activate(): a name and a phone. Logo/cover are optional —
        // they fall back to the car glyph / name text everywhere, so they must never block
        // "Təsdiqə göndər" (product decision, 2026-09-04).
        requirePublishable(pending, dealer);
        requireFreeCompanyName(dealer, pending.getCompanyName());
        dealer.setPendingProfile(pending);

        SalonStatus status = dealer.getSalonStatus() != null ? dealer.getSalonStatus() : SalonStatus.NONE;

        if (status == SalonStatus.NONE || status == SalonStatus.DRAFT || status == SalonStatus.PENDING_REVIEW) {
            // First-time (or re-submit after reject → DRAFT)
            dealer.setSalonStatus(SalonStatus.PENDING_REVIEW);
            dealer.setProfileChangeStatus(ProfileChangeStatus.NONE);
            dealer.setProfileRejectReason(null);
            ensureVerificationRequest(dealer, pending);
            ensureSlug(dealer);
        } else if (status == SalonStatus.READY || status == SalonStatus.ACTIVE) {
            dealer.setProfileChangeStatus(ProfileChangeStatus.PENDING);
            dealer.setProfileRejectReason(null);
        } else {
            throw ApiErrors.conflict(ErrorCode.SALON_PENDING_REVIEW);
        }

        return forActor(toSalonResponse(dealerRepository.save(dealer)), dealer, userId);
    }

    @Transactional
    public DealerSalonResponse activate(Long userId) {
        Dealer dealer = dealerAccessService.require(userId, DealerPermission.MANAGE);
        if (dealer.getSalonStatus() != SalonStatus.READY) {
            throw ApiErrors.conflict(ErrorCode.SALON_NOT_READY);
        }
        if (dealer.getProfileChangeStatus() == ProfileChangeStatus.PENDING) {
            throw ApiErrors.conflict(ErrorCode.SALON_PROFILE_PENDING);
        }
        // Publishing is intentionally low-friction: a name and a reachable phone are enough.
        // Missing logo/cover fall back to the car glyph / name text on every public surface.
        requirePublishable(DealerSalonResponse.publishedFrom(dealer), dealer);
        markActive(dealer);
        Dealer saved = dealerRepository.saveAndFlush(dealer);
        syncListingShowroomFlags(saved);
        return forActor(toSalonResponse(saved), dealer, userId);
    }

    /**
     * Admin "approve &amp; publish now" path for a freshly-seeded business application: the
     * salon is already at {@link SalonStatus#READY}, so this just runs the same minimal gate
     * and flips it live. Returns {@code false} (leaving it READY for the owner to publish)
     * when the minimal data isn't there yet.
     */
    @Transactional
    public boolean publishSeededSalon(Dealer dealer) {
        if (dealer.getSalonStatus() != SalonStatus.READY) {
            return dealer.getSalonStatus() == SalonStatus.ACTIVE;
        }
        try {
            requirePublishable(DealerSalonResponse.publishedFrom(dealer), dealer);
        } catch (RuntimeException incomplete) {
            // not an error — the owner publishes later; keep the reason for whoever asks why
            log.info("Salon of dealer {} left READY on approval, not publishable yet: {}",
                    dealer.getId(), incomplete.getMessage());
            return false;
        }
        markActive(dealer);
        Dealer saved = dealerRepository.saveAndFlush(dealer);
        syncListingShowroomFlags(saved);
        return true;
    }

    // Publishing a salon (self-service) and being trust-verified are separate concepts —
    // `verified` is the admin-only trust flag (see approve()/adminMarkReady()) used to gate
    // automatic moderation; it must never be granted just by a dealer completing their own
    // profile and clicking publish (istifadəçi, 2026-09-18: "Etibarlı satıcı yalnız admin
    // tərəfindən verilə bilər").
    private void markActive(Dealer dealer) {
        dealer.setSalonStatus(SalonStatus.ACTIVE);
        ensureSlug(dealer);
    }

    @Transactional
    public DealerSalonResponse deactivate(Long userId) {
        // Taking the salon offline is the owner's call only (team permissions, 2026-11-05).
        Dealer dealer = dealerAccessService.require(userId, DealerPermission.OWN);
        if (dealer.getSalonStatus() != SalonStatus.ACTIVE) {
            throw ApiErrors.conflict(ErrorCode.SALON_NOT_ACTIVE);
        }

        dealer.setSalonStatus(SalonStatus.READY);
        Dealer saved = dealerRepository.saveAndFlush(dealer);
        carRepository.clearShowroomForDealer(saved.getId());
        carRepository.clearOfficialForDealer(saved.getId());
        return forActor(toSalonResponse(saved), dealer, userId);
    }

    @Transactional(readOnly = true)
    public Page<Dealer> findPendingReviews(Pageable pageable) {
        return dealerRepository.findPendingSalonReviews(pageable);
    }

    @Transactional(readOnly = true)
    public Page<AdminSalonReviewResponse> findPendingReviewResponses(Pageable pageable) {
        return findPendingReviews(pageable).map(this::toReviewResponse);
    }

    private DealerSalonResponse toSalonResponse(Dealer dealer) {
        DealerSalonResponse response = DealerSalonResponse.from(dealer);
        applyVerificationFields(response.getPublished(), dealer.getId());
        hydrateMissingDocsAndIds(response.getPending(), response.getPublished());
        return response;
    }

    private AdminSalonReviewResponse toReviewResponse(Dealer dealer) {
        AdminSalonReviewResponse response = AdminSalonReviewResponse.from(dealer);
        applyVerificationFields(response.getPublished(), dealer.getId());
        // Pending edits that omitted documents must not look like a delete in the admin diff
        hydrateMissingDocsAndIds(response.getPending(), response.getPublished());
        // Ensure multi-cover lists are visible in admin even if only coverPhotoUrl was stored
        if (response.getPending() != null) {
            var covers = DealerSalonResponse.resolveCoverUrls(
                    response.getPending().getCoverPhotoUrls(),
                    response.getPending().getCoverPhotoUrl());
            response.getPending().setCoverPhotoUrls(covers);
            response.getPending().setCoverPhotoUrl(covers.isEmpty() ? null : covers.get(0));
        }
        return response;
    }

    /** taxId / regNo / documents live on verification rows, not dealer columns. */
    private void applyVerificationFields(SalonProfileData profile, Long dealerId) {
        if (profile == null || dealerId == null) {
            return;
        }
        latestVerification(dealerId).ifPresent(ver -> {
            if (isBlank(profile.getTaxId())) {
                profile.setTaxId(ver.getTaxId());
            }
            if (isBlank(profile.getBusinessRegNo())) {
                profile.setBusinessRegNo(ver.getBusinessRegNo());
            }
            if (profile.getDocuments() == null || profile.getDocuments().isEmpty()) {
                if (ver.getDocuments() != null && !ver.getDocuments().isEmpty()) {
                    profile.setDocuments(new ArrayList<>(ver.getDocuments()));
                }
            }
        });
    }

    private void hydrateMissingDocsAndIds(SalonProfileData pending, SalonProfileData published) {
        if (pending == null || published == null) {
            return;
        }
        if ((pending.getDocuments() == null || pending.getDocuments().isEmpty())
                && published.getDocuments() != null && !published.getDocuments().isEmpty()) {
            pending.setDocuments(new ArrayList<>(published.getDocuments()));
        }
        if (isBlank(pending.getTaxId()) && !isBlank(published.getTaxId())) {
            pending.setTaxId(published.getTaxId());
        }
        if (isBlank(pending.getBusinessRegNo()) && !isBlank(published.getBusinessRegNo())) {
            pending.setBusinessRegNo(published.getBusinessRegNo());
        }
    }

    private java.util.Optional<DealerVerificationRequest> latestVerification(Long dealerId) {
        return verificationRepository
                .findFirstByDealerIdAndStatusOrderByCreatedAtDesc(dealerId, "APPROVED")
                .or(() -> verificationRepository.findFirstByDealerIdOrderByCreatedAtDesc(dealerId));
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    @Transactional
    public DealerSalonResponse approve(Long dealerId, User admin) {
        Dealer dealer = requireDealerById(dealerId);
        SalonStatus status = dealer.getSalonStatus();

        if (dealer.getPendingProfile() != null) {
            requireFreeCompanyName(dealer, dealer.getPendingProfile().getCompanyName());
        }
        if (status == SalonStatus.PENDING_REVIEW) {
            // Submitting needs only a name and a phone (product decision 2026-09-04), so the
            // profile is approved on that. The verified trust badge is the heavier gate (logo +
            // cover): granted here only when the profile has them, otherwise later through the
            // admin's "Doğrula". Before 2026-11-14 approve demanded logo + cover outright, so a
            // profile the dealer was allowed to send could not be approved — only rejected.
            SalonProfileData submitted = dealer.getPendingProfile() != null
                    ? dealer.getPendingProfile()
                    : DealerSalonResponse.publishedFrom(dealer);
            boolean trustComplete = isCompleteProfile(submitted);
            preservePendingDocsFromPublished(dealer);
            applyPendingToPublished(dealer);
            dealer.setSalonStatus(SalonStatus.READY);
            if (trustComplete) {
                dealer.setVerified(true);
                dealer.setTier(DealerTier.TIER_2);
                dealer.setVerifiedAt(LocalDateTime.now());
                dealer.setVerifiedBy(admin);
            }
            dealer.setPendingProfile(null);
            dealer.setProfileChangeStatus(ProfileChangeStatus.NONE);
            dealer.setProfileRejectReason(null);
            ensureSlug(dealer);
            markVerificationApproved(dealer, admin);
            Dealer saved = dealerRepository.save(dealer);
            if (trustComplete) {
                notificationService.dealerVerified(saved.getUser().getId(), saved.getCompanyName());
            } else {
                notificationService.dealerProfileChangeApproved(saved.getUser().getId(), saved.getCompanyName());
            }
            return toSalonResponse(saved);
        }

        if (dealer.getProfileChangeStatus() == ProfileChangeStatus.PENDING) {
            preservePendingDocsFromPublished(dealer);
            applyPendingToPublished(dealer);
            dealer.setPendingProfile(null);
            dealer.setProfileChangeStatus(ProfileChangeStatus.NONE);
            dealer.setProfileRejectReason(null);
            ensureSlug(dealer);
            Dealer saved = dealerRepository.saveAndFlush(dealer);
            if (saved.getSalonStatus() == SalonStatus.ACTIVE) {
                syncListingShowroomFlags(saved);
            }
            notificationService.dealerProfileChangeApproved(saved.getUser().getId(), saved.getCompanyName());
            return toSalonResponse(saved);
        }

        throw ApiErrors.conflict(ErrorCode.SALON_NO_PENDING);
    }

    @Transactional
    public DealerSalonResponse reject(Long dealerId, String reason, User admin) {
        Dealer dealer = requireDealerById(dealerId);
        SalonStatus status = dealer.getSalonStatus();

        if (status == SalonStatus.PENDING_REVIEW) {
            dealer.setSalonStatus(SalonStatus.DRAFT);
            dealer.setProfileChangeStatus(ProfileChangeStatus.REJECTED);
            dealer.setProfileRejectReason(reason);
            markVerificationRejected(dealer, reason, admin);
            Dealer saved = dealerRepository.save(dealer);
            notificationService.dealerVerificationRejected(saved.getUser().getId(), reason);
            return toSalonResponse(saved);
        }

        if (dealer.getProfileChangeStatus() == ProfileChangeStatus.PENDING) {
            dealer.setProfileChangeStatus(ProfileChangeStatus.REJECTED);
            dealer.setProfileRejectReason(reason);
            Dealer saved = dealerRepository.save(dealer);
            notificationService.dealerVerificationRejected(saved.getUser().getId(), reason);
            return toSalonResponse(saved);
        }

        throw ApiErrors.conflict(ErrorCode.SALON_NO_PENDING);
    }

    /**
     * Admin direct verify (legacy) — marks READY so dealer can activate,
     * or ACTIVE if already verified for backward compatibility with one-click verify.
     */
    @Transactional
    public void adminMarkReady(Dealer dealer, User admin, DealerTier tier, boolean activateImmediately) {
        requireCompleteProfile(DealerSalonResponse.publishedFrom(dealer));
        dealer.setVerified(true);
        dealer.setTier(tier != null ? tier : DealerTier.TIER_2);
        dealer.setVerifiedAt(LocalDateTime.now());
        dealer.setVerifiedBy(admin);
        ensureSlug(dealer);
        if (activateImmediately) {
            dealer.setSalonStatus(SalonStatus.ACTIVE);
            dealerRepository.saveAndFlush(dealer);
            syncListingShowroomFlags(dealer);
        } else {
            dealer.setSalonStatus(SalonStatus.READY);
            dealerRepository.save(dealer);
        }
    }

    private void applyPendingToPublished(Dealer dealer) {
        SalonProfileData pending = dealer.getPendingProfile();
        if (pending == null) {
            pending = DealerSalonResponse.publishedFrom(dealer);
            var latestVer = verificationRepository.findFirstByDealerIdOrderByCreatedAtDesc(dealer.getId());
            if (latestVer.isPresent() && latestVer.get().getShowroomAddress() != null) {
                pending.setAddress(latestVer.get().getShowroomAddress());
            }
            dealer.setPendingProfile(pending);
        }
        final SalonProfileData p = pending;
        if (p.getCompanyName() != null && !p.getCompanyName().isBlank()) {
            dealer.setCompanyName(p.getCompanyName().trim());
        }
        if (p.getDescription() != null) dealer.setDescription(blankToNull(p.getDescription()));
        if (p.getTagline() != null) dealer.setTagline(blankToNull(p.getTagline()));
        if (p.getLogoUrl() != null) dealer.setLogoUrl(blankToNull(p.getLogoUrl()));
        List<String> covers = DealerSalonResponse.resolveCoverUrls(p.getCoverPhotoUrls(), p.getCoverPhotoUrl());
        if (p.getCoverPhotoUrls() != null || p.getCoverPhotoUrl() != null) {
            dealer.setCoverPhotoUrls(covers);
            dealer.setCoverPhotoUrl(covers.isEmpty() ? null : covers.get(0));
        }
        if (p.getWebsite() != null) dealer.setWebsite(blankToNull(p.getWebsite()));
        if (p.getAddresses() != null && !p.getAddresses().isEmpty()) {
            dealer.setAddresses(p.getAddresses());
            dealer.setAddress(blankToNull(p.getAddresses().get(0)));
        } else if (p.getAddress() != null) {
            dealer.setAddress(blankToNull(p.getAddress()));
        }
        if (p.getCity() != null) dealer.setCity(blankToNull(p.getCity()));
        if (p.getPhone() != null) dealer.setPhone(blankToNull(p.getPhone()));
        if (p.getEmail() != null) dealer.setEmail(blankToNull(p.getEmail()));
        if (p.getWhatsapp() != null) dealer.setWhatsapp(blankToNull(p.getWhatsapp()));
        if (p.getWorkingHours() != null) dealer.setWorkingHours(blankToNull(p.getWorkingHours()));
        if (p.getOffersFinancing() != null) dealer.setOffersFinancing(p.getOffersFinancing());
        if (p.getOffersTradeIn() != null) dealer.setOffersTradeIn(p.getOffersTradeIn());
        if (p.getOffersWarranty() != null) dealer.setOffersWarranty(p.getOffersWarranty());
        if (p.getOffersTestDrive() != null) dealer.setOffersTestDrive(p.getOffersTestDrive());

        // Keep VOEN / reg no / docs on the latest verification row (no dealer columns for these)
        latestVerification(dealer.getId()).ifPresent(ver -> {
            boolean dirty = false;
            if (p.getTaxId() != null) {
                ver.setTaxId(blankToNull(p.getTaxId()));
                dirty = true;
            }
            if (p.getBusinessRegNo() != null) {
                ver.setBusinessRegNo(blankToNull(p.getBusinessRegNo()));
                dirty = true;
            }
            // Never wipe gallery with an accidental empty pending list
            if (p.getDocuments() != null && !p.getDocuments().isEmpty()) {
                ver.setDocuments(new ArrayList<>(p.getDocuments()));
                dirty = true;
            }
            if (dirty) {
                verificationRepository.save(ver);
            }
        });
    }

    /** Before approving a profile change, keep existing gallery if pending omitted it. */
    private void preservePendingDocsFromPublished(Dealer dealer) {
        SalonProfileData published = DealerSalonResponse.publishedFrom(dealer);
        applyVerificationFields(published, dealer.getId());
        hydrateMissingDocsAndIds(dealer.getPendingProfile(), published);
    }

    private SalonProfileData mergeRequest(SalonProfileData existing, SalonProfileRequest request, Dealer dealer,
                                          Long actingUserId) {
        SalonProfileData base = existing != null ? existing : DealerSalonResponse.publishedFrom(dealer);
        if (existing == null) {
            // publishedFrom() shows the owner's login phone when the salon has none — a display
            // fallback only. Before 2026-11-14 it was copied into the draft and, on approval,
            // stored as the salon's own number (DEALERS.md §3: never merged).
            base.setPhone(dealer.getPhone());
        }
        applyVerificationFields(base, dealer.getId());

        List<String> covers;
        if (request.getCoverPhotoUrls() != null) {
            covers = DealerSalonResponse.resolveCoverUrls(request.getCoverPhotoUrls(), null);
        } else if (request.getCoverPhotoUrl() != null) {
            covers = DealerSalonResponse.resolveCoverUrls(null, request.getCoverPhotoUrl());
        } else {
            covers = DealerSalonResponse.resolveCoverUrls(base.getCoverPhotoUrls(), base.getCoverPhotoUrl());
        }

        // Preserve legacy imports, but validate every newly attached cover independently of client mediaType.
        var trustedCovers = new java.util.HashSet<>(DealerSalonResponse.resolveCoverUrls(base.getCoverPhotoUrls(), base.getCoverPhotoUrl()));
        trustedCovers.addAll(DealerSalonResponse.resolveCoverUrls(dealer.getCoverPhotoUrls(), dealer.getCoverPhotoUrl()));
        // A new file is the acting member's own upload — the owner's or a manager's (team,
        // 2026-11-05). Before 2026-11-14 it was checked against the owner only, so a manager's
        // new logo, cover or document was refused.
        for (String cover : covers) {
            if (!trustedCovers.contains(cover)) mediaService.confirmUpload(actingUserId, cover, "COVER");
        }

        // the logo was stored as a free string — any URL, another user's file (MEDIA-SEC-007);
        // a new one must be this salon member's own confirmed upload
        Long ownerId = actingUserId;
        String newLogo = request.getLogoUrl() == null ? null : request.getLogoUrl().trim();
        if (newLogo != null && !newLogo.isEmpty()
                && !newLogo.equals(base.getLogoUrl()) && !newLogo.equals(dealer.getLogoUrl())) {
            mediaService.requireOwnConfirmedUpload(ownerId, newLogo, java.util.Set.of("LOGO"));
        }

        List<String> addresses;
        if (request.getAddresses() != null) {
            addresses = DealerSalonResponse.resolveAddressList(request.getAddresses(), null);
        } else if (request.getAddress() != null) {
            addresses = DealerSalonResponse.resolveAddressList(null, request.getAddress());
        } else {
            addresses = DealerSalonResponse.resolveAddressList(base.getAddresses(), base.getAddress());
        }

        SalonProfileData.SalonProfileDataBuilder b = SalonProfileData.builder()
                .companyName(coalesce(request.getCompanyName(), base.getCompanyName(), dealer.getCompanyName()))
                .description(coalesce(request.getDescription(), base.getDescription()))
                .tagline(request.getTagline() != null ? blankToNull(request.getTagline()) : base.getTagline())
                .logoUrl(coalesce(request.getLogoUrl(), base.getLogoUrl()))
                .coverPhotoUrl(covers.isEmpty() ? null : covers.get(0))
                .coverPhotoUrls(new ArrayList<>(covers))
                .website(coalesce(request.getWebsite(), base.getWebsite()))
                .address(addresses.isEmpty() ? null : addresses.get(0))
                .addresses(new ArrayList<>(addresses))
                .city(coalesce(request.getCity(), base.getCity()))
                .phone(coalesce(request.getPhone(), base.getPhone()))
                .email(coalesce(request.getEmail(), base.getEmail()))
                .whatsapp(coalesce(request.getWhatsapp(), base.getWhatsapp()))
                .workingHours(coalesce(request.getWorkingHours(), base.getWorkingHours()))
                .offersFinancing(request.getOffersFinancing() != null
                        ? request.getOffersFinancing()
                        : base.getOffersFinancing())
                .offersTradeIn(request.getOffersTradeIn() != null
                        ? request.getOffersTradeIn()
                        : base.getOffersTradeIn())
                .offersWarranty(request.getOffersWarranty() != null
                        ? request.getOffersWarranty()
                        : base.getOffersWarranty())
                .offersTestDrive(request.getOffersTestDrive() != null
                        ? request.getOffersTestDrive()
                        : base.getOffersTestDrive())
                .businessRegNo(coalesce(request.getBusinessRegNo(), base.getBusinessRegNo()))
                .taxId(coalesce(request.getTaxId(), base.getTaxId()));

        List<String> docs;
        if (request.getDocuments() != null && !request.getDocuments().isEmpty()) {
            List<String> knownDocs = base.getDocuments() == null ? List.of() : base.getDocuments();
            for (String doc : request.getDocuments()) {
                if (doc != null && !doc.isBlank() && !knownDocs.contains(doc)) {
                    mediaService.requireOwnConfirmedUpload(ownerId, doc.trim(), java.util.Set.of("DOCUMENT"));
                }
            }
            docs = new ArrayList<>(request.getDocuments());
        } else if (base.getDocuments() != null && !base.getDocuments().isEmpty()) {
            // Keep prior verification docs when client omits/empties by accident
            docs = new ArrayList<>(base.getDocuments());
        } else {
            docs = new ArrayList<>();
        }
        b.documents(docs);
        return b.build();
    }

    private void ensureVerificationRequest(Dealer dealer, SalonProfileData pending) {
        var existingPending = verificationRepository
                .findFirstByDealerIdAndStatusOrderByCreatedAtDesc(dealer.getId(), "PENDING");
        if (existingPending.isPresent()) {
            DealerVerificationRequest ver = existingPending.get();
            if (pending.getAddress() != null) ver.setShowroomAddress(pending.getAddress());
            if (pending.getBusinessRegNo() != null) ver.setBusinessRegNo(pending.getBusinessRegNo());
            if (pending.getTaxId() != null) ver.setTaxId(pending.getTaxId());
            if (pending.getDocuments() != null && !pending.getDocuments().isEmpty()) {
                ver.setDocuments(new ArrayList<>(pending.getDocuments()));
            }
            verificationRepository.save(ver);
            return;
        }
        DealerVerificationRequest verReq = DealerVerificationRequest.builder()
                .dealer(dealer)
                .showroomAddress(pending.getAddress())
                .businessRegNo(pending.getBusinessRegNo())
                .taxId(pending.getTaxId())
                .documents(pending.getDocuments() != null ? new ArrayList<>(pending.getDocuments()) : new ArrayList<>())
                .build();
        verificationRepository.save(verReq);
    }

    private void markVerificationApproved(Dealer dealer, User admin) {
        verificationRepository.findFirstByDealerIdOrderByCreatedAtDesc(dealer.getId())
                .filter(r -> "PENDING".equals(r.getStatus()))
                .ifPresent(r -> {
                    r.setStatus("APPROVED");
                    r.setReviewedBy(admin);
                    r.setReviewedAt(LocalDateTime.now());
                    verificationRepository.save(r);
                });
    }

    private void markVerificationRejected(Dealer dealer, String reason, User admin) {
        verificationRepository.findFirstByDealerIdOrderByCreatedAtDesc(dealer.getId())
                .filter(r -> "PENDING".equals(r.getStatus()))
                .ifPresent(r -> {
                    r.setStatus("REJECTED");
                    r.setRejectionReason(reason);
                    r.setReviewedBy(admin);
                    r.setReviewedAt(LocalDateTime.now());
                    verificationRepository.save(r);
                });
    }

    private void ensureSlug(Dealer dealer) {
        if (dealer.getSlug() == null || dealer.getSlug().isBlank()) {
            dealer.setSlug(slugService.generateDealerSlug(dealer.getCompanyName(), dealer.getId()));
        }
    }

    private void assertCanEdit(Dealer dealer) {
        if (dealer.getSalonStatus() == SalonStatus.PENDING_REVIEW) {
            throw ApiErrors.conflict(ErrorCode.SALON_PENDING_REVIEW);
        }
        if (dealer.getProfileChangeStatus() == ProfileChangeStatus.PENDING) {
            throw ApiErrors.conflict(ErrorCode.SALON_PROFILE_PENDING);
        }
    }

    /**
     * Heavier gate used only by the admin {@code verified}-trust-badge review ({@link #approve}
     * and {@link #adminMarkReady}) — a logo and cover are reasonable to ask for before granting
     * that badge. NOT used by {@link #submit}/{@link #activate} any more; see
     * {@link #requirePublishable}.
     */
    private static boolean isCompleteProfile(SalonProfileData profile) {
        return profile != null && profile.getCompanyName() != null && !profile.getCompanyName().isBlank()
                && profile.getLogoUrl() != null && !profile.getLogoUrl().isBlank()
                && DealerSalonResponse.hasCover(profile);
    }

    private void requireCompleteProfile(SalonProfileData profile) {
        if (profile == null || profile.getCompanyName() == null || profile.getCompanyName().isBlank()) {
            throw ApiErrors.badRequest(ErrorCode.SALON_COMPANY_REQUIRED);
        }
        if (profile.getLogoUrl() == null || profile.getLogoUrl().isBlank()) {
            throw ApiErrors.badRequest(ErrorCode.SALON_LOGO_REQUIRED);
        }
        if (!DealerSalonResponse.hasCover(profile)) {
            throw ApiErrors.badRequest(ErrorCode.SALON_COVER_REQUIRED);
        }
    }

    /**
     * Gate for {@link #submit} and {@link #activate} — the two owner-facing actions that put
     * a salon in front of the admin/public. Deliberately minimal — a public name and a phone
     * customers can call. Everything else (logo, cover, address, hours, about) is optional
     * and has a graceful fallback on the public pages, so it must never block either action
     * (product decision, 2026-09-04). {@link #requireCompleteProfile} stays the (separate,
     * heavier) gate for the optional {@code verified}-trust-badge admin review — see
     * [[salon-review-vs-verify-systems]].
     */
    private void requirePublishable(SalonProfileData profile, Dealer dealer) {
        if (profile == null || profile.getCompanyName() == null || profile.getCompanyName().isBlank()) {
            throw ApiErrors.badRequest(ErrorCode.SALON_COMPANY_REQUIRED);
        }
        // The salon number is optional: buyers reach the owner's login phone when it is blank
        // (DEALERS.md §3), so only a salon with neither is unreachable.
        boolean salonPhone = profile.getPhone() != null && !profile.getPhone().isBlank();
        boolean loginPhone = dealer.getUser() != null && dealer.getUser().getPhone() != null
                && !dealer.getUser().getPhone().isBlank();
        if (!salonPhone && !loginPhone) {
            throw ApiErrors.badRequest(ErrorCode.SALON_PHONE_REQUIRED);
        }
    }

    /** One salon per public name — the rule the business application already enforces. */
    private void requireFreeCompanyName(Dealer dealer, String companyName) {
        if (companyName == null || companyName.isBlank()) {
            return;
        }
        String name = BusinessApplicationService.normalizeCompanyName(companyName);
        if (name.equalsIgnoreCase(BusinessApplicationService.normalizeCompanyName(dealer.getCompanyName()))) {
            return;
        }
        if (dealerRepository.existsByCompanyNameIgnoreCaseAndIdNot(name, dealer.getId())) {
            throw ApiErrors.badRequest(ErrorCode.DEALER_COMPANY_NAME_TAKEN);
        }
    }

    /** Salon chip = live dealer + in-stock listing. Physical building is not required. */
    private void syncListingShowroomFlags(Dealer dealer) {
        if (dealer.getSalonStatus() == SalonStatus.ACTIVE) {
            carRepository.markShowroomForDealer(dealer.getId());
            syncOfficialFlags(dealer);
        } else {
            carRepository.clearShowroomForDealer(dealer.getId());
            carRepository.clearOfficialForDealer(dealer.getId());
        }
    }

    /**
     * Rəsmi on the dealer's listings = live official dealer AND an ACTIVE official grant for the
     * listing's make. Cleared first so a make that lost its grant (or a dealer no longer
     * official) loses the badge; re-marked only where a grant exists.
     */
    @Transactional
    public void syncOfficialFlags(Dealer dealer) {
        // read before the bulk UPDATE: it clears the persistence context, detaching the dealer
        Long dealerId = dealer.getId();
        boolean official = dealer.getSalonStatus() == SalonStatus.ACTIVE && dealer.isOfficialRepresentative();
        carRepository.clearOfficialForDealer(dealerId);
        if (official) {
            carRepository.markOfficialForDealer(dealerId);
        }
    }

    @Transactional
    public DealerSalonResponse submitVerification(Long userId, DealerVerificationSubmitRequest request) {
        SalonProfileRequest salonReq = new SalonProfileRequest();
        salonReq.setAddress(request.getShowroomAddress());
        salonReq.setBusinessRegNo(request.getBusinessRegNo());
        salonReq.setTaxId(request.getTaxId());
        salonReq.setDocuments(request.getDocuments());
        return submit(userId, salonReq);
    }

    @Transactional(readOnly = true)
    public DealerVerificationStatusResponse getVerificationStatus(Long userId) {
        DealerSalonResponse salon = getSalon(userId);
        SalonProfileData pending = salon.getPending();
        SalonProfileData published = salon.getPublished();

        String status;
        if (salon.getSalonStatus() == SalonStatus.PENDING_REVIEW
                || salon.getProfileChangeStatus() == ProfileChangeStatus.PENDING) {
            status = "PENDING";
        } else if (salon.getProfileChangeStatus() == ProfileChangeStatus.REJECTED
                || (salon.getSalonStatus() == SalonStatus.DRAFT && salon.getProfileRejectReason() != null)) {
            status = "REJECTED";
        } else if (salon.getSalonStatus() == SalonStatus.READY
                || salon.getSalonStatus() == SalonStatus.ACTIVE) {
            status = "APPROVED";
        } else {
            return null;
        }

        SalonProfileData src = pending != null ? pending : published;
        return DealerVerificationStatusResponse.builder()
                .status(status)
                .showroomAddress(src != null ? src.getAddress() : null)
                .businessRegNo(src != null ? src.getBusinessRegNo() : null)
                .taxId(src != null ? src.getTaxId() : null)
                .documents(src != null ? src.getDocuments() : null)
                .rejectionReason(salon.getProfileRejectReason())
                // the admin trust flag — not "the salon is published" (before 2026-11-14)
                .dealerVerified(requireDealer(userId).isVerified())
                .build();
    }

    private Dealer requireDealer(Long userId) {
        return dealerRepository.findByUserId(userId)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.DEALER_NOT_FOUND, "userId", userId));
    }

    private Dealer requireDealerById(Long id) {
        return dealerRepository.findById(id)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.DEALER_NOT_FOUND, "id", id));
    }

    private static String coalesce(String... values) {
        for (String v : values) {
            if (v != null) return v;
        }
        return null;
    }

    private static String blankToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
