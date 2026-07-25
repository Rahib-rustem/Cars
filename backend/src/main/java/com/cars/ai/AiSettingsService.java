package com.cars.ai;

import com.cars.ai.dto.AiSettingResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.concurrent.ConcurrentHashMap;

@Service
@RequiredArgsConstructor
public class AiSettingsService {

    private final AiSettingRepository repository;

    private final ConcurrentHashMap<String, CacheEntry> cache = new ConcurrentHashMap<>();
    private static final long TTL_MS = 60_000;

    public String get(String key, String defaultValue) {
        CacheEntry cached = cache.get(key);
        long now = System.currentTimeMillis();
        if (cached != null && now - cached.at < TTL_MS) {
            return cached.value;
        }
        String value = repository.findById(key).map(AiSetting::getValue).orElse(defaultValue);
        cache.put(key, new CacheEntry(value, now));
        return value;
    }

    public boolean getBoolean(String key, boolean defaultValue) {
        return Boolean.parseBoolean(get(key, String.valueOf(defaultValue)));
    }

    public double getDouble(String key, double defaultValue) {
        try {
            return Double.parseDouble(get(key, String.valueOf(defaultValue)));
        } catch (NumberFormatException e) {
            return defaultValue;
        }
    }

    @Transactional(readOnly = true)
    public List<AiSettingResponse> listAll() {
        return repository.findAll().stream().map(AiSettingResponse::from).toList();
    }

    @Transactional
    public AiSettingResponse update(String key, String value, Long updatedBy) {
        AiSetting setting = repository.findById(key).orElseGet(() ->
                AiSetting.builder().key(key).description(key).build());
        setting.setValue(value);
        setting.setUpdatedBy(updatedBy);
        AiSetting saved = repository.save(setting);
        cache.put(key, new CacheEntry(value, System.currentTimeMillis()));
        return AiSettingResponse.from(saved);
    }

    public void invalidate() {
        cache.clear();
    }

    private record CacheEntry(String value, long at) {}
}
