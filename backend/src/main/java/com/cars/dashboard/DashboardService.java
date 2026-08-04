package com.cars.dashboard;

import com.cars.auth.AuthService;
import com.cars.auth.dto.ChangePasswordRequest;
import com.cars.car.*;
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

@Service
@RequiredArgsConstructor
public class DashboardService {

    private final CarRepository carRepository;
    private final CarService carService;
    private final DealerService dealerService;
    private final DealerSalonService dealerSalonService;
    private final InquiryRepository inquiryRepository;
    private final AuthService authService;

    public DealerStatsResponse getStats(Long userId) {
        Dealer dealer = dealerService.getDealerByUserId(userId);
        Long dealerId = dealer.getId();

        long active   = carRepository.countByDealerIdAndStatus(dealerId, CarStatus.ACTIVE);
        long pending  = carRepository.countByDealerIdAndStatus(dealerId, CarStatus.PENDING_REVIEW);
        long views    = carRepository.sumViewCountByDealerId(dealerId);
        long inquiries = inquiryRepository.countByCarDealerIdAndCreatedAtAfter(
                dealerId, LocalDate.now().withDayOfMonth(1).atStartOfDay()
        );

        return DealerStatsResponse.builder()
                .activeListings(active)
                .pendingListings(pending)
                .totalViews(views)
                .inquiriesThisMonth(inquiries)
                .build();
    }

    public Page<CarResponse> getMyListings(Long userId, CarStatus status, Pageable pageable) {
        Dealer dealer = dealerService.getDealerByUserId(userId);
        return carService.getMyDealerCars(dealer.getId(), status, pageable);
    }

    @Transactional(readOnly = true)
    public Page<DashboardInquiryResponse> getMyInquiries(Long userId, Boolean read, Pageable pageable) {
        Dealer dealer = dealerService.getDealerByUserId(userId);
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

    public void changePassword(Long userId, ChangePasswordRequest request) {
        authService.changePassword(userId, request);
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
