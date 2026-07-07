package com.cars.admin;

import com.cars.admin.dto.*;
import com.cars.car.*;
import com.cars.dealer.*;
import com.cars.notification.NotificationService;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AdminService {

    private static final Map<String, String> CAR_SORT = Map.of("dealerName", "dealer.companyName");
    private static final Map<String, String> DEALER_SORT = Map.of("email", "user.email");

    private final CarRepository carRepository;
    private final CarService carService;
    private final DealerRepository dealerRepository;
    private final UserRepository userRepository;
    private final DealerVerificationRepository verificationRepository;
    private final NotificationService notificationService;
    private final PasswordEncoder passwordEncoder;

    // ─────────────────────────────────────────────
    // CARS
    // ─────────────────────────────────────────────

    public Page<AdminCarResponse> getCars(CarStatus status, String search, Pageable pageable) {
        Pageable sorted = AdminPageUtils.remapSort(pageable, CAR_SORT);
        Specification<Car> spec = AdminSpecifications.cars(status, search);
        return carRepository.findAll(spec, sorted).map(AdminCarResponse::from);
    }

    public AdminCarResponse getCar(Long id) {
        Car car = getCarOrThrow(id);
        return AdminCarResponse.from(car);
    }

    @Transactional
    public AdminCarResponse createCar(AdminCreateCarRequest request) {
        CarResponse created = carService.createCarAsAdmin(request);
        return AdminCarResponse.from(getCarOrThrow(created.getId()));
    }

    @Transactional
    public AdminCarResponse updateCar(Long id, CreateCarRequest request) {
        carService.updateCarAsAdmin(id, request);
        return AdminCarResponse.from(getCarOrThrow(id));
    }

    @Transactional
    public AdminCarResponse approveCar(Long id) {
        Car car = getCarOrThrow(id);
        car.setStatus(CarStatus.ACTIVE);
        car.setRejectionReason(null);
        Car saved = carRepository.save(car);
        // Notify the seller (dealer account or private owner)
        User seller = car.getSellerUser();
        if (seller != null) {
            notificationService.carApproved(seller.getId(), car.getId(),
                    car.getMake() + " " + car.getModel(), car.getSlug());
        }
        return AdminCarResponse.from(saved);
    }

    @Transactional
    public AdminCarResponse rejectCar(Long id, String reason) {
        Car car = getCarOrThrow(id);
        car.setStatus(CarStatus.REJECTED);
        car.setRejectionReason(reason);
        Car saved = carRepository.save(car);
        User seller = car.getSellerUser();
        if (seller != null) {
            notificationService.carRejected(seller.getId(), car.getId(),
                    car.getMake() + " " + car.getModel(), reason);
        }
        return AdminCarResponse.from(saved);
    }

    @Transactional
    public AdminCarResponse archiveCar(Long id) {
        Car car = getCarOrThrow(id);
        car.setStatus(CarStatus.ARCHIVED);
        return AdminCarResponse.from(carRepository.save(car));
    }

    @Transactional
    public void deleteCar(Long id) {
        Car car = getCarOrThrow(id);
        carRepository.delete(car);
    }

    @Transactional
    public BulkActionResponse bulkArchiveCars(List<Long> ids) {
        int count = 0;
        for (Long id : ids) {
            Car car = carRepository.findById(id).orElse(null);
            if (car != null) {
                car.setStatus(CarStatus.ARCHIVED);
                carRepository.save(car);
                count++;
            }
        }
        return new BulkActionResponse(count);
    }

    @Transactional
    public BulkActionResponse bulkDeleteCars(List<Long> ids) {
        int count = 0;
        for (Long id : ids) {
            if (carRepository.existsById(id)) {
                carRepository.deleteById(id);
                count++;
            }
        }
        return new BulkActionResponse(count);
    }

    public Page<AdminCarResponse> getModerationQueue(String search, Pageable pageable) {
        Pageable sorted = AdminPageUtils.remapSort(pageable, CAR_SORT);
        Specification<Car> spec = AdminSpecifications.cars(CarStatus.PENDING_REVIEW, search);
        return carRepository.findAll(spec, sorted).map(AdminCarResponse::from);
    }

    public long getModerationCount() {
        return carRepository.countByStatus(CarStatus.PENDING_REVIEW);
    }

    // ─────────────────────────────────────────────
    // DEALERS
    // ─────────────────────────────────────────────

    public Page<AdminDealerResponse> getDealers(Boolean verified, String search, Pageable pageable) {
        Pageable sorted = AdminPageUtils.remapSort(pageable, DEALER_SORT);
        Specification<Dealer> spec = AdminSpecifications.dealers(verified, search);
        return dealerRepository.findAll(spec, sorted).map(this::mapDealer);
    }

    public AdminDealerResponse getDealer(Long id) {
        return mapDealer(getDealerOrThrow(id));
    }

    @Transactional
    public AdminDealerResponse verifyDealer(Long id, VerifyDealerRequest request, User admin) {
        Dealer dealer = getDealerOrThrow(id);
        dealer.setVerified(true);
        dealer.setTier(request.getTier());
        dealer.setVerifiedAt(LocalDateTime.now());
        dealer.setVerifiedBy(admin);
        Dealer saved = dealerRepository.save(dealer);
        notificationService.dealerVerified(dealer.getUser().getId(), dealer.getCompanyName());
        return mapDealer(saved);
    }

    @Transactional
    public AdminDealerResponse disableDealer(Long id) {
        Dealer dealer = getDealerOrThrow(id);
        dealer.setVerified(false);
        User user = dealer.getUser();
        user.setEnabled(false);
        userRepository.save(user);
        return mapDealer(dealerRepository.save(dealer));
    }

    @Transactional
    public AdminDealerResponse createDealer(AdminCreateDealerRequest request) {
        if (userRepository.existsByEmail(request.getEmail().trim().toLowerCase())) {
            throw new IllegalArgumentException("Email already in use");
        }

        User user = User.builder()
                .firstName(request.getFirstName().trim())
                .lastName(request.getLastName().trim())
                .email(request.getEmail().trim().toLowerCase())
                .phone(request.getPhone().trim())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(Role.DEALER)
                .build();
        user = userRepository.save(user);

        Dealer dealer = Dealer.builder()
                .companyName(request.getCompanyName().trim())
                .city(blankToNull(request.getCity()))
                .website(blankToNull(request.getWebsite()))
                .address(blankToNull(request.getAddress()))
                .user(user)
                .build();
        dealer = dealerRepository.save(dealer);
        return mapDealer(dealer);
    }

    @Transactional
    public AdminDealerResponse updateDealer(Long id, AdminUpdateDealerRequest request) {
        Dealer dealer = getDealerOrThrow(id);
        User user = dealer.getUser();

        if (request.getFirstName() != null && !request.getFirstName().isBlank()) {
            user.setFirstName(request.getFirstName().trim());
        }
        if (request.getLastName() != null && !request.getLastName().isBlank()) {
            user.setLastName(request.getLastName().trim());
        }
        if (request.getEmail() != null && !request.getEmail().isBlank()) {
            String email = request.getEmail().trim().toLowerCase();
            if (!email.equals(user.getEmail()) && userRepository.existsByEmail(email)) {
                throw new IllegalArgumentException("Email already in use");
            }
            user.setEmail(email);
        }
        if (request.getPhone() != null && !request.getPhone().isBlank()) {
            user.setPhone(request.getPhone().trim());
        }
        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            user.setPassword(passwordEncoder.encode(request.getPassword()));
        }
        if (request.getEnabled() != null) {
            user.setEnabled(request.getEnabled());
        }
        if (request.getCompanyName() != null && !request.getCompanyName().isBlank()) {
            dealer.setCompanyName(request.getCompanyName().trim());
        }
        if (request.getCity() != null) {
            dealer.setCity(blankToNull(request.getCity()));
        }
        if (request.getWebsite() != null) {
            dealer.setWebsite(blankToNull(request.getWebsite()));
        }
        if (request.getAddress() != null) {
            dealer.setAddress(blankToNull(request.getAddress()));
        }

        userRepository.save(user);
        return mapDealer(dealerRepository.save(dealer));
    }

    @Transactional
    public void deleteDealer(Long id) {
        Dealer dealer = getDealerOrThrow(id);
        Long userId = dealer.getUser().getId();
        dealerRepository.delete(dealer);
        dealerRepository.flush();
        userRepository.deleteById(userId);
    }

    // ─────────────────────────────────────────────
    // USERS
    // ─────────────────────────────────────────────

    public Page<AdminUserResponse> getUsers(String search, Pageable pageable) {
        Specification<User> spec = AdminSpecifications.users(search);
        return userRepository.findAll(spec, pageable).map(AdminUserResponse::from);
    }

    public AdminUserResponse getUser(Long id) {
        return AdminUserResponse.from(getUserOrThrow(id));
    }

    @Transactional
    public AdminUserResponse toggleUserEnabled(Long id, boolean enabled) {
        User user = getUserOrThrow(id);
        if (user.getRole() == com.cars.user.Role.ADMIN) {
            throw new IllegalArgumentException("Admin accounts are managed under Admin Users");
        }
        user.setEnabled(enabled);
        return AdminUserResponse.from(userRepository.save(user));
    }

    @Transactional
    public AdminUserResponse createUser(AdminCreateUserRequest request) {
        if (request.getRole() == Role.ADMIN) {
            throw new IllegalArgumentException("Admin accounts are managed under Admin Users");
        }
        if (userRepository.existsByEmail(request.getEmail().trim().toLowerCase())) {
            throw new IllegalArgumentException("Email already in use");
        }
        if (request.getRole() == Role.DEALER
                && (request.getCompanyName() == null || request.getCompanyName().isBlank())) {
            throw new IllegalArgumentException("Company name is required for dealers");
        }

        User user = User.builder()
                .firstName(request.getFirstName().trim())
                .lastName(request.getLastName().trim())
                .email(request.getEmail().trim().toLowerCase())
                .phone(request.getPhone().trim())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(request.getRole())
                .build();
        user = userRepository.save(user);

        if (user.getRole() == Role.DEALER) {
            Dealer dealer = Dealer.builder()
                    .companyName(request.getCompanyName().trim())
                    .user(user)
                    .build();
            dealerRepository.save(dealer);
        }

        return AdminUserResponse.from(userRepository.findById(user.getId()).orElseThrow());
    }

    @Transactional
    public AdminUserResponse updateUser(Long id, AdminUpdateUserRequest request) {
        User user = getUserOrThrow(id);
        if (user.getRole() == Role.ADMIN) {
            throw new IllegalArgumentException("Admin accounts are managed under Admin Users");
        }
        if (request.getRole() == Role.ADMIN) {
            throw new IllegalArgumentException("Cannot assign admin role here");
        }

        if (request.getFirstName() != null && !request.getFirstName().isBlank()) {
            user.setFirstName(request.getFirstName().trim());
        }
        if (request.getLastName() != null && !request.getLastName().isBlank()) {
            user.setLastName(request.getLastName().trim());
        }
        if (request.getEmail() != null && !request.getEmail().isBlank()) {
            String email = request.getEmail().trim().toLowerCase();
            if (!email.equals(user.getEmail()) && userRepository.existsByEmail(email)) {
                throw new IllegalArgumentException("Email already in use");
            }
            user.setEmail(email);
        }
        if (request.getPhone() != null && !request.getPhone().isBlank()) {
            user.setPhone(request.getPhone().trim());
        }
        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            user.setPassword(passwordEncoder.encode(request.getPassword()));
        }
        if (request.getEnabled() != null) {
            user.setEnabled(request.getEnabled());
        }
        if (request.getRole() != null && request.getRole() != user.getRole()) {
            if (user.getRole() == Role.DEALER && request.getRole() == Role.BUYER) {
                if (user.getDealer() != null) {
                    dealerRepository.delete(user.getDealer());
                }
            } else if (request.getRole() == Role.DEALER && user.getRole() == Role.BUYER) {
                if (user.getDealer() == null) {
                    dealerRepository.save(Dealer.builder()
                            .companyName(user.getFirstName() + " " + user.getLastName())
                            .user(user)
                            .build());
                }
            }
            user.setRole(request.getRole());
        }

        return AdminUserResponse.from(userRepository.save(user));
    }

    @Transactional
    public void deleteUser(Long id) {
        User user = getUserOrThrow(id);
        if (user.getRole() == Role.ADMIN) {
            throw new IllegalArgumentException("Admin accounts are managed under Admin Users");
        }
        userRepository.delete(user);
    }

    // ─────────────────────────────────────────────
    // VERIFICATION REQUESTS
    // ─────────────────────────────────────────────

    public Page<AdminVerificationRequestResponse> getVerificationRequests(String status, Pageable pageable) {
        return verificationRepository.findByStatusOrderByCreatedAtAsc(status, pageable)
                .map(AdminVerificationRequestResponse::from);
    }

    @Transactional
    public AdminVerificationRequestResponse approveVerificationRequest(Long id, User admin) {
        DealerVerificationRequest req = getVerificationRequestOrThrow(id);
        if (!"PENDING".equals(req.getStatus())) {
            throw new IllegalStateException("Request is not pending");
        }
        req.setStatus("APPROVED");
        req.setReviewedBy(admin);
        req.setReviewedAt(LocalDateTime.now());
        verificationRepository.save(req);

        VerifyDealerRequest verifyReq = new VerifyDealerRequest();
        verifyReq.setTier(DealerTier.TIER_2);
        verifyDealer(req.getDealer().getId(), verifyReq, admin);
        return AdminVerificationRequestResponse.from(req);
    }

    @Transactional
    public AdminVerificationRequestResponse rejectVerificationRequest(
            Long id, String reason, User admin
    ) {
        DealerVerificationRequest req = getVerificationRequestOrThrow(id);
        if (!"PENDING".equals(req.getStatus())) {
            throw new IllegalStateException("Request is not pending");
        }
        req.setStatus("REJECTED");
        req.setRejectionReason(reason);
        req.setReviewedBy(admin);
        req.setReviewedAt(LocalDateTime.now());
        DealerVerificationRequest saved = verificationRepository.save(req);
        notificationService.dealerVerificationRejected(
                req.getDealer().getUser().getId(), reason);
        return AdminVerificationRequestResponse.from(saved);
    }

    private DealerVerificationRequest getVerificationRequestOrThrow(Long id) {
        return verificationRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Verification request not found: " + id));
    }

    // ─────────────────────────────────────────────
    // STATISTICS
    // ─────────────────────────────────────────────

    public AdminStatsResponse getStats() {
        long totalListings = carRepository.count();
        long pendingModeration = carRepository.countByStatus(CarStatus.PENDING_REVIEW);
        long activeListings = carRepository.countByStatus(CarStatus.ACTIVE);
        long totalDealers = dealerRepository.count();
        long verifiedDealers = dealerRepository.countByVerified(true);
        long totalUsers = userRepository.count();

        List<AdminStatsResponse.MonthlyCount> monthlyListings =
                toMonthlyCounts(carRepository.findMonthlyListingCounts(12));
        List<AdminStatsResponse.MonthlyCount> monthlyDealers =
                toMonthlyCounts(dealerRepository.findMonthlyDealerCounts(12));

        Map<String, Long> fuelDist = new LinkedHashMap<>();
        carRepository.findFuelTypeDistribution()
                .forEach(row -> fuelDist.put(String.valueOf(row[0]), ((Number) row[1]).longValue()));

        return AdminStatsResponse.builder()
                .totalListings(totalListings)
                .pendingModeration(pendingModeration)
                .activeListings(activeListings)
                .totalDealers(totalDealers)
                .verifiedDealers(verifiedDealers)
                .totalUsers(totalUsers)
                .monthlyListings(monthlyListings)
                .monthlyDealers(monthlyDealers)
                .fuelTypeDistribution(fuelDist)
                .build();
    }

    // ─────────────────────────────────────────────
    // Helpers
    // ─────────────────────────────────────────────

    private Car getCarOrThrow(Long id) {
        return carRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Car not found: " + id));
    }

    private Dealer getDealerOrThrow(Long id) {
        return dealerRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Dealer not found: " + id));
    }

    private User getUserOrThrow(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + id));
    }

    private AdminDealerResponse mapDealer(Dealer dealer) {
        long activeCars = carRepository.countByDealerIdAndStatus(dealer.getId(), CarStatus.ACTIVE);
        long totalCars = carRepository.countByDealerId(dealer.getId());
        return AdminDealerResponse.from(dealer, activeCars, totalCars);
    }

    private List<AdminStatsResponse.MonthlyCount> toMonthlyCounts(List<Object[]> rows) {
        return rows.stream()
                .map(row -> new AdminStatsResponse.MonthlyCount(
                        String.valueOf(row[0]),
                        ((Number) row[1]).longValue()
                ))
                .toList();
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
