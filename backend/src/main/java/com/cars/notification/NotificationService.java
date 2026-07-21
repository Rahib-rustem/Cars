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
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

@Service
@RequiredArgsConstructor
@Slf4j
public class NotificationService {

    /**
     * Moderation runs synchronously inside the submit request, so without a delay the
     * seller would receive the outcome notification the same second they press submit
     * (the on-screen result modal already covers that moment).
     */
    private static final long SELLER_MODERATION_DELAY_SECONDS = 8;

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final AdminPermissionService adminPermissionService;
    private final NotificationWebSocketHandler wsHandler;

    private final ScheduledExecutorService delayedSender = Executors.newSingleThreadScheduledExecutor(r -> {
        Thread t = new Thread(r, "notification-delayed-sender");
        t.setDaemon(true);
        return t;
    });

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
        wsHandler.sendToUser(user.getEmail(), NotificationDto.from(notification));
        return notification;
    }

    /** Send after a short delay so the notification doesn't land in the same second as the submit. */
    private void sendDelayed(Long userId, NotificationType type, NotificationCategory category,
                             String title, String message, String link, Map<String, Object> metadata) {
        delayedSender.schedule(() -> {
            try {
                send(userId, type, category, title, message, link, metadata);
            } catch (Exception e) {
                log.warn("Delayed notification failed for user={}: {}", userId, e.getMessage());
            }
        }, SELLER_MODERATION_DELAY_SECONDS, TimeUnit.SECONDS);
    }

    // Convenience overloads used throughout the codebase

    public void carApproved(Long userId, Long carId, String carTitle, String slug) {
        sendDelayed(userId, NotificationType.SUCCESS, NotificationCategory.CAR_APPROVED,
                "Elanınız təsdiqləndi",
                "\"" + carTitle + "\" elanı aktiv oldu.",
                "/cars/" + slug,
                Map.of("carId", carId));
    }

    public void carRejected(Long userId, Long carId, String carTitle, String reason) {
        // Resolve the link now — the delayed task runs outside the request context
        String link = sellerListingsLink(userId);
        sendDelayed(userId, NotificationType.ERROR, NotificationCategory.CAR_REJECTED,
                "Elanınız rədd edildi",
                "\"" + carTitle + "\" rədd edildi. Səbəb: " + reason,
                link,
                Map.of("carId", carId, "reason", reason));
    }

    public void inquiryReceived(Long dealerUserId, Long inquiryId, String carTitle) {
        send(dealerUserId, NotificationType.INFO, NotificationCategory.INQUIRY_RECEIVED,
                "Yeni sorğu",
                "\"" + carTitle + "\" elanınıza yeni sorğu var.",
                "/dashboard/inquiries",
                Map.of("inquiryId", inquiryId));
    }

    public void inquiryReplied(Long buyerUserId, Long inquiryId, String carTitle, String carSlug) {
        String link = StringUtils.hasText(carSlug) ? "/cars/" + carSlug : "/";
        send(buyerUserId, NotificationType.INFO, NotificationCategory.INQUIRY_REPLIED,
                "Sorğunuza cavab",
                "\"" + carTitle + "\" elanı üçün satıcı cavab yazıb.",
                link,
                Map.of("inquiryId", inquiryId));
    }

    public void dealerVerified(Long userId, String companyName) {
        send(userId, NotificationType.SUCCESS, NotificationCategory.DEALER_VERIFIED,
                "Hesabınız doğrulandı",
                "\"" + companyName + "\" salon kimi doğrulandı.",
                "/dashboard",
                null);
    }

    public void dealerVerificationRejected(Long userId, String reason) {
        send(userId, NotificationType.ERROR, NotificationCategory.DEALER_VERIFICATION_REJECTED,
                "Doğrulama sorğunuz rədd edildi",
                "Səbəb: " + reason,
                "/dashboard",
                Map.of("reason", reason));
    }

    /** Notify seller that their listing was sent for moderation (next-step guidance). */
    public void listingSubmittedForSeller(Car car) {
        User seller = car.getSellerUser();
        if (seller == null) {
            return;
        }
        String carTitle = car.getYear() + " " + car.getMake() + " " + car.getModel();
        String link = car.getDealer() != null ? "/dashboard/listings" : "/account";
        sendDelayed(seller.getId(), NotificationType.INFO, NotificationCategory.LISTING_SUBMITTED,
                "Elan moderasiya üçün göndərildi",
                "\"" + carTitle + "\" yoxlanılır. Təsdiqlənəndə və ya ləğv ediləndə bildiriş alacaqsınız.",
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

    private String sellerListingsLink(Long userId) {
        return userRepository.findById(userId)
                .filter(u -> u.getRole() == Role.DEALER)
                .map(u -> "/dashboard/listings")
                .orElse("/account");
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
