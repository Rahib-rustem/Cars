package com.cars.notification;

import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.user.User;
import com.cars.user.UserRepository;
import com.cars.user.Role;
import com.cars.admin.AdminPermissionService;
import com.cars.car.Car;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final AdminPermissionService adminPermissionService;
    private final NotificationRelay notificationRelay;
    private final ApplicationEventPublisher eventPublisher;

    // ─────────────────────────────────────────────
    // Send helpers — called from other services
    // ─────────────────────────────────────────────

    @Transactional
    public Notification send(Long userId, NotificationType type, NotificationCategory category,
                             String title, String message, String link, Map<String, Object> metadata) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.USER_NOT_FOUND, "id", userId));

        Notification notification = Notification.builder()
                .user(user)
                .type(type)
                .category(category)
                .title(title)
                .message(message)
                .link(link)
                .metadata(metadata)
                .build();

        notification = notificationRepository.save(notification);

        // Push via WebSocket (non-blocking — if user is offline, they get it on next open)
        notificationRelay.publish(user.getEmail(), NotificationDto.from(notification));
        eventPublisher.publishEvent(toMobilePushEvent(notification));
        return notification;
    }

    private MobilePushEvent toMobilePushEvent(Notification notification) {
        var data = new java.util.HashMap<String, String>();
        data.put("notificationId", notification.getId().toString());
        data.put("category", notification.getCategory().name());
        if (StringUtils.hasText(notification.getLink())) data.put("link", notification.getLink());
        if (notification.getMetadata() != null) {
            for (String key : java.util.List.of("carId", "inquiryId")) {
                Object value = notification.getMetadata().get(key);
                if (value != null) data.put(key, String.valueOf(value));
            }
        }
        return new MobilePushEvent(
                notification.getUser().getId(),
                notification.getTitle(),
                notification.getMessage(),
                Map.copyOf(data));
    }

    // Convenience overloads used throughout the codebase

    public void carApproved(Long userId, Long carId, String carTitle, String slug) {
        send(userId, NotificationType.SUCCESS, NotificationCategory.CAR_APPROVED,
                "Elanınız təsdiqləndi",
                "\"" + carTitle + "\" elanı aktiv oldu.",
                "/elanlar/" + slug,
                Map.of("carId", carId));
    }

    public void carRejected(Long userId, Long carId, String carTitle, String reason) {
        String link = sellerListingsLink(userId);
        send(userId, NotificationType.ERROR, NotificationCategory.CAR_REJECTED,
                "Elanınız imtina edildi",
                "\"" + carTitle + "\" yoxlamadan keçmədi. Səbəb: " + reason,
                link,
                Map.of("carId", carId, "reason", reason));
    }

    public void inquiryReceived(Long sellerUserId, Long inquiryId, String carTitle) {
        send(sellerUserId, NotificationType.INFO, NotificationCategory.INQUIRY_RECEIVED,
                "Yeni sorğu",
                "\"" + carTitle + "\" elanınıza yeni sorğu var.",
                sellerInquiriesLink(sellerUserId),
                Map.of("inquiryId", inquiryId));
    }

    public void inquiryReplied(Long buyerUserId, Long inquiryId, String carTitle, String carSlug) {
        String link = StringUtils.hasText(carSlug) ? "/elanlar/" + carSlug : "/";
        send(buyerUserId, NotificationType.INFO, NotificationCategory.INQUIRY_REPLIED,
                "Sorğunuza cavab",
                "\"" + carTitle + "\" elanı üçün satıcı cavab yazıb.",
                link,
                Map.of("inquiryId", inquiryId));
    }

    /** Monday report for a dealer — the numbers the dashboard shows for last week. */
    public void weeklyDealerReport(Long userId, long views, long phoneReveals, long inquiries) {
        send(userId, NotificationType.INFO, NotificationCategory.WEEKLY_REPORT,
                "Həftəlik hesabat",
                "Keçən həftə elanlarınız " + views + " baxış, " + phoneReveals + " telefon açılışı və "
                        + inquiries + " sorğu topladı.",
                "/dashboard",
                Map.of("views", views, "phoneReveals", phoneReveals, "inquiries", inquiries));
    }

    /** Bulk-import drafts about to be deleted (60 days untouched, told 7 days ahead). */
    public void draftsExpiringSoon(Long userId, long count) {
        send(userId, NotificationType.WARNING, NotificationCategory.LISTING_DRAFT_EXPIRING,
                "Qaralamalar silinəcək",
                count + " qaralama elan 7 gün sonra silinəcək. Foto əlavə edib yayımlayın və ya redaktə edin ki, saxlanılsın.",
                "/dashboard/listings?status=DRAFT",
                Map.of("count", count));
    }

    /** Invitation to a salon's team for someone who already has an account. */
    public void teamInvitation(Long userId, String salonName, Long invitationId) {
        send(userId, NotificationType.INFO, NotificationCategory.TEAM_INVITATION,
                "Komandaya dəvət",
                "\"" + salonName + "\" sizi komandasına dəvət edir.",
                "/devet",
                Map.of("invitationId", invitationId));
    }

    public void dealerVerified(Long userId, String companyName) {
        send(userId, NotificationType.SUCCESS, NotificationCategory.DEALER_VERIFIED,
                "Hesabınız doğrulandı",
                "\"" + companyName + "\" salon kimi doğrulandı.",
                "/dashboard",
                null);
    }

    /** Unlike {@link #dealerVerified}, this fires for an already-verified dealer's edit — no "your account is verified" claim. */
    public void dealerProfileChangeApproved(Long userId, String companyName) {
        send(userId, NotificationType.SUCCESS, NotificationCategory.DEALER_PROFILE_CHANGE_APPROVED,
                "Dəyişikliklər təsdiqləndi",
                "\"" + companyName + "\" üçün yeni dəyişikliklər təsdiqlənərək dərc edildi.",
                "/dashboard",
                null);
    }

    public void dealerVerificationRejected(Long userId, String reason) {
        send(userId, NotificationType.ERROR, NotificationCategory.DEALER_VERIFICATION_REJECTED,
                "Doğrulama sorğunuz imtina edildi",
                "Səbəb: " + reason,
                "/dashboard",
                Map.of("reason", reason));
    }

    /**
     * Single-stage approval. The salon page is <b>not</b> published automatically — the owner
     * previews the seeded profile and publishes it themselves ({@code published == false}),
     * unless the admin ticked "publish now" ({@code published == true}). The verified-trust
     * badge is a separate, optional flow ({@link #dealerVerified}).
     */
    public void businessApplicationApproved(Long userId, String companyName, boolean published) {
        String message = published
                ? "\"" + companyName + "\" təsdiqləndi və yayımlandı. Profili idarəetmə panelindən istənilən vaxt tamamlaya bilərsiniz."
                : "\"" + companyName + "\" təsdiqləndi. Səhifəniz hazırdır — idarəetmə panelindən nəzərdən keçirib \"Yayımla\" düyməsi ilə canlıya çıxarın.";
        send(userId, NotificationType.SUCCESS, NotificationCategory.BUSINESS_APPROVED,
                "Səhifəniz təsdiqləndi",
                message,
                "/dashboard",
                Map.of("companyName", companyName));
    }

    public void businessApplicationRejected(Long userId, String companyName, String reason) {
        String message = StringUtils.hasText(reason)
                ? "\"" + companyName + "\" müraciəti təsdiqlənmədi. Səbəb: " + reason
                : "\"" + companyName + "\" müraciəti təsdiqlənmədi.";
        send(userId, NotificationType.ERROR, NotificationCategory.BUSINESS_REJECTED,
                "Biznes müraciətiniz imtina edildi",
                message,
                "/dashboard",
                reason != null ? Map.of("companyName", companyName, "reason", reason) : Map.of("companyName", companyName));
    }

    /** Notify seller that their listing was sent for moderation (next-step guidance). */
    public void listingSubmittedForSeller(Car car) {
        User seller = car.getSellerUser();
        if (seller == null) {
            return;
        }
        String carTitle = car.getYear() + " " + car.getMake() + " " + car.getModel();
        String link = car.getDealer() != null ? "/dashboard/listings" : "/account";
        send(seller.getId(), NotificationType.INFO, NotificationCategory.LISTING_SUBMITTED,
                "Elan moderasiya üçün göndərildi",
                "\"" + carTitle + "\" yoxlanılır. Təsdiqlənəndə və ya ləğv ediləndə bildiriş alacaqsınız.",
                link,
                Map.of("carId", car.getId()));
    }

    /** Notify seller that auto-check did not finish and a moderator will review (no AI wording). */
    public void listingNeedsManualReview(Car car) {
        User seller = car.getSellerUser();
        if (seller == null) {
            return;
        }
        String carTitle = car.getYear() + " " + car.getMake() + " " + car.getModel();
        String link = car.getDealer() != null ? "/dashboard/listings" : "/account";
        send(seller.getId(), NotificationType.INFO, NotificationCategory.LISTING_SUBMITTED,
                "Elan əlavə yoxlamadadır",
                "\"" + carTitle + "\" əlavə yoxlamaya göndərildi. Moderator yoxladıqdan sonra yayımlanacaq — nəticə barədə bildiriş alacaqsınız.",
                link,
                Map.of("carId", car.getId()));
    }

    /** Notify all admins who can moderate when a listing enters the review queue. */
    public void listingSubmittedForReview(Car car) {
        String carTitle = car.getYear() + " " + car.getMake() + " " + car.getModel();
        String sellerName = car.getSellerDisplayName() != null ? car.getSellerDisplayName() : "Fərdi satıcı";
        String message = sellerName + " — \"" + carTitle + "\" moderasiya gözləyir.";

        for (User admin : userRepository.findByRole(Role.ADMIN)) {
            if (!admin.isEnabled() || !canModerate(admin)) {
                continue;
            }
            var metadata = new java.util.HashMap<String, Object>();
            metadata.put("carId", car.getId());
            if (car.getDealer() != null) {
                metadata.put("dealerId", car.getDealer().getId());
            }
            if (car.getOwner() != null) {
                metadata.put("ownerId", car.getOwner().getId());
            }
            send(admin.getId(), NotificationType.INFO, NotificationCategory.MODERATION,
                    "Yeni elan moderasiyada",
                    message,
                    "/moderation",
                    metadata);
        }
    }

    /** Notify every admin who can manage AI settings once a monthly AI spend threshold is
     * crossed — called at most once per threshold per calendar month (caller tracks that). */
    public void aiBudgetAlert(boolean hardCapReached, java.math.BigDecimal spendUsd, double thresholdUsd) {
        String title = hardCapReached ? "AI xərci sərt tavanı keçdi" : "AI xərci aylıq büdcəni keçdi";
        String message = String.format(
                "Bu ay AI (Gemini/OpenAI) xərci $%.4f-a çatıb, %s həddi ($%.2f) keçilib.",
                spendUsd, hardCapReached ? "sərt tavan" : "aylıq büdcə", thresholdUsd);
        for (User admin : userRepository.findByRole(Role.ADMIN)) {
            if (!admin.isEnabled() || !canManageAi(admin)) {
                continue;
            }
            send(admin.getId(), hardCapReached ? NotificationType.ERROR : NotificationType.WARNING,
                    NotificationCategory.SYSTEM, title, message, "/ai",
                    Map.of("hardCapReached", hardCapReached));
        }
    }

    /**
     * The daily customs benchmark run produced different figures than last time — the State
     * Customs Committee changed its rates or brackets, so stored by-order estimates are now
     * being recomputed. Called once per detected change (the monitor stores the new baseline).
     */
    public void customsRateChangeAlert(java.util.List<String> changes) {
        String title = "Gömrük rüsumu dərəcələri dəyişdi";
        String message = "Dövlət Gömrük Komitəsinin kalkulyatoru test ssenarilərində fərqli nəticə verdi "
                + "(" + changes.size() + " dəyişiklik): " + String.join("; ", changes)
                + ". Sifarişlə elanların təxmini gömrük məbləğləri yenidən hesablanır.";
        notifyAdmins(NotificationType.WARNING, title, message, Map.of("changes", changes));
    }

    /**
     * Every benchmark call failed (government API down, blocked us, or changed its request
     * format) — or it came back after being down. Sent once per transition, not every run,
     * so an outage doesn't spam admins daily.
     */
    public void customsApiStatusAlert(boolean down, String detail) {
        String title = down ? "Gömrük kalkulyatoru əlçatmazdır" : "Gömrük kalkulyatoru yenidən işləyir";
        String message = down
                ? "Dövlət Gömrük Komitəsinin API-si heç bir test sorğusuna cavab vermədi (" + detail + "). "
                        + "Yeni sifarişlə elanlar gömrük məbləğsiz qalacaq; API formatı dəyişibsə inteqrasiya yenilənməlidir."
                : "Dövlət Gömrük Komitəsinin API-si yenidən cavab verir. Məbləğsiz qalan elanlar yenidən hesablanacaq.";
        notifyAdmins(down ? NotificationType.ERROR : NotificationType.SUCCESS, title, message, Map.of("down", down));
    }

    private void notifyAdmins(NotificationType type, String title, String message, Map<String, Object> metadata) {
        for (User admin : userRepository.findByRole(Role.ADMIN)) {
            if (!admin.isEnabled()) {
                continue;
            }
            send(admin.getId(), type, NotificationCategory.CUSTOMS_RATE_CHANGE, title, message, null, metadata);
        }
    }

    private boolean canManageAi(User admin) {
        if (adminPermissionService.isSuperAdmin(admin.getId())) {
            return true;
        }
        return adminPermissionService.getPermissions(admin).stream()
                .anyMatch(p -> p.equals("*") || p.equals("ai.manage"));
    }

    private String sellerListingsLink(Long userId) {
        return userRepository.findById(userId)
                .filter(u -> u.getRole() == Role.DEALER)
                .map(u -> "/dashboard/listings")
                .orElse("/account");
    }

    /** Dealers manage inquiries from their dashboard; private sellers from /account/inquiries. */
    private String sellerInquiriesLink(Long userId) {
        return userRepository.findById(userId)
                .filter(u -> u.getRole() == Role.DEALER)
                .map(u -> "/dashboard/inquiries")
                .orElse("/account/inquiries");
    }

    private boolean canModerate(User admin) {
        if (adminPermissionService.isSuperAdmin(admin.getId())) {
            return true;
        }
        return adminPermissionService.getPermissions(admin).stream()
                .anyMatch(p -> p.equals("*")
                        || p.equals("moderation.read")
                        || p.equals("moderation.manage"));
    }

    // ─────────────────────────────────────────────
    // REST queries
    // ─────────────────────────────────────────────

    public Page<NotificationDto> getNotifications(Long userId, Pageable pageable) {
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable)
                .map(NotificationDto::from);
    }

    public long getUnreadCount(Long userId) {
        return notificationRepository.countByUserIdAndReadFalse(userId);
    }

    @Transactional
    public void markRead(Long userId, UUID id) {
        notificationRepository.markReadByIdAndUserId(id, userId);
    }

    @Transactional
    public void markAllRead(Long userId) {
        notificationRepository.markAllReadByUserId(userId);
    }
}
