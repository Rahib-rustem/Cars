package com.cars.car;

import com.cars.media.CarMedia;
import com.cars.media.MediaType;
import com.cars.analytics.ListingStatsService;
import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
public class CarResponse {
    private Long id;
    /** Last 30 Baku days' activity — only on the owner's dashboard list, absent everywhere else. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private ListingStatsService.StatsTotals stats30d;
    /** Dealer list only, when the salon has a team: who created it. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private String createdByName;
    /** Dealer list only: the listing's price against similar live listings (MarketPriceService). */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private com.cars.ai.MarketPriceService.MarketPrice marketPrice;
    private String make;
    private String model;
    private String makeId;
    private String modelId;
    private Integer year;
    private BigDecimal price;
    private PriceCurrency priceCurrency;
    private Integer mileage;
    private MileageUnit mileageUnit;
    private String color;
    private FuelType fuelType;
    private Transmission transmission;
    private CarCondition condition;
    private CarStatus status;
    private String bodyType;
    private Integer engineSize;
    private Integer horsepower;
    private BigDecimal batteryCapacity;
    private Integer doors;
    private Integer seats;
    private String generationId;
    private String modificationId;
    private String generationName;
    private String modificationName;
    private String drivetrain;
    private String marketId;
    private String marketName;
    private java.util.List<String> extras;
    /** Raw catalog codes (e.g. "AC", "ABS") — never overwritten by withCatalogDisplay, unlike
     * {@link #extras} which becomes display names for the public detail page. The edit form
     * needs codes to match ExtrasPicker's option ids; using {@code extras} there left every
     * checkbox unchecked on reload even though the selection was saved correctly. */
    private java.util.List<String> extraCodes;
    private String description;
    private String vin;
    private String location;
    private String country;
    private String contactName;
    private String contactPhone;
    private String contactEmail;
    private Integer viewCount;
    private LocalDateTime bumpedAt;

    // Listing condition badges
    private Boolean isOfficial;
    private Boolean hasShowroom;
    private Boolean vinVerified;
    private Boolean availableByOrder;
    /** By-order: customs duty is included in the price. */
    private Boolean customsIncluded;
    /** By-order: OTHER / FREE_TRADE — what the customs estimate was computed for. */
    private com.cars.customs.CustomsOrigin customsOrigin;
    /** By-order: shipping is in the price (always true for by-order). */
    private Boolean transportIncluded;
    /** By-order, customs included: price delivered to Baku before customs; null = not given. */
    private BigDecimal bakuDeliveryPrice;
    private PriceCurrency bakuDeliveryPriceCurrency;
    /** Server-computed AZN customs-duty estimate (by-order listings only); null if not computed. */
    private BigDecimal customsDutyEstimate;
    /** AZN breakdown from the government calculator, in its own order. */
    private List<com.cars.customs.DutyLineItem> customsDutyBreakdown;
    private LocalDateTime customsDutyCalculatedAt;
    private Boolean creditAvailable;
    private java.math.BigDecimal creditRate;
    private Boolean barterPossible;

    private Boolean hasHit;
    private Boolean painted;
    private Boolean forParts;

    // AI price badge
    private PriceBadge priceBadge;
    private java.math.BigDecimal estimatedFairPrice;

    // Slug + moderation
    private String slug;
    private String rejectionReason;

    private Long dealerId;
    private String dealerName;
    private String dealerSlug;
    private Boolean dealerVerified;
    private Boolean dealerOfficialRepresentative;
    private String dealerPhone;
    /** For the Salon/Sifarişlə sticker's hover panel on cards — reads off the same
     * lazy-loaded Dealer the fields above already trigger, so this adds no extra query
     * (see CarDetailView.tsx's own card-vs-detail distinction on this). */
    private String dealerLogoUrl;
    private String dealerAddress;

