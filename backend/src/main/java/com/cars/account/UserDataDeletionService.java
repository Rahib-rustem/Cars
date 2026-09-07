package com.cars.account;

import com.cars.ai.AiModerationEventRepository;
import com.cars.ai.AiUsageLogRepository;
import com.cars.auth.OtpRepository;
import com.cars.auth.PasswordResetTokenRepository;
import com.cars.auth.RefreshTokenService;
import com.cars.car.CarRepository;
import com.cars.car.CarService;
import com.cars.dealer.BusinessApplicationRepository;
import com.cars.inquiry.InquiryRepository;
import com.cars.report.ListingReportRepository;
import com.cars.user.User;
import com.cars.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Permanently removes a user and all personally linked platform data.
 * Callers must enforce business rules (e.g. no active listings) before purge.
 */
@Service
@RequiredArgsConstructor
public class UserDataDeletionService {

    private final UserRepository userRepository;
    private final CarRepository carRepository;
    private final CarService carService;
    private final InquiryRepository inquiryRepository;
    private final ListingReportRepository listingReportRepository;
    private final BusinessApplicationRepository businessApplicationRepository;
    private final OtpRepository otpRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final RefreshTokenService refreshTokenService;
    private final AiModerationEventRepository aiModerationEventRepository;
    private final AiUsageLogRepository aiUsageLogRepository;
    private final EmailVerificationRepository emailVerificationRepository;

    @Transactional
    public void purgeUserData(User user) {
        Long userId = user.getId();
        String phone = user.getPhone();
        String email = user.getEmail();

        refreshTokenService.revokeAllForUser(userId);
        otpRepository.deleteByPhone(phone);
        if (email != null) {
            emailVerificationRepository.deleteByEmail(email);
        }
        passwordResetTokenRepository.deleteByUser_Id(userId);
        inquiryRepository.deleteByBuyerId(userId);
        listingReportRepository.deleteByReporterId(userId);
        aiModerationEventRepository.deleteByUserId(userId);
        aiUsageLogRepository.deleteByUserId(userId);
        businessApplicationRepository.deleteByUserId(userId);

        List<Long> carIds = carRepository.findAllIdsBySellerUserId(userId);
        for (Long carId : carIds) {
            carService.purgeListing(carId);
        }

        userRepository.delete(user);
    }
}
