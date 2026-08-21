package com.cars.ai;

import com.cars.notification.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class AiUsageService {

    private static final DateTimeFormatter MONTH_KEY = DateTimeFormatter.ofPattern("yyyy-MM");

    private final AiUsageLogRepository repository;
    private final AiSettingRepository settingRepository;
    private final AiSettingsService settingsService;
    private final NotificationService notificationService;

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
        checkBudgetThresholds();
    }

    /** Fires an admin notification at most once per threshold per calendar month — tracked via
     * a small ai_settings row so a restart or a burst of concurrent calls never re-spams admins
     * for a threshold already crossed this month. Best-effort: never blocks moderation. */
    private void checkBudgetThresholds() {
        try {
            BigDecimal spend = monthToDateSpend();
            double budget = settingsService.getDouble("ai_monthly_budget_usd", 50);
            double hardCap = settingsService.getDouble("ai_hard_cap_usd", 100);
            String month = LocalDate.now().format(MONTH_KEY);

            if (spend.doubleValue() >= hardCap) {
                alertOnce("ai_budget_alert_hardcap_month", month, true, spend, hardCap);
            } else if (spend.doubleValue() >= budget) {
                alertOnce("ai_budget_alert_budget_month", month, false, spend, budget);
            }
        } catch (Exception e) {
            log.warn("AI budget threshold check failed: {}", e.getMessage());
        }
    }

    private void alertOnce(String settingKey, String month, boolean hardCap, BigDecimal spend, double threshold) {
        String alreadyAlertedMonth = settingRepository.findById(settingKey).map(AiSetting::getValue).orElse(null);
        if (month.equals(alreadyAlertedMonth)) {
            return;
        }
        settingRepository.save(AiSetting.builder().key(settingKey).value(month).build());
        notificationService.aiBudgetAlert(hardCap, spend, threshold);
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
