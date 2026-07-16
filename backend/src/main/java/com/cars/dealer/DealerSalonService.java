package com.cars.dealer;

import com.cars.car.CarRepository;
import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.common.SlugService;
import com.cars.dealer.dto.DealerSalonResponse;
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

@Service
@RequiredArgsConstructor
public class DealerSalonService {

    private final DealerRepository dealerRepository;
    private final DealerVerificationRepository verificationRepository;
    private final CarRepository carRepository;
    private final SlugService slugService;
    private final NotificationService notificationService;

    @Transactional(readOnly = true)
    public DealerSalonResponse getSalon(Long userId) {
        return DealerSalonResponse.from(requireDealer(userId));
    }

    @Transactional
    public DealerSalonResponse saveDraft(Long userId, SalonProfileRequest request) {
        Dealer dealer = requireDealer(userId);
        assertCanEdit(dealer);

        SalonProfileData pending = mergeRequest(dealer.getPendingProfile(), request, dealer);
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

        return DealerSalonResponse.from(dealerRepository.save(dealer));
    }

    @Transactional
    public DealerSalonResponse submit(Long userId, SalonProfileRequest request) {
        Dealer dealer = requireDealer(userId);
        assertCanEdit(dealer);

        SalonProfileData pending = mergeRequest(dealer.getPendingProfile(), request, dealer);
        requireAddress(pending);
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

        return DealerSalonResponse.from(dealerRepository.save(dealer));
    }

    @Transactional
    public DealerSalonResponse activate(Long userId) {
        Dealer dealer = requireDealer(userId);
        if (dealer.getSalonStatus() != SalonStatus.READY) {
            throw ApiErrors.conflict(ErrorCode.SALON_NOT_READY);
        }
        if (dealer.getProfileChangeStatus() == ProfileChangeStatus.PENDING) {
            throw ApiErrors.conflict(ErrorCode.SALON_PROFILE_PENDING);
        }

        dealer.setSalonStatus(SalonStatus.ACTIVE);
        dealer.setVerified(true);
        ensureSlug(dealer);
        Dealer saved = dealerRepository.save(dealer);
        carRepository.markShowroomForDealer(saved.getId());
        return DealerSalonResponse.from(saved);
    }

