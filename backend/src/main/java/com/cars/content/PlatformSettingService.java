package com.cars.content;

import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.content.dto.PlatformSettingResponse;
import com.cars.content.dto.UpdatePlatformSettingRequest;
import com.cars.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class PlatformSettingService {

    /** Public site contacts — dealers_email omitted while showroom program is paused. */
    private static final Set<String> PUBLIC_KEYS = Set.of(
            "support_email", "abuse_email", "contact_phone",
            "support_hours_az", "support_hours_en", "support_hours_ru"
    );

    private final PlatformSettingRepository platformSettingRepository;

    @Transactional(readOnly = true)
    public List<PlatformSettingResponse> listAll() {
        return platformSettingRepository.findAllByOrderByKeyAsc().stream()
                .map(PlatformSettingResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public Map<String, String> publicSettings() {
        return platformSettingRepository.findAllByOrderByKeyAsc().stream()
                .filter(s -> PUBLIC_KEYS.contains(s.getKey()))
                .collect(java.util.stream.Collectors.toMap(
                        PlatformSetting::getKey,
                        PlatformSetting::getValue,
                        (a, b) -> a,
                        java.util.LinkedHashMap::new
                ));
    }

    @Transactional
    public PlatformSettingResponse update(User admin, String key, UpdatePlatformSettingRequest request) {
        PlatformSetting setting = platformSettingRepository.findById(key)
                .orElseThrow(() -> ApiErrors.notFound(ErrorCode.SETTING_NOT_FOUND));
        setting.setValue(request.value());
        setting.setUpdatedBy(admin);
        return PlatformSettingResponse.from(platformSettingRepository.save(setting));
    }
}
