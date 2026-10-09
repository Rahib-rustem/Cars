package com.cars.admin;

import com.cars.admin.dto.*;
import com.cars.car.CarStatus;
import com.cars.car.CreateCarRequest;
import com.cars.user.User;
import com.cars.dealer.DealerBusinessType;
import com.cars.dealer.BusinessApplicationService;
import com.cars.dealer.BusinessApplicationStatus;
import com.cars.dealer.dto.AdminUpdateBusinessApplicationRequest;
import com.cars.dealer.dto.ApproveBusinessApplicationRequest;
import com.cars.dealer.dto.BusinessApplicationResponse;
import com.cars.dealer.dto.BusinessApplicationReviewRequest;
import com.cars.report.ListingReportService;
import com.cars.report.dto.ListingReportResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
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
    private final BusinessApplicationService businessApplicationService;
    private final ListingReportService listingReportService;

    // ─────────────────────────────────────────────
    // CARS
    // ─────────────────────────────────────────────

    @GetMapping("/cars")
    @RequirePermission("cars.read")
    public ResponseEntity<Page<AdminCarResponse>> getCars(
            @RequestParam(required = false) CarStatus status,
            @RequestParam(required = false) String search,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(adminService.getCars(status, search, pageable));
    }

    @GetMapping("/cars/{id}")
    @RequirePermission("cars.read")
    public ResponseEntity<AdminCarResponse> getCar(@PathVariable Long id) {
        return ResponseEntity.ok(adminService.getCar(id));
    }

    @PostMapping("/cars")
    @RequirePermission("cars.create")
    public ResponseEntity<AdminCarResponse> createCar(@Valid @RequestBody AdminCreateCarRequest request) {
        return ResponseEntity.status(201).body(adminService.createCar(request));
    }

    @PutMapping("/cars/{id}")
    @RequirePermission("cars.update")
    public ResponseEntity<AdminCarResponse> updateCar(
            @PathVariable Long id,
            @Valid @RequestBody CreateCarRequest request
    ) {
        return ResponseEntity.ok(adminService.updateCar(id, request));
    }

    @PatchMapping("/cars/{id}/approve")
    @RequirePermission("moderation.update")
    public ResponseEntity<AdminCarResponse> approveCar(
            @AuthenticationPrincipal User admin,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(adminService.approveCar(id, admin.getId()));
    }

    @PatchMapping("/cars/{id}/reject")
    @RequirePermission("moderation.update")
    public ResponseEntity<AdminCarResponse> rejectCar(
            @AuthenticationPrincipal User admin,
            @PathVariable Long id,
            @Valid @RequestBody RejectCarRequest request
    ) {
        return ResponseEntity.ok(adminService.rejectCar(id, request.getReason(), admin.getId()));
    }

    @PatchMapping("/cars/{id}/archive")
    @RequirePermission("cars.update")
    public ResponseEntity<AdminCarResponse> archiveCar(@PathVariable Long id) {
        return ResponseEntity.ok(adminService.archiveCar(id));
    }

    @DeleteMapping("/cars/{id}")
    @RequirePermission("cars.delete")
    public ResponseEntity<Void> deleteCar(@PathVariable Long id) {
        adminService.deleteCar(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/cars/bulk/archive")
    @RequirePermission("cars.update")
    public ResponseEntity<BulkActionResponse> bulkArchiveCars(@Valid @RequestBody BulkIdsRequest request) {
        return ResponseEntity.ok(adminService.bulkArchiveCars(request.getIds()));
    }

    @PostMapping("/cars/bulk/delete")
    @RequirePermission("cars.delete")
    public ResponseEntity<BulkActionResponse> bulkDeleteCars(@Valid @RequestBody BulkIdsRequest request) {
        return ResponseEntity.ok(adminService.bulkDeleteCars(request.getIds()));
    }

    // ─────────────────────────────────────────────
    // MODERATION QUEUE
    // ─────────────────────────────────────────────

    @GetMapping("/moderation/queue")
    @RequirePermission("moderation.read")
    public ResponseEntity<Page<AdminCarResponse>> getModerationQueue(
            @RequestParam(required = false) CarStatus status,
            @RequestParam(required = false) String search,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(adminService.getModerationQueue(status, search, pageable));
    }

    @GetMapping("/moderation/count")
    @RequirePermission("moderation.read")
    public ResponseEntity<java.util.Map<String, Long>> getModerationCount() {
        return ResponseEntity.ok(java.util.Map.of("count", adminService.getModerationCount()));
    }

    // ─────────────────────────────────────────────
    // DEALERS
    // ─────────────────────────────────────────────

    @GetMapping("/dealers")
    @RequirePermission("dealers.read")
    public ResponseEntity<Page<AdminDealerResponse>> getDealers(
            @RequestParam(required = false) Boolean verified,
            @RequestParam(required = false) DealerBusinessType businessType,
            @RequestParam(required = false) String search,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(adminService.getDealers(verified, businessType, search, pageable));
    }

    @GetMapping("/dealers/{id}")
    @RequirePermission("dealers.read")
    public ResponseEntity<AdminDealerResponse> getDealer(@PathVariable Long id) {
        return ResponseEntity.ok(adminService.getDealer(id));
    }

    /** The business application this dealer was created from — the only record of what they originally submitted. */
    @GetMapping("/dealers/{id}/application")
    @RequirePermission("dealers.read")
    public ResponseEntity<BusinessApplicationResponse> getDealerApplication(@PathVariable Long id) {
        BusinessApplicationResponse response = adminService.getDealerApplication(id);
        return response == null ? ResponseEntity.noContent().build() : ResponseEntity.ok(response);
    }

    @PostMapping("/dealers")
    @RequirePermission("dealers.create")
    public ResponseEntity<AdminDealerResponse> createDealer(@Valid @RequestBody AdminCreateDealerRequest request) {
        return ResponseEntity.status(201).body(adminService.createDealer(request));
    }

    @PutMapping("/dealers/{id}")
    @RequirePermission("dealers.update")
    public ResponseEntity<AdminDealerResponse> updateDealer(
            @PathVariable Long id,
            @Valid @RequestBody AdminUpdateDealerRequest request
    ) {
        return ResponseEntity.ok(adminService.updateDealer(id, request));
    }

    @DeleteMapping("/dealers/{id}")
    @RequirePermission("dealers.delete")
    public ResponseEntity<Void> deleteDealer(@PathVariable Long id) {
        adminService.deleteDealer(id);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/dealers/{id}/verify")
    @RequirePermission("dealers.update")
    public ResponseEntity<AdminDealerResponse> verifyDealer(
            @PathVariable Long id,
            @Valid @RequestBody VerifyDealerRequest request,
            @AuthenticationPrincipal User admin
    ) {
        return ResponseEntity.ok(adminService.verifyDealer(id, request, admin));
    }

    @PatchMapping("/dealers/{id}/disable")
    @RequirePermission("dealers.update")
    public ResponseEntity<AdminDealerResponse> disableDealer(@PathVariable Long id) {
        return ResponseEntity.ok(adminService.disableDealer(id));
    }

    @GetMapping("/business-applications")
    @RequirePermission("dealers.read")
    public ResponseEntity<Page<BusinessApplicationResponse>> getBusinessApplications(
            @RequestParam(defaultValue = "PENDING") BusinessApplicationStatus status,
            @PageableDefault(size = 20, sort = "createdAt") Pageable pageable
    ) {
        return ResponseEntity.ok(businessApplicationService.byStatus(status, pageable));
    }

    @GetMapping("/business-applications/count")
    @RequirePermission("dealers.read")
    public ResponseEntity<java.util.Map<String, Object>> getBusinessApplicationsCount() {
        java.util.List<Long> ids = businessApplicationService.pendingIds();
        return ResponseEntity.ok(java.util.Map.of(
                "count", (long) ids.size(),
                "ids", ids
        ));
    }

    @PatchMapping("/business-applications/{id}")
    @RequirePermission("dealers.update")
    public ResponseEntity<BusinessApplicationResponse> updateBusinessApplication(
            @PathVariable Long id,
            @Valid @RequestBody AdminUpdateBusinessApplicationRequest request
    ) {
        return ResponseEntity.ok(businessApplicationService.adminUpdate(id, request));
    }

    @PatchMapping("/business-applications/{id}/approve")
    @RequirePermission("dealers.update")
    public ResponseEntity<BusinessApplicationResponse> approveBusinessApplication(
            @PathVariable Long id,
            @RequestBody(required = false) ApproveBusinessApplicationRequest request,
            @AuthenticationPrincipal User admin
    ) {
        boolean publishNow = request != null && request.publishNow();
        return ResponseEntity.ok(businessApplicationService.approve(id, admin, publishNow));
    }

    @PatchMapping("/business-applications/{id}/reject")
    @RequirePermission("dealers.update")
    public ResponseEntity<BusinessApplicationResponse> rejectBusinessApplication(
            @PathVariable Long id,
            @Valid @RequestBody BusinessApplicationReviewRequest request,
            @AuthenticationPrincipal User admin
    ) {
        return ResponseEntity.ok(businessApplicationService.reject(id, request.reason(), admin));
    }

    // ─────────────────────────────────────────────
    // LISTING REPORTS
    // ─────────────────────────────────────────────

    @GetMapping("/listing-reports")
    @RequirePermission("reports.read")
    public ResponseEntity<Page<ListingReportResponse>> getListingReports(
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(listingReportService.listAll(pageable));
    }

    @GetMapping("/listing-reports/count")
    @RequirePermission("reports.read")
    public ResponseEntity<java.util.Map<String, Long>> getListingReportsCount() {
        return ResponseEntity.ok(java.util.Map.of("count", listingReportService.count()));
    }

    @DeleteMapping("/listing-reports/{id}")
    @RequirePermission("reports.delete")
    public ResponseEntity<Void> dismissListingReport(@PathVariable Long id) {
        listingReportService.dismiss(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/dealers/{id}/brand-authorizations")
    @RequirePermission("dealers.read")
    public ResponseEntity<java.util.List<DealerBrandAuthorizationResponse>> getDealerBrandAuthorizations(
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(adminService.getDealerBrandAuthorizations(id));
    }

    @PostMapping("/dealers/{id}/brand-authorizations")
    @RequirePermission("dealers.update")
    public ResponseEntity<DealerBrandAuthorizationResponse> createDealerBrandAuthorization(
            @PathVariable Long id,
            @Valid @RequestBody DealerBrandAuthorizationRequest request
    ) {
        return ResponseEntity.status(201).body(adminService.createDealerBrandAuthorization(id, request));
    }

    @PatchMapping("/dealer-brand-authorizations/{id}/approve")
    @RequirePermission("dealers.update")
    public ResponseEntity<DealerBrandAuthorizationResponse> approveDealerBrandAuthorization(
            @PathVariable Long id,
            @AuthenticationPrincipal User admin
    ) {
        return ResponseEntity.ok(adminService.approveDealerBrandAuthorization(id, admin));
    }

    @PatchMapping("/dealer-brand-authorizations/{id}/revoke")
    @RequirePermission("dealers.update")
    public ResponseEntity<DealerBrandAuthorizationResponse> revokeDealerBrandAuthorization(
            @PathVariable Long id,
            @AuthenticationPrincipal User admin
    ) {
        return ResponseEntity.ok(adminService.revokeDealerBrandAuthorization(id, admin));
    }

    // ─────────────────────────────────────────────
    // USERS
    // ─────────────────────────────────────────────

    @GetMapping("/users")
    @RequirePermission("users.read")
    public ResponseEntity<Page<AdminUserResponse>> getUsers(
            @RequestParam(required = false) String search,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(adminService.getUsers(search, pageable));
    }

    @GetMapping("/users/{id}")
    @RequirePermission("users.read")
    public ResponseEntity<AdminUserResponse> getUser(@PathVariable Long id) {
        return ResponseEntity.ok(adminService.getUser(id));
    }

    @PostMapping("/users")
    @RequirePermission("users.create")
    public ResponseEntity<AdminUserResponse> createUser(@Valid @RequestBody AdminCreateUserRequest request) {
        return ResponseEntity.status(201).body(adminService.createUser(request));
    }

    @PutMapping("/users/{id}")
    @RequirePermission("users.update")
    public ResponseEntity<AdminUserResponse> updateUser(
            @PathVariable Long id,
            @Valid @RequestBody AdminUpdateUserRequest request
    ) {
        return ResponseEntity.ok(adminService.updateUser(id, request));
    }

    @DeleteMapping("/users/{id}")
    @RequirePermission("users.delete")
    public ResponseEntity<Void> deleteUser(@AuthenticationPrincipal User admin, @PathVariable Long id) {
        adminService.deleteUser(id, admin.getId());
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/users/{id}/enable")
    @RequirePermission("users.update")
    public ResponseEntity<AdminUserResponse> enableUser(@AuthenticationPrincipal User admin, @PathVariable Long id) {
        return ResponseEntity.ok(adminService.toggleUserEnabled(id, true, admin.getId()));
    }

    @PatchMapping("/users/{id}/disable")
    @RequirePermission("users.update")
    public ResponseEntity<AdminUserResponse> disableUser(@AuthenticationPrincipal User admin, @PathVariable Long id) {
        return ResponseEntity.ok(adminService.toggleUserEnabled(id, false, admin.getId()));
    }

    // ─────────────────────────────────────────────
    // DEALER VERIFICATION REQUESTS
    // ─────────────────────────────────────────────

    @GetMapping("/verification-requests")
    @RequirePermission("dealers.read")
    public ResponseEntity<Page<AdminVerificationRequestResponse>> getVerificationRequests(
            @RequestParam(defaultValue = "PENDING") String status,
            @PageableDefault(size = 20) Pageable pageable
    ) {
        return ResponseEntity.ok(adminService.getVerificationRequests(status, pageable));
    }

    @PatchMapping("/verification-requests/{id}/approve")
    @RequirePermission("dealers.update")
    public ResponseEntity<AdminVerificationRequestResponse> approveVerificationRequest(
            @PathVariable Long id,
            @AuthenticationPrincipal User admin
    ) {
        return ResponseEntity.ok(adminService.approveVerificationRequest(id, admin));
    }

    @PatchMapping("/verification-requests/{id}/reject")
    @RequirePermission("dealers.update")
    public ResponseEntity<AdminVerificationRequestResponse> rejectVerificationRequest(
            @PathVariable Long id,
            @Valid @RequestBody RejectVerificationRequest request,
            @AuthenticationPrincipal User admin
    ) {
        return ResponseEntity.ok(adminService.rejectVerificationRequest(id, request.getReason(), admin));
    }

    @GetMapping("/salon-reviews")
    @RequirePermission("dealers.read")
    public ResponseEntity<Page<com.cars.dealer.dto.AdminSalonReviewResponse>> getSalonReviews(
            @PageableDefault(size = 20) Pageable pageable
    ) {
        return ResponseEntity.ok(adminService.getSalonReviews(pageable));
    }

    @GetMapping("/salon-reviews/count")
    @RequirePermission("dealers.read")
    public ResponseEntity<java.util.Map<String, Object>> getSalonReviewsCount() {
        java.util.List<Long> ids = adminService.getPendingSalonReviewIds();
        return ResponseEntity.ok(java.util.Map.of(
                "count", (long) ids.size(),
                "ids", ids
        ));
    }

    @PatchMapping("/salon-reviews/{dealerId}/approve")
    @RequirePermission("dealers.update")
    public ResponseEntity<com.cars.dealer.dto.DealerSalonResponse> approveSalonReview(
            @PathVariable Long dealerId,
            @AuthenticationPrincipal User admin
    ) {
        return ResponseEntity.ok(adminService.approveSalonReview(dealerId, admin));
    }

    @PatchMapping("/salon-reviews/{dealerId}/reject")
    @RequirePermission("dealers.update")
    public ResponseEntity<com.cars.dealer.dto.DealerSalonResponse> rejectSalonReview(
            @PathVariable Long dealerId,
            @Valid @RequestBody com.cars.dealer.dto.RejectSalonRequest request,
            @AuthenticationPrincipal User admin
    ) {
        return ResponseEntity.ok(adminService.rejectSalonReview(dealerId, request.getReason(), admin));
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
