package com.cars.account;

import com.cars.account.dto.AccountProfileUpdateRequest;
import com.cars.account.dto.AccountSummaryResponse;
import com.cars.car.CarRepository;
import com.cars.car.CarResponse;
import com.cars.car.CarService;
import com.cars.car.CarStatus;
import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.common.PersonNameGuard;
import com.cars.dealer.DealerRepository;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class AccountService {

    private static final Pattern EMAIL_RE = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");

    private final CarRepository carRepository;
    private final CarService carService;
    private final UserRepository userRepository;
    private final AccountDeletionGuard accountDeletionGuard;
    private final UserDataDeletionService userDataDeletionService;
    private final DealerRepository dealerRepository;

    public AccountSummaryResponse getSummary(User user) {
        Long userId = user.getId();
        long active = carRepository.countActiveBySellerUserId(userId);
        long pending = carRepository.countPendingBySellerUserId(userId);
        long total = carRepository.countBySellerUserId(userId);
        boolean canDeleteAccount = !accountDeletionGuard.hasBlockingProcesses(userId);

        String displayedEmail = displayEmail(user.getEmail());
        AccountSummaryResponse.AccountSummaryResponseBuilder builder = AccountSummaryResponse.builder()
                .userId(userId)
                .phone(user.getPhone())
                .email(displayedEmail)
                .emailVerified(displayedEmail != null && Boolean.TRUE.equals(user.getEmailVerified()))
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .role(user.getRole())
                .activeListings(active)
                .pendingListings(pending)
                .totalListings(total)
                .canDeleteAccount(canDeleteAccount);

        if (user.getRole() == Role.DEALER) {
            dealerRepository.findByUserId(userId).ifPresent(dealer -> builder
                    .dealerId(dealer.getId())
                    .companyName(dealer.getCompanyName())
                    .businessType(dealer.getBusinessType())
                    .dealerVerified(dealer.isVerified()));
        }

        return builder.build();
    }

    public Page<CarResponse> getMyListings(Long userId, CarStatus status, Pageable pageable) {
        return carService.getOwnerCars(userId, status, pageable);
    }

    /**
     * Optional profile fields. Empty email leaves the current value unchanged.
     * OTP placeholder emails are treated as “no email” in the API response.
     */
    @Transactional
    public AccountSummaryResponse updateProfile(User principal, AccountProfileUpdateRequest request) {
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.USER_NOT_FOUND));

        updateName(request.getFirstName(), request.getLastName(), user);

        String raw = request.getEmail();
        if (raw != null) {
            String email = raw.trim();
            if (!email.isEmpty()) {
                String normalized = email.toLowerCase();
                if (!EMAIL_RE.matcher(normalized).matches()) {
                    throw ApiErrors.badRequest(ErrorCode.VALIDATION_EMAIL);
                }
                if (!normalized.equalsIgnoreCase(user.getEmail())
                        && userRepository.existsByEmail(normalized)) {
                    throw ApiErrors.badRequest(ErrorCode.AUTH_EMAIL_IN_USE);
                }
                if (!normalized.equalsIgnoreCase(user.getEmail())) {
                    user.setEmail(normalized);
                    user.setEmailVerified(false);
                }
            }
        }

        user = userRepository.save(user);
        return getSummary(user);
    }

    @Transactional
    public void deleteAccount(User principal) {
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.USER_NOT_FOUND));

        if (user.getRole() == Role.ADMIN) {
            throw ApiErrors.badRequest(ErrorCode.ADMIN_MANAGE_VIA_ADMIN_USERS);
        }

        if (accountDeletionGuard.hasBlockingProcesses(user.getId())) {
            throw ApiErrors.conflict(ErrorCode.ACCOUNT_DELETE_BLOCKED);
        }

        userDataDeletionService.purgeUserData(user);
    }

    private static void updateName(String rawFirstName, String rawLastName, User user) {
        if (rawFirstName != null) {
            String first = rawFirstName.trim();
            if (!first.isEmpty()) {
                PersonNameGuard.assertClean(first);
                user.setFirstName(first);
            }
        }
        if (rawLastName != null) {
            String last = rawLastName.trim();
            if (!last.isEmpty()) {
                PersonNameGuard.assertClean(last);
            }
            // Empty lastName is allowed when firstName is updated in the same request
            // (listing contact sync / single-word names).
            if (rawFirstName != null || !last.isEmpty()) {
                user.setLastName(last);
            }
        }
    }

    /** Hide synthetic OTP emails from clients. */
    private static String displayEmail(String email) {
        if (email == null || email.endsWith("@otp.placeholder")) {
            return null;
        }
        return email;
    }
}
