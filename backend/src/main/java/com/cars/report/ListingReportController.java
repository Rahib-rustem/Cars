package com.cars.report;

import com.cars.user.User;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/cars")
@RequiredArgsConstructor
public class ListingReportController {

    private final ListingReportService listingReportService;

    @PostMapping("/{carId}/reports")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Void> report(
            @PathVariable Long carId,
            @Valid @RequestBody ReportListingRequest request,
            @AuthenticationPrincipal User user
    ) {
        listingReportService.report(carId, request.getMessage(), user);
        return ResponseEntity.noContent().build();
    }
}
