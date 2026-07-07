package com.cars.admin;

import com.cars.admin.dto.*;
import com.cars.car.CarStatus;
import com.cars.user.User;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;
    private final AdminPermissionService adminPermissionService;

    // ─────────────────────────────────────────────
    // CARS
    // ─────────────────────────────────────────────

    @GetMapping("/cars")
    public ResponseEntity<Page<AdminCarResponse>> getCars(
            @RequestParam(required = false) CarStatus status,
            @RequestParam(required = false) String search,
            @PageableDefault(size = 20, sort = "createdAt") Pageable pageable
    ) {
        return ResponseEntity.ok(adminService.getCars(status, search, pageable));
    }

    @GetMapping("/cars/{id}")
    public ResponseEntity<AdminCarResponse> getCar(@PathVariable Long id) {
        return ResponseEntity.ok(adminService.getCar(id));
    }

    @PatchMapping("/cars/{id}/approve")
    public ResponseEntity<AdminCarResponse> approveCar(@PathVariable Long id) {
        return ResponseEntity.ok(adminService.approveCar(id));
    }

    @PatchMapping("/cars/{id}/reject")
    public ResponseEntity<AdminCarResponse> rejectCar(
            @PathVariable Long id,
            @Valid @RequestBody RejectCarRequest request
    ) {
        return ResponseEntity.ok(adminService.rejectCar(id, request.getReason()));
    }

    @PatchMapping("/cars/{id}/archive")
    public ResponseEntity<AdminCarResponse> archiveCar(@PathVariable Long id) {
        return ResponseEntity.ok(adminService.archiveCar(id));
    }

    @DeleteMapping("/cars/{id}")
    public ResponseEntity<Void> deleteCar(@PathVariable Long id) {
        adminService.deleteCar(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/cars/bulk/archive")
    public ResponseEntity<BulkActionResponse> bulkArchiveCars(@Valid @RequestBody BulkIdsRequest request) {
        return ResponseEntity.ok(adminService.bulkArchiveCars(request.getIds()));
    }

    @PostMapping("/cars/bulk/delete")
    public ResponseEntity<BulkActionResponse> bulkDeleteCars(@Valid @RequestBody BulkIdsRequest request) {
        return ResponseEntity.ok(adminService.bulkDeleteCars(request.getIds()));
    }

    // ─────────────────────────────────────────────
    // MODERATION QUEUE
    // ─────────────────────────────────────────────

    @GetMapping("/moderation/queue")
    public ResponseEntity<Page<AdminCarResponse>> getModerationQueue(
            @RequestParam(required = false) String search,
            @PageableDefault(size = 20, sort = "createdAt") Pageable pageable
    ) {
        return ResponseEntity.ok(adminService.getModerationQueue(search, pageable));
    }

    @GetMapping("/moderation/count")
    public ResponseEntity<java.util.Map<String, Long>> getModerationCount() {
        return ResponseEntity.ok(java.util.Map.of("count", adminService.getModerationCount()));
    }

    // ─────────────────────────────────────────────
    // DEALERS
    // ─────────────────────────────────────────────

    @GetMapping("/dealers")
    public ResponseEntity<Page<AdminDealerResponse>> getDealers(
            @RequestParam(required = false) Boolean verified,
            @RequestParam(required = false) String search,
            @PageableDefault(size = 20, sort = "createdAt") Pageable pageable
    ) {
        return ResponseEntity.ok(adminService.getDealers(verified, search, pageable));
    }

    @GetMapping("/dealers/{id}")
    public ResponseEntity<AdminDealerResponse> getDealer(@PathVariable Long id) {
        return ResponseEntity.ok(adminService.getDealer(id));
    }

    @PatchMapping("/dealers/{id}/verify")
    public ResponseEntity<AdminDealerResponse> verifyDealer(
            @PathVariable Long id,
            @Valid @RequestBody VerifyDealerRequest request,
            @AuthenticationPrincipal User admin
    ) {
        return ResponseEntity.ok(adminService.verifyDealer(id, request, admin));
    }

    @PatchMapping("/dealers/{id}/disable")
    public ResponseEntity<AdminDealerResponse> disableDealer(@PathVariable Long id) {
        return ResponseEntity.ok(adminService.disableDealer(id));
    }

    // ─────────────────────────────────────────────
    // USERS
    // ─────────────────────────────────────────────

    @GetMapping("/users")
    public ResponseEntity<Page<AdminUserResponse>> getUsers(
            @RequestParam(required = false) String search,
            @PageableDefault(size = 20, sort = "createdAt") Pageable pageable
    ) {
        return ResponseEntity.ok(adminService.getUsers(search, pageable));
    }

    @GetMapping("/users/{id}")
    public ResponseEntity<AdminUserResponse> getUser(@PathVariable Long id) {
        return ResponseEntity.ok(adminService.getUser(id));
    }

    @PatchMapping("/users/{id}/enable")
    public ResponseEntity<AdminUserResponse> enableUser(@PathVariable Long id) {
        return ResponseEntity.ok(adminService.toggleUserEnabled(id, true));
    }

    @PatchMapping("/users/{id}/disable")
    public ResponseEntity<AdminUserResponse> disableUser(@PathVariable Long id) {
        return ResponseEntity.ok(adminService.toggleUserEnabled(id, false));
    }

    // ─────────────────────────────────────────────
    // DEALER VERIFICATION REQUESTS
    // ─────────────────────────────────────────────

    @GetMapping("/verification-requests")
    public ResponseEntity<Page<AdminVerificationRequestResponse>> getVerificationRequests(
            @RequestParam(defaultValue = "PENDING") String status,
            @PageableDefault(size = 20) Pageable pageable
    ) {
        return ResponseEntity.ok(adminService.getVerificationRequests(status, pageable));
    }

    @PatchMapping("/verification-requests/{id}/approve")
    public ResponseEntity<AdminVerificationRequestResponse> approveVerificationRequest(
            @PathVariable Long id,
            @AuthenticationPrincipal User admin
    ) {
        return ResponseEntity.ok(adminService.approveVerificationRequest(id, admin));
    }

    @PatchMapping("/verification-requests/{id}/reject")
    public ResponseEntity<AdminVerificationRequestResponse> rejectVerificationRequest(
            @PathVariable Long id,
            @Valid @RequestBody RejectVerificationRequest request,
            @AuthenticationPrincipal User admin
    ) {
        return ResponseEntity.ok(adminService.rejectVerificationRequest(id, request.getReason(), admin));
    }

    // ─────────────────────────────────────────────
    // STATISTICS
    // ─────────────────────────────────────────────

    @GetMapping("/stats")
    public ResponseEntity<AdminStatsResponse> getStats(@AuthenticationPrincipal User admin) {
        adminPermissionService.requireStatisticsOrDashboardRead(admin);
        return ResponseEntity.ok(adminService.getStats());
    }
}