    @Transactional
    public DealerSalonResponse deactivate(Long userId) {
        Dealer dealer = requireDealer(userId);
        if (dealer.getSalonStatus() != SalonStatus.ACTIVE) {
            throw ApiErrors.conflict(ErrorCode.SALON_NOT_ACTIVE);
        }

        dealer.setSalonStatus(SalonStatus.READY);
        Dealer saved = dealerRepository.save(dealer);
        carRepository.clearShowroomForDealer(saved.getId());
        return DealerSalonResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public Page<Dealer> findPendingReviews(Pageable pageable) {
        return dealerRepository.findPendingSalonReviews(pageable);
    }

    @Transactional
    public DealerSalonResponse approve(Long dealerId, User admin) {
        Dealer dealer = requireDealerById(dealerId);
        SalonStatus status = dealer.getSalonStatus();

        if (status == SalonStatus.PENDING_REVIEW) {
            applyPendingToPublished(dealer);
            dealer.setSalonStatus(SalonStatus.READY);
            dealer.setVerified(true);
            dealer.setTier(DealerTier.TIER_2);
            dealer.setVerifiedAt(LocalDateTime.now());
            dealer.setVerifiedBy(admin);
            dealer.setPendingProfile(null);
            dealer.setProfileChangeStatus(ProfileChangeStatus.NONE);
            dealer.setProfileRejectReason(null);
            ensureSlug(dealer);
            markVerificationApproved(dealer, admin);
            Dealer saved = dealerRepository.save(dealer);
            notificationService.dealerVerified(saved.getUser().getId(), saved.getCompanyName());
            return DealerSalonResponse.from(saved);
        }

        if (dealer.getProfileChangeStatus() == ProfileChangeStatus.PENDING) {
            applyPendingToPublished(dealer);
            dealer.setPendingProfile(null);
            dealer.setProfileChangeStatus(ProfileChangeStatus.NONE);
            dealer.setProfileRejectReason(null);
            ensureSlug(dealer);
            Dealer saved = dealerRepository.save(dealer);
            if (saved.getSalonStatus() == SalonStatus.ACTIVE) {
                carRepository.markShowroomForDealer(saved.getId());
            }
            notificationService.dealerVerified(saved.getUser().getId(), saved.getCompanyName());
            return DealerSalonResponse.from(saved);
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
            return DealerSalonResponse.from(saved);
        }

        if (dealer.getProfileChangeStatus() == ProfileChangeStatus.PENDING) {
            dealer.setProfileChangeStatus(ProfileChangeStatus.REJECTED);
            dealer.setProfileRejectReason(reason);
            Dealer saved = dealerRepository.save(dealer);
            notificationService.dealerVerificationRejected(saved.getUser().getId(), reason);
            return DealerSalonResponse.from(saved);
        }

        throw ApiErrors.conflict(ErrorCode.SALON_NO_PENDING);
    }

    /**
     * Admin direct verify (legacy) — marks READY so dealer can activate,
     * or ACTIVE if already verified for backward compatibility with one-click verify.
     */
    @Transactional
    public void adminMarkReady(Dealer dealer, User admin, DealerTier tier, boolean activateImmediately) {
        dealer.setVerified(true);
        dealer.setTier(tier != null ? tier : DealerTier.TIER_2);
        dealer.setVerifiedAt(LocalDateTime.now());
        dealer.setVerifiedBy(admin);
        ensureSlug(dealer);
        if (activateImmediately) {
            dealer.setSalonStatus(SalonStatus.ACTIVE);
            dealerRepository.save(dealer);
            carRepository.markShowroomForDealer(dealer.getId());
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
        if (p.getLogoUrl() != null) dealer.setLogoUrl(blankToNull(p.getLogoUrl()));
        if (p.getCoverPhotoUrl() != null) dealer.setCoverPhotoUrl(blankToNull(p.getCoverPhotoUrl()));
        if (p.getWebsite() != null) dealer.setWebsite(blankToNull(p.getWebsite()));
        if (p.getAddress() != null) dealer.setAddress(blankToNull(p.getAddress()));
        if (p.getCity() != null) dealer.setCity(blankToNull(p.getCity()));
        if (p.getPhone() != null) dealer.setPhone(blankToNull(p.getPhone()));
        if (p.getWhatsapp() != null) dealer.setWhatsapp(blankToNull(p.getWhatsapp()));
        if (p.getWorkingHours() != null) dealer.setWorkingHours(blankToNull(p.getWorkingHours()));
        if (p.getOffersFinancing() != null) dealer.setOffersFinancing(p.getOffersFinancing());
        if (p.getOffersTradeIn() != null) dealer.setOffersTradeIn(p.getOffersTradeIn());
        if (p.getOffersWarranty() != null) dealer.setOffersWarranty(p.getOffersWarranty());
        if (p.getOffersTestDrive() != null) dealer.setOffersTestDrive(p.getOffersTestDrive());
    }

    private SalonProfileData mergeRequest(SalonProfileData existing, SalonProfileRequest request, Dealer dealer) {
        SalonProfileData base = existing != null ? existing : DealerSalonResponse.publishedFrom(dealer);
        SalonProfileData.SalonProfileDataBuilder b = SalonProfileData.builder()
                .companyName(coalesce(request.getCompanyName(), base.getCompanyName(), dealer.getCompanyName()))
                .description(coalesce(request.getDescription(), base.getDescription()))
                .logoUrl(coalesce(request.getLogoUrl(), base.getLogoUrl()))
                .coverPhotoUrl(coalesce(request.getCoverPhotoUrl(), base.getCoverPhotoUrl()))
                .website(coalesce(request.getWebsite(), base.getWebsite()))
                .address(coalesce(request.getAddress(), base.getAddress()))
                .city(coalesce(request.getCity(), base.getCity()))
                .phone(coalesce(request.getPhone(), base.getPhone()))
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

        List<String> docs = request.getDocuments() != null
                ? new ArrayList<>(request.getDocuments())
                : (base.getDocuments() != null ? new ArrayList<>(base.getDocuments()) : new ArrayList<>());
        b.documents(docs);
        return b.build();
    }

    private void ensureVerificationRequest(Dealer dealer, SalonProfileData pending) {
        if (verificationRepository.existsByDealerIdAndStatus(dealer.getId(), "PENDING")) {
            return;
        }
        DealerVerificationRequest verReq = DealerVerificationRequest.builder()
                .dealer(dealer)
                .showroomAddress(pending.getAddress())
                .businessRegNo(pending.getBusinessRegNo())
                .taxId(pending.getTaxId())
                .documents(pending.getDocuments())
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

    private void requireAddress(SalonProfileData pending) {
        if (pending.getAddress() == null || pending.getAddress().isBlank()) {
            throw ApiErrors.badRequest(ErrorCode.SALON_ADDRESS_REQUIRED);
        }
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
