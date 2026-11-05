package com.cars.car;

import com.cars.auth.RefreshTokenService;
import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.common.ratelimit.RateLimitStore;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.time.Duration;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Anti-abuse for listing create + repeat junk posters.
 * Honest mistakes (wrong form fields, min photos, brand typo, phone in description)
 * only reject the listing — they never accumulate account strikes.
 * Account disable is reserved for clear junk visible in the listing itself
 * (unrelated/NSFW/screenshot/scam media, etc.).
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class ListingAbuseGuard {

    private static final String CREATE_HOUR_PREFIX = "rl:listing-create-h:";
    private static final String CREATE_DAY_PREFIX = "rl:listing-create-d:";
    private static final String STRIKE_PREFIX = "rl:listing-strike:";

    /**
     * Only codes that mean the listing content itself is junk/abuse.
     * Form mistakes (MIN_IMAGES, BRAND_MISMATCH, DESCRIPTION_CONTACT, PRICE_*) are excluded.
     */
    private static final Set<String> STRIKE_CODES = Set.of(
            "SAFETY_FLAGGED",
            "NSFW",
            "PORNOGRAPHIC",
            "HATE",
            "SCAM",
            "STOLEN",
            "FAKE_PHOTOS",
            "SCREENSHOT",
            "WATERMARK",
            "AI_GENERATED",
            "CONTACT_IN_MEDIA",
            "LOGO",
            "UNRELATED"
    );

    private final RateLimitStore rateLimitStore;
    private final CarRepository carRepository;
    private final UserRepository userRepository;
    private final RefreshTokenService refreshTokenService;
    private final com.cars.dealer.DealerRepository dealerRepository;

    @Value("${app.listing.create.max-per-hour:5}")
    private int maxPerHour;

    @Value("${app.listing.create.max-per-day:10}")
    private int maxPerDay;

    @Value("${app.listing.create.max-pending:5}")
    private int maxPending;

    // An active salon lists its whole stock — bulk import, 2026-11-05 owner decision. Spam guards
    // (duplicates, strikes) stay the same for everyone; only the volume quotas differ.
    @Value("${app.listing.create.salon.max-per-hour:50}")
    private int salonMaxPerHour;

    @Value("${app.listing.create.salon.max-per-day:200}")
    private int salonMaxPerDay;

    @Value("${app.listing.create.salon.max-pending:50}")
    private int salonMaxPending;

    @Value("${app.listing.abuse.max-strikes:3}")
    private int maxStrikes;

    @Value("${app.listing.abuse.strike-window-hours:48}")
    private int strikeWindowHours;

    /**
     * Pre-create gates for public/dealer sellers. Call before persisting the listing.
     */
    public void assertCanCreate(User seller, CreateCarRequest request) {
        if (seller == null) {
            throw ApiErrors.unauthorized(ErrorCode.AUTH_UNAUTHORIZED);
        }
        if (!seller.isEnabled() || Boolean.TRUE.equals(seller.getDisabled())) {
            throw ApiErrors.forbidden(ErrorCode.AUTH_ACCOUNT_DISABLED);
        }

        Long userId = seller.getId();
        assertVolumeQuota(seller);

        String make = request.getMake();
        String model = request.getModel();
        Integer year = request.getYear();
        if (StringUtils.hasText(make) && StringUtils.hasText(model) && year != null) {
            String vin = normalizeVin(request.getVin());
            if (StringUtils.hasText(vin) && carRepository.countDuplicateVinForSeller(userId, vin) > 0) {
                throw ApiErrors.conflict(ErrorCode.LISTING_DUPLICATE);
            }
            if (carRepository.countNearDuplicatesForSeller(
                    userId, make.trim(), model.trim(), year, request.getMileage()) > 0) {
                throw ApiErrors.conflict(ErrorCode.LISTING_DUPLICATE);
            }
        }
    }

    /**
     * A bulk-import draft becoming a real listing counts like a new one: same hourly/daily quota
     * and pending cap (no duplicate check — the draft itself is the listing).
     */
    public void assertCanPublishDraft(User seller) {
        if (seller == null) {
            throw ApiErrors.unauthorized(ErrorCode.AUTH_UNAUTHORIZED);
        }
        if (!seller.isEnabled() || Boolean.TRUE.equals(seller.getDisabled())) {
            throw ApiErrors.forbidden(ErrorCode.AUTH_ACCOUNT_DISABLED);
        }
        assertVolumeQuota(seller);
    }

    private void assertVolumeQuota(User seller) {
        Long userId = seller.getId();
        // The salon the seller works in — as owner or team member.
        boolean salon = dealerRepository.findByUserId(userId).map(com.cars.dealer.Dealer::isSalonActive).orElse(false);
        int perHour = salon ? salonMaxPerHour : maxPerHour;
        int perDay = salon ? salonMaxPerDay : maxPerDay;
        int pending = salon ? salonMaxPending : maxPending;
        if (rateLimitStore.getCount(CREATE_HOUR_PREFIX + userId, Duration.ofHours(1)) >= perHour
                || rateLimitStore.getCount(CREATE_DAY_PREFIX + userId, Duration.ofDays(1)) >= perDay) {
            throw ApiErrors.tooManyRequests(ErrorCode.LISTING_CREATE_RATE_LIMIT);
        }
        if (carRepository.countPendingBySellerUserId(userId) >= pending) {
            throw ApiErrors.tooManyRequests(ErrorCode.LISTING_PENDING_LIMIT);
        }
    }

    /** Record a successful create toward hourly/daily quotas. */
    public void recordCreate(Long userId) {
        if (userId == null) {
            return;
        }
        rateLimitStore.increment(CREATE_HOUR_PREFIX + userId, Duration.ofHours(1));
        rateLimitStore.increment(CREATE_DAY_PREFIX + userId, Duration.ofDays(1));
    }

    /**
     * After a moderation REJECT: abuse-coded rejects accumulate strikes and may disable the seller.
     */
    public void onModerationReject(User seller, List<String> reasonCodes) {
        if (seller == null || seller.getRole() == Role.ADMIN || !isStrikeWorthy(reasonCodes)) {
            return;
        }
        if (!seller.isEnabled()) {
            return;
        }

        long strikes = rateLimitStore.increment(
                STRIKE_PREFIX + seller.getId(),
                Duration.ofHours(Math.max(1, strikeWindowHours))
        );
        if (strikes < maxStrikes) {
            log.info("Listing abuse strike {}/{} for user {}", strikes, maxStrikes, seller.getId());
            return;
        }

        User fresh = userRepository.findById(seller.getId()).orElse(null);
        if (fresh == null || fresh.getRole() == Role.ADMIN || !fresh.isEnabled()) {
            return;
        }
        fresh.setEnabled(false);
        fresh.setDisabled(true);
        userRepository.save(fresh);
        refreshTokenService.revokeAllForUser(fresh.getId());
        log.warn("Auto-disabled user {} after {} abuse listing rejects in {}h",
                fresh.getId(), strikes, strikeWindowHours);
    }

    static boolean isStrikeWorthy(List<String> reasonCodes) {
        if (reasonCodes == null || reasonCodes.isEmpty()) {
            return false;
        }
        for (String code : reasonCodes) {
            if (code == null || code.isBlank()) {
                continue;
            }
            String c = code.trim().toUpperCase(Locale.ROOT);
            if (STRIKE_CODES.contains(c)) {
                return true;
            }
            // Narrow aliases only — never treat MISMATCH / contact / price as account strikes.
            if (c.contains("NSFW") || c.contains("PORN") || c.contains("UNRELATED")
                    || c.contains("SCREENSHOT") || c.contains("SCAM") || c.contains("STOLEN")) {
                return true;
            }
        }
        return false;
    }

    private static String normalizeVin(String vin) {
        if (!StringUtils.hasText(vin)) {
            return null;
        }
        String n = vin.trim().toUpperCase(Locale.ROOT);
        return n.isEmpty() ? null : n;
    }
}
