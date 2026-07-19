package com.cars.ai;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AiUsageService {

    private final AiUsageLogRepository repository;

    @Transactional
    public void log(String service, String feature, Long userId, Integer tokens, BigDecimal costUsd, boolean success) {
        repository.save(AiUsageLog.builder()
                .service(service)
                .feature(feature)
                .userId(userId)
                .tokensUsed(tokens)
                .costUsd(costUsd != null ? costUsd : BigDecimal.ZERO)
                .success(success)
                .build());
    }

    @Transactional(readOnly = true)
    public Page<AiUsageLog> page(Pageable pageable) {
        return repository.findAllByOrderByCreatedAtDesc(pageable);
    }

    @Transactional(readOnly = true)
    public BigDecimal monthToDateSpend() {
        return repository.sumCostSince(startOfMonth());
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> serviceStats() {
        List<Map<String, Object>> out = new ArrayList<>();
        for (Object[] row : repository.aggregateByServiceSince(startOfMonth())) {
            Map<String, Object> m = new HashMap<>();
            m.put("service", row[0]);
            m.put("calls", row[1]);
            m.put("costUsd", row[2]);
            m.put("successRate", row[3]);
            out.add(m);
        }
        return out;
    }

    private static LocalDateTime startOfMonth() {
        return LocalDate.now().withDayOfMonth(1).atTime(LocalTime.MIN);
    }
}
