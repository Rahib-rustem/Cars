package com.cars.dashboard;

import com.cars.analytics.AnalyticsDays;
import com.cars.analytics.ListingStatsService;
import com.cars.analytics.ListingStatsService.StatsTotals;
import com.cars.car.*;
import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.dealer.*;
import com.cars.dealer.dto.DealerProfileResponse;
import com.cars.dealer.dto.DealerProfileUpdateRequest;
import com.cars.dealer.dto.DealerVerificationStatusResponse;
import com.cars.dealer.dto.DealerVerificationSubmitRequest;
import com.cars.inquiry.Inquiry;
import com.cars.inquiry.InquiryRepository;
import com.cars.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class DashboardService {

    private final CarRepository carRepository;
    private final CarService carService;
    private final DealerService dealerService;
    private final DealerSalonService dealerSalonService;
    private final InquiryRepository inquiryRepository;
    private final ListingStatsService listingStatsService;
    private final DealerOperatorRepository operatorRepository;
    private final com.cars.user.UserRepository userRepository;
    private final com.cars.ai.MarketPriceService marketPriceService;

    /** Longest range one listing's daily stats can be asked for. */
    static final int MAX_RANGE_DAYS = 90;

    public DealerStatsResponse getStats(Long userId) {
        return getStats(userId, StatsPeriod.D7);
    }

    public DealerStatsResponse getStats(Long userId, StatsPeriod period) {
        Dealer dealer = dealerService.getDealerByUserId(userId);
        Long dealerId = dealer.getId();

        long active   = carRepository.countByDealerIdAndStatus(dealerId, CarStatus.ACTIVE);
        long pending  = carRepository.countByDealerIdAndStatus(dealerId, CarStatus.PENDING_REVIEW);
        long views    = carRepository.sumViewCountByDealerId(dealerId);
        long inquiries = inquiryRepository.countByCarDealerIdAndCreatedAtAfter(
                dealerId, LocalDate.now().withDayOfMonth(1).atStartOfDay()
        );

        LocalDate today = LocalDate.now(AnalyticsDays.BAKU);
        LocalDate currentFrom = today.minusDays(period.days - 1L);
        LocalDate previousTo = currentFrom.minusDays(1);
        LocalDate previousFrom = previousTo.minusDays(period.days - 1L);

        return DealerStatsResponse.builder()
                .activeListings(active)
                .pendingListings(pending)
                .totalViews(views)
                .inquiriesThisMonth(inquiries)
                .period(period.code)
                .current(listingStatsService.totalsForDealer(dealerId, currentFrom, today))
                .previous(listingStatsService.totalsForDealer(dealerId, previousFrom, previousTo))
                .build();
    }

    /** The dealer's listings, each carrying its last-30-days activity (three batched queries per page) and,
     * when live, its market position (cached per listing, see MarketPriceService). */
    @Transactional(readOnly = true)
    public Page<CarResponse> getMyListings(Long userId, CarStatus status, Pageable pageable) {
        Dealer dealer = dealerService.getDealerByUserId(userId);
        Page<CarResponse> page = carService.getMyDealerCars(dealer.getId(), status, pageable);
        List<Long> ids = page.getContent().stream().map(CarResponse::getId).toList();
        LocalDate today = LocalDate.now(AnalyticsDays.BAKU);
        Map<Long, StatsTotals> totals = listingStatsService.totalsForCars(ids, today.minusDays(29), today);
        page.getContent().forEach(car -> car.setStats30d(totals.getOrDefault(car.getId(), StatsTotals.ZERO)));
        Map<Long, Car> entities = carRepository.findAllById(ids).stream()
                .collect(java.util.stream.Collectors.toMap(Car::getId, c -> c));
        page.getContent().forEach(car -> car.setMarketPrice(marketPriceService.forListing(entities.get(car.getId()))));
        // With a team, say who created each listing (no creator = before teams = the owner).
        if (operatorRepository.countByDealerIdAndStatus(dealer.getId(), DealerOperator.Status.ACTIVE) > 0) {
            Map<Long, Long> creators = entities.values().stream()
                    .collect(java.util.stream.Collectors.toMap(Car::getId,
                            c -> c.getCreatedByUserId() != null ? c.getCreatedByUserId() : dealer.getUser().getId()));
            Map<Long, String> names = userRepository.findAllById(new java.util.HashSet<>(creators.values())).stream()
                    .collect(java.util.stream.Collectors.toMap(com.cars.user.User::getId, u ->
                            java.util.stream.Stream.of(u.getFirstName(), u.getLastName()).filter(x -> x != null && !x.isBlank())
                                    .reduce((a, b) -> a + " " + b).orElse(u.getPhone())));
            page.getContent().forEach(car -> car.setCreatedByName(names.get(creators.get(car.getId()))));
        }
        return page;
    }

    /**
     * One listing's activity per day. A listing that is not this dealer's answers exactly like a
     * missing one (404), so ids of other dealers' listings are not confirmed. {@code days} (1–90) means
     * "the last N days ending today in Baku" and wins over {@code from}/{@code to}; with neither, the
     * last 30 days.
     */
    @Transactional(readOnly = true)
    public ListingDailyStatsResponse getListingStats(Long userId, Long carId, LocalDate from, LocalDate to,
                                                     Integer days) {
        Dealer dealer = dealerService.getDealerByUserId(userId);
        Car car = carRepository.findById(carId)
                .filter(c -> c.getDealer() != null && dealer.getId().equals(c.getDealer().getId()))
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.CAR_NOT_FOUND, "id", carId));
        LocalDate today = LocalDate.now(AnalyticsDays.BAKU);
        if (days != null && (days < 1 || days > MAX_RANGE_DAYS)) {
            throw ApiErrors.badRequest(ErrorCode.ANALYTICS_RANGE_INVALID);
        }
        LocalDate end = days != null ? today : (to != null ? to : today);
        LocalDate start = days != null ? today.minusDays(days - 1L) : (from != null ? from : end.minusDays(29));
        if (start.isAfter(end) || ChronoUnit.DAYS.between(start, end) + 1 > MAX_RANGE_DAYS) {
            throw ApiErrors.badRequest(ErrorCode.ANALYTICS_RANGE_INVALID);
        }
        List<ListingStatsService.DayStats> daily = listingStatsService.dailyForCar(car.getId(), start, end);
        StatsTotals totals = new StatsTotals(
                daily.stream().mapToLong(ListingStatsService.DayStats::views).sum(),
                daily.stream().mapToLong(ListingStatsService.DayStats::phoneReveals).sum(),
                daily.stream().mapToLong(ListingStatsService.DayStats::favorites).sum(),
                daily.stream().mapToLong(ListingStatsService.DayStats::inquiries).sum());
        String title = String.join(" ", java.util.stream.Stream.of(car.getMake(), car.getModel(),
                car.getYear() == null ? null : String.valueOf(car.getYear()))
                .filter(java.util.Objects::nonNull).toList());
        return new ListingDailyStatsResponse(car.getId(), title, start, end, daily, totals);
    }

    @Transactional(readOnly = true)
    public Page<DashboardInquiryResponse> getMyInquiries(Long userId, Boolean read, Pageable pageable) {
        return getMyInquiries(userId, read, null, pageable);
    }

    /** {@code status} filters by the dealer's own pipeline stage (and wins over {@code read}). */
    @Transactional(readOnly = true)
    public Page<DashboardInquiryResponse> getMyInquiries(Long userId, Boolean read,
                                                         com.cars.inquiry.InquiryDealerStatus status, Pageable pageable) {
        Dealer dealer = dealerService.getDealerByUserId(userId);
        if (status != null) {
            return inquiryRepository.findByCarDealerIdAndDealerStatus(dealer.getId(), status, pageable)
                    .map(DashboardInquiryResponse::from);
        }
        Page<Inquiry> page = read == null
                ? inquiryRepository.findByCarDealerId(dealer.getId(), pageable)
                : inquiryRepository.findByCarDealerIdAndRead(dealer.getId(), read, pageable);
        return page.map(DashboardInquiryResponse::from);
    }

    public DealerProfileResponse getProfile(Long userId) {
        return DealerProfileResponse.from(dealerService.getDealerByUserId(userId));
    }

    public DealerProfileResponse updateProfile(Long userId, DealerProfileUpdateRequest request) {
        return DealerProfileResponse.from(dealerService.updateProfile(userId, request));
    }

    @Transactional
    public DealerVerificationStatusResponse requestVerification(Long userId, DealerVerificationSubmitRequest request) {
        dealerSalonService.submitVerification(userId, request);
        DealerVerificationStatusResponse status = dealerSalonService.getVerificationStatus(userId);
        if (status != null) {
            return status;
        }
        DealerVerificationRequest legacy = dealerService.getVerificationStatus(userId);
        if (legacy == null) {
            return DealerVerificationStatusResponse.builder()
                    .status("PENDING")
                    .showroomAddress(request.getShowroomAddress())
                    .businessRegNo(request.getBusinessRegNo())
                    .taxId(request.getTaxId())
                    .documents(request.getDocuments())
                    .dealerVerified(false)
                    .build();
        }
        Dealer dealer = dealerService.getDealerByUserId(userId);
        return DealerVerificationStatusResponse.from(legacy, dealer.isVerified());
    }
}
