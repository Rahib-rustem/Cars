package com.cars.inquiry;

import com.cars.car.CarRepository;
import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.notification.NotificationService;
import com.cars.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Service
@RequiredArgsConstructor
public class InquiryService {

    private final InquiryRepository inquiryRepository;
    private final CarRepository carRepository;
    private final NotificationService notificationService;

    @Transactional
    public Inquiry createInquiry(Long carId, String message, User user) {
        if (user == null) {
            throw ApiErrors.unauthorized(ErrorCode.AUTH_UNAUTHORIZED);
        }
        if (!StringUtils.hasText(message)) {
            throw ApiErrors.badRequest(ErrorCode.VALIDATION_REQUIRED);
        }

        var car = carRepository.findById(carId)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.CAR_NOT_FOUND, "id", carId));

        String contactName = user.getFirstName() + " " + user.getLastName();
        String contactEmail = StringUtils.hasText(user.getEmail())
                ? user.getEmail()
                : user.getPhone() + "@otp.placeholder";
        String contactPhone = user.getPhone();

        Inquiry inquiry = Inquiry.builder()
                .message(message.trim())
                .contactName(contactName.trim())
                .contactEmail(contactEmail.trim())
                .contactPhone(contactPhone)
                .car(car)
                .buyer(user)
                .build();

        Inquiry saved = inquiryRepository.save(inquiry);
        User seller = car.getSellerUser();
        if (seller != null) {
            notificationService.inquiryReceived(seller.getId(), saved.getId(),
                    car.getMake() + " " + car.getModel());
        }
        return saved;
    }

    public Page<Inquiry> getDealerInquiries(Long dealerId, Pageable pageable) {
        return inquiryRepository.findByCarDealerId(dealerId, pageable);
    }

    public Page<Inquiry> getBuyerInquiries(Long buyerId, Pageable pageable) {
        return inquiryRepository.findByBuyerId(buyerId, pageable);
    }

    @Transactional
    public Inquiry markAsRead(Long id) {
        Inquiry inquiry = inquiryRepository.findById(id)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.INQUIRY_NOT_FOUND, "id", id));
        inquiry.setRead(true);
        return inquiryRepository.save(inquiry);
    }

    public long countUnread(Long dealerId) {
        return inquiryRepository.countByCarDealerIdAndReadFalse(dealerId);
    }
}