    private Long ownerId;
    private String ownerName;
    private String ownerPhone;
    private LocalDateTime ownerCreatedAt;
    /** Only populated on the single-listing detail endpoints (see CarService#toDetailResponse)
     * — mirrors DealerPublicResponse#activeListingCount, but computing it per-row on the list
     * endpoint would mean one extra COUNT query per card, so list responses leave it null. */
    private Long ownerActiveListingCount;

    private String primaryImageUrl;
    private List<MediaItem> media;
    private LocalDateTime createdAt;

    @Data
    @Builder
    public static class MediaItem {
        private Long id;
        private String url;
        private MediaType mediaType;
        private boolean isPrimary;
        private Integer displayOrder;
        private Integer width;
        private Integer height;
    }

    public static CarResponse from(Car car) {
        String primaryImage = car.getMedia().stream()
                .filter(m -> m.getMediaType() == MediaType.IMAGE)
                .filter(CarMedia::isPrimary)
                .map(CarMedia::getUrl)
                .findFirst()
                .orElseGet(() -> car.getMedia().stream()
                        .filter(m -> m.getMediaType() == MediaType.IMAGE)
                        .map(CarMedia::getUrl)
                        .findFirst()
                        .orElse(null));

        List<MediaItem> mediaItems = car.getMedia().stream()
                .map(m -> MediaItem.builder()
                        .id(m.getId())
                        .url(m.getUrl())
                        .mediaType(m.getMediaType())
                        .isPrimary(m.isPrimary())
                        .displayOrder(m.getDisplayOrder())
                        .width(m.getWidth())
                        .height(m.getHeight())
                        .build())
                .toList();

        return CarResponse.builder()
                .id(car.getId())
                .make(car.getMake())
                .model(car.getModel())
                .year(car.getYear())
                .price(car.getPrice())
                .priceCurrency(car.getPriceCurrency() != null ? car.getPriceCurrency() : PriceCurrency.AZN)
                .mileage(car.getMileage())
                .mileageUnit(car.getMileageUnit() != null ? car.getMileageUnit() : MileageUnit.km)
                .color(car.getColor())
                .fuelType(car.getFuelType())
                .transmission(car.getTransmission())
                .condition(car.getCondition())
                .status(car.getStatus())
                .bodyType(car.getBodyType())
                .engineSize(car.getEngineSize())
                .horsepower(car.getHorsepower())
                .batteryCapacity(car.getBatteryCapacity())
                .doors(car.getDoors())
                .seats(car.getSeats())
                .generationId(car.getGenerationId())
                .modificationId(car.getModificationId())
                .drivetrain(car.getDrivetrain())
                .marketId(car.getMarketId())
                .extras(deserializeExtras(car.getExtras()))
                .extraCodes(deserializeExtras(car.getExtras()))
                .description(car.getDescription())
                .vin(car.getVin())
                .location(car.getLocation())
                .country(car.getCountry())
                .contactName(car.getContactName())
                .contactPhone(car.getContactPhone())
                .contactEmail(car.getContactEmail())
                .viewCount(car.getViewCount())
                .bumpedAt(car.getBumpedAt())
                .isOfficial(car.getIsOfficial())
                .hasShowroom(car.getHasShowroom())
                .vinVerified(car.getVinVerified())
                .availableByOrder(car.getAvailableByOrder())
                .customsIncluded(car.getCustomsIncluded())
                .customsOrigin(car.getCustomsOrigin())
                .transportIncluded(car.getTransportIncluded())
                .bakuDeliveryPrice(car.getBakuDeliveryPrice())
                .bakuDeliveryPriceCurrency(car.getBakuDeliveryPriceCurrency())
                .customsDutyEstimate(car.getCustomsDutyEstimate())
                .customsDutyBreakdown(com.cars.customs.DutyLineItem.listFrom(car.getCustomsDutyBreakdown()))
                .customsDutyCalculatedAt(car.getCustomsDutyCalculatedAt())
                .creditAvailable(car.getCreditAvailable())
                .creditRate(car.getCreditRate())
                .barterPossible(car.getBarterPossible())
                .hasHit(Boolean.TRUE.equals(car.getHasHit()))
                .painted(Boolean.TRUE.equals(car.getPainted()))
                .forParts(Boolean.TRUE.equals(car.getForParts()))
                .priceBadge(car.getPriceBadge())
                .estimatedFairPrice(car.getEstimatedFairPrice())
                .slug(car.getSlug())
                .rejectionReason(car.getRejectionReason())
                .dealerId(car.getDealer() != null ? car.getDealer().getId() : null)
                .dealerName(car.getDealer() != null ? car.getDealer().getCompanyName() : null)
                .dealerSlug(car.getDealer() != null ? car.getDealer().getSlug() : null)
                // Live dealer identity for the listing-detail dealer card. Salon chip itself
                // keys off hasShowroom (in-stock + isSalonActive), not this field.
                .dealerVerified(car.getDealer() != null ? car.getDealer().isSalonActive() : null)
                .dealerOfficialRepresentative(car.getDealer() != null ? car.getDealer().isOfficialRepresentative() : null)
                .dealerPhone(car.getDealer() != null ? car.getDealer().getPhone() : null)
                .dealerLogoUrl(car.getDealer() != null ? car.getDealer().getLogoUrl() : null)
                .dealerAddress(car.getDealer() != null ? car.getDealer().getAddress() : null)
                .ownerId(car.getOwner() != null ? car.getOwner().getId() : null)
                .ownerName(car.getOwner() != null
                        ? car.getOwner().getFirstName() + " " + car.getOwner().getLastName()
                        : null)
                .ownerPhone(car.getOwner() != null ? car.getOwner().getPhone() : null)
                .ownerCreatedAt(car.getOwner() != null ? car.getOwner().getCreatedAt() : null)
                .primaryImageUrl(primaryImage)
                .media(mediaItems)
                .createdAt(car.getCreatedAt())
                .build();
    }

