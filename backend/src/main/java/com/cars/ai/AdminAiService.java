package com.cars.ai;

import com.cars.ai.dto.AiModerationEventResponse;
import com.cars.ai.dto.UpdateListingTrustRequest;
import com.cars.ai.dto.UpdateListingTrustResponse;
import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.user.ListingTrust;
import com.cars.user.User;
import com.cars.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class AdminAiService {

    private final AiModerationEventRepository eventRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public Page<AiModerationEventResponse> events(Long carId, Pageable pageable) {
        Page<AiModerationEvent> page = carId != null
                ? eventRepository.findByCarIdOrderByCreatedAtDesc(carId, pageable)
                : eventRepository.findAllByOrderByCreatedAtDesc(pageable);
        return page.map(AiModerationEventResponse::from);
    }

    @Transactional
    public UpdateListingTrustResponse updateListingTrust(Long userId, UpdateListingTrustRequest request, Long adminId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.USER_NOT_FOUND, "id", userId));
        ListingTrust trust = request.getListingTrust();
        user.setListingTrust(trust);
        user.setListingTrustUpdatedAt(LocalDateTime.now());
        user.setListingTrustUpdatedBy(adminId);
        userRepository.save(user);

        eventRepository.save(AiModerationEvent.builder()
                .userId(userId)
                .stage(ModerationStage.ADMIN)
                .decision(trust == ListingTrust.TRUSTED ? ModerationDecision.APPROVE : ModerationDecision.REVIEW)
                .provider("admin_trust")
                .message("listing_trust=" + trust.name())
                .build());

        return UpdateListingTrustResponse.builder()
                .userId(userId)
                .listingTrust(trust)
                .build();
    }
}
