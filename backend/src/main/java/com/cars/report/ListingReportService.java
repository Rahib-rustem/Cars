package com.cars.report;

import com.cars.car.Car;
import com.cars.car.CarRepository;
import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.report.dto.ListingReportResponse;
import com.cars.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ListingReportService {

    private final ListingReportRepository listingReportRepository;
    private final CarRepository carRepository;

    @Transactional
    public void report(Long carId, ListingReportReason reason, String message, User reporter) {
        if (reason == ListingReportReason.OTHER && (message == null || message.isBlank())) {
            throw ApiErrors.badRequest(ErrorCode.LISTING_REPORT_MESSAGE_REQUIRED);
        }
        if (listingReportRepository.existsByCarIdAndReporterId(carId, reporter.getId())) {
            throw ApiErrors.conflict(ErrorCode.LISTING_ALREADY_REPORTED);
        }
        Car car = carRepository.findById(carId)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.CAR_NOT_FOUND, "id", carId));

        ListingReport report = ListingReport.builder()
                .car(car)
                .reporter(reporter)
                .reason(reason)
                .message(message == null ? null : message.trim())
                .build();
        listingReportRepository.save(report);
    }

    /** Lets the frontend hide/disable the report action once this user has already
     * reported this listing, instead of only finding out from a 409 on submit. */
    @Transactional(readOnly = true)
    public boolean hasReported(Long carId, Long reporterId) {
        return listingReportRepository.existsByCarIdAndReporterId(carId, reporterId);
    }

    /** Admin review queue — newest first. A report disappears once dismissed; there is no
     * separate "resolved" status to track (see docs/REPORTS.md §4). */
    @Transactional(readOnly = true)
    public Page<ListingReportResponse> listAll(Pageable pageable) {
        return listingReportRepository.findAllByOrderByCreatedAtDesc(pageable)
                .map(ListingReportResponse::from);
    }

    @Transactional(readOnly = true)
    public long count() {
        return listingReportRepository.count();
    }

    /** Admin has read/handled the report — removes it from the queue. */
    @Transactional
    public void dismiss(Long id) {
        if (!listingReportRepository.existsById(id)) {
            throw ApiErrors.notFound(ErrorCode.LISTING_REPORT_NOT_FOUND, "id", id);
        }
        listingReportRepository.deleteById(id);
    }
}