    /** Masks every raw phone field in place — call at any boundary an anonymous or
     * non-owner viewer can reach (public list/detail lookups), never on the owner/admin/
     * dealer-self paths (create/update/"my listings"), which need the real number. The
     * real value is only ever handed out again via CarController's rate-limited reveal
     * endpoint. See docs/SEO_TODO.md's anti-scraping audit (2026-08-04) for why this exists —
     * contact info was previously shipped in full to every anonymous request. */
    public CarResponse maskContactPhones() {
        this.contactPhone = PhoneMask.mask(this.contactPhone);
        this.dealerPhone = PhoneMask.mask(this.dealerPhone);
        this.ownerPhone = PhoneMask.mask(this.ownerPhone);
        return this;
    }

    private static java.util.List<String> deserializeExtras(String raw) {
        if (raw == null || raw.isBlank()) {
            return java.util.List.of();
        }
        return java.util.Arrays.stream(raw.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
    }

    /** Attach the private seller's other active-listing count — detail-view only, see field
     * doc above. No-op when there's no owner (dealer listing) or the owner has no other
     * active listings worth mentioning (0 reads as "nothing to show", same as the dealer
     * card's own {@code listingCount > 0} gate). */
    public CarResponse withOwnerStats(long ownerActiveListingCount) {
        this.ownerActiveListingCount = ownerActiveListingCount;
        return this;
    }

    /** Attach resolved catalog labels (generation / modification / market / extras names). */
    public CarResponse withCatalogDisplay(com.cars.vehicle.dto.ListingCatalogDisplay display) {
        if (display == null) {
            return this;
        }
        this.makeId = display.makeId();
        this.modelId = display.modelId();
        this.generationName = display.generationName();
        this.modificationName = display.modificationName();
        this.marketName = display.marketName();
        if (display.extraNames() != null && !display.extraNames().isEmpty()) {
            this.extras = display.extraNames();
        }
        return this;
    }
}
