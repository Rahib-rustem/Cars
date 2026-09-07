package com.cars.account;

import com.cars.car.CarRepository;
import com.cars.dealer.Dealer;
import com.cars.dealer.DealerVerificationRepository;
import com.cars.dealer.BusinessApplicationRepository;
import com.cars.dealer.BusinessApplicationStatus;
import com.cars.dealer.ProfileChangeStatus;
import com.cars.dealer.SalonStatus;
import com.cars.user.User;
import com.cars.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;

@Component
@RequiredArgsConstructor
public class AccountDeletionGuard {

    private final CarRepository carRepository;
    private final BusinessApplicationRepository businessApplicationRepository;
    private final DealerVerificationRepository dealerVerificationRepository;
    private final UserRepository userRepository;

    public boolean hasBlockingProcesses(Long userId) {
        return !findBlockingReasons(userId).isEmpty();
    }

    public Set<AccountDeleteBlockReason> findBlockingReasons(Long userId) {
        List<AccountDeleteBlockReason> reasons = new ArrayList<>();

        if (carRepository.countActiveOrPendingBySellerUserId(userId) > 0) {
            reasons.add(AccountDeleteBlockReason.LISTINGS);
        }

        if (businessApplicationRepository.existsByUserIdAndStatus(userId, BusinessApplicationStatus.PENDING)) {
            reasons.add(AccountDeleteBlockReason.BUSINESS_APPLICATION);
        }

        User user = userRepository.findById(userId).orElse(null);
        if (user != null && user.getDealer() != null) {
            Dealer dealer = user.getDealer();
            if (dealer.getSalonStatus() == SalonStatus.PENDING_REVIEW) {
                reasons.add(AccountDeleteBlockReason.SALON_REVIEW);
            }
            if (dealer.getProfileChangeStatus() == ProfileChangeStatus.PENDING) {
                reasons.add(AccountDeleteBlockReason.PROFILE_CHANGE);
            }
            dealerVerificationRepository
                    .findFirstByDealerIdAndStatusOrderByCreatedAtDesc(dealer.getId(), "PENDING")
                    .ifPresent(ignored -> reasons.add(AccountDeleteBlockReason.SALON_REVIEW));
        }

        return reasons.isEmpty() ? EnumSet.noneOf(AccountDeleteBlockReason.class) : EnumSet.copyOf(reasons);
    }
}
