package com.cars.ai;

import com.cars.car.Car;
import com.cars.media.CarMediaRepository;
import com.cars.media.ListingMediaLimits;
import com.cars.media.MediaType;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.time.Year;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

/**
 * Hard listing requirements aligned with public posting rules (/sehifeler/qaydalar).
 * Failures must REJECT — never auto-approve.
 */
@Component
@RequiredArgsConstructor
public class ListingRuleChecker {

    private final CarMediaRepository carMediaRepository;

    /** Matches packages/shared LISTING_MEDIA and ListingMediaLimits. */
    private static final int MIN_IMAGES = ListingMediaLimits.MIN_IMAGES;
    private static final int MIN_IMAGES_ORDER = 7;
    private static final int MAX_IMAGES_PRIVATE = ListingMediaLimits.MAX_IMAGES;
    private static final int MAX_IMAGES_SALON = 48;
    private static final BigDecimal MAX_PRICE = new BigDecimal("5000000");

    private static final Pattern PHONE_IN_TEXT = Pattern.compile(
            "(?:\\+?994|0)?[-\\s]?\\(?\\d{2,3}\\)?[-\\s]?\\d{3}[-\\s]?\\d{2}[-\\s]?\\d{2}|\\b\\d{7,12}\\b"
    );
    private static final Pattern URL_IN_TEXT = Pattern.compile(
            "(?i)(https?://|www\\.|turbo\\.az|instagram\\.com|whatsapp|t\\.me/|facebook\\.com|tiktok\\.com)"
    );
    /** Deposit / misleading price language in description (posting-rules §4). */
    private static final Pattern DEPOSIT_PRICE = Pattern.compile(
            "(?i)(ilkin\\s*ödəniş|ilkin\\s*odenis|yalnız\\s*ilkin|первый\\s*взнос|задаток|"
                    + "down\\s*payment|deposit\\s*only|prepayment\\s*only|только\\s*задаток)"
    );

    public record RuleResult(boolean ok, String messageAz, List<String> codes) {}

    public RuleResult check(Car car) {
        List<String> codes = new ArrayList<>();
        List<String> messages = new ArrayList<>();

        long images = car.getMedia() == null ? 0 : car.getMedia().stream()
                .filter(m -> m.getMediaType() == MediaType.IMAGE)
                .count();

        // Deterministic provenance check: a backend-watermarked object may remain on the
        // listing that earned it, but cannot be resubmitted as fresh media on another listing.
        List<String> imageUrls = car.getMedia() == null ? List.of() : car.getMedia().stream()
                .filter(m -> m.getMediaType() == MediaType.IMAGE && m.getUrl() != null)
                .map(m -> m.getUrl()).distinct().toList();
        if (imageUrls.size() < images) {
            codes.add("DUPLICATE_IMAGES");
            messages.add("Eyni şəkil elana bir dəfədən çox əlavə edilə bilməz.");
        }
        boolean reusedWatermarkedMedia = !imageUrls.isEmpty()
                && carMediaRepository.findAllByUrlInAndSystemWatermarkedTrue(imageUrls).stream()
                .anyMatch(existing -> existing.getCar() != null
                        && !java.util.Objects.equals(existing.getCar().getId(), car.getId()));
        if (reusedWatermarkedMedia) {
            codes.add("WATERMARK_REUSED");
            messages.add(RejectionReasons.WATERMARKED_MEDIA);
        }

        boolean byOrder = Boolean.TRUE.equals(car.getAvailableByOrder());
        int minImages = byOrder ? MIN_IMAGES_ORDER : MIN_IMAGES;
        if (images < minImages) {
            codes.add("MIN_IMAGES");
            messages.add(byOrder
                    ? "Sifarişlə elan üçün ən azı 7 şəkil lazımdır."
                    : RejectionReasons.MIN_PHOTOS);
        }

        int maxImages = car.getDealer() != null && car.getDealer().isSalonActive()
                ? MAX_IMAGES_SALON
                : MAX_IMAGES_PRIVATE;
        if (images > maxImages) {
            codes.add("MAX_IMAGES");
            messages.add(RejectionReasons.MAX_PHOTOS + " (maks: " + maxImages + ").");
        }

        long videos = car.getMedia() == null ? 0 : car.getMedia().stream()
                .filter(m -> m.getMediaType() == MediaType.VIDEO)
                .count();
        if (videos > ListingMediaLimits.MAX_VIDEOS) {
            codes.add("MAX_VIDEOS");
            messages.add("Bir elana yalnız 1 video əlavə edilə bilər.");
        }

        if (car.getPrice() == null
                || car.getPrice().signum() <= 0
                || car.getPrice().compareTo(MAX_PRICE) > 0) {
            codes.add("PRICE_RANGE");
            messages.add(RejectionReasons.PRICE_FULL + " (0–" + MAX_PRICE + " AZN).");
        }

        if (!StringUtils.hasText(car.getMake()) || !StringUtils.hasText(car.getModel()) || car.getYear() == null) {
            codes.add("CATALOG_REQUIRED");
            messages.add(RejectionReasons.CATALOG_REQUIRED);
        } else {
            int year = car.getYear();
            int current = Year.now().getValue();
            if (year < 1950 || year > current + 1) {
                codes.add("YEAR_INVALID");
                messages.add("Buraxılış ili düzgün deyil.");
            }
        }

        if (car.getMileage() == null || car.getMileage() < 0) {
            codes.add("MILEAGE_REQUIRED");
            messages.add("Yürüş məlumatı düzgün daxil edilməlidir.");
        }

        if (car.getFuelType() == null || car.getTransmission() == null || car.getCondition() == null) {
            codes.add("SPECS_REQUIRED");
            messages.add("Yanacaq, ötürücü və vəziyyət mütləqdir.");
        }

        if (!StringUtils.hasText(car.getColor())) {
            codes.add("COLOR_REQUIRED");
            messages.add("Rəng mütləqdir.");
        }

        // A by-order car is abroad: the form sends no city for it (425fc4df, 2026-11-04). Before
        // 2026-11-14 this rule still demanded one, so every by-order listing was auto-rejected.
        if (!Boolean.TRUE.equals(car.getAvailableByOrder()) && !StringUtils.hasText(car.getLocation())) {
            codes.add("LOCATION_REQUIRED");
            messages.add(RejectionReasons.LOCATION_REQUIRED);
        }

        String phone = null;
        if (StringUtils.hasText(car.getContactPhone())) {
            phone = car.getContactPhone();
        } else if (car.getDealer() != null && StringUtils.hasText(car.getDealer().getPhone())) {
            phone = car.getDealer().getPhone();
        } else if (car.getOwner() != null && StringUtils.hasText(car.getOwner().getPhone())) {
            phone = car.getOwner().getPhone();
        }
        if (!StringUtils.hasText(phone)) {
            codes.add("PHONE_REQUIRED");
            messages.add(RejectionReasons.PHONE_REQUIRED);
        }

        String desc = car.getDescription() == null
                ? ""
                : car.getDescription().replaceAll("<[^>]+>", " ");
        if (PHONE_IN_TEXT.matcher(desc).find() || URL_IN_TEXT.matcher(desc).find()) {
            codes.add("DESCRIPTION_CONTACT");
            messages.add(RejectionReasons.DESCRIPTION_CONTACT);
        }
        if (DEPOSIT_PRICE.matcher(desc).find()) {
            codes.add("PRICE_DEPOSIT");
            messages.add(RejectionReasons.PRICE_FULL);
        }

        if (codes.isEmpty()) {
            return new RuleResult(true, null, List.of());
        }
        return new RuleResult(false, String.join(" ", messages), codes);
    }
}
