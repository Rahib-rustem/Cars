package com.cars.analytics;

import com.cars.analytics.ListingStatsService.StatsTotals;
import com.cars.notification.NotificationCategory;
import com.cars.notification.NotificationPreferenceService;
import com.cars.notification.NotificationService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.List;

/**
 * Monday morning: each dealer gets last week's (Mon–Sun, Baku) views, phone reveals and inquiries as
 * an in-app + push notification. Skipped for a dealer with no activity at all, a disabled account,
 * or one who switched the report off. `dealer_weekly_reports` makes it once per dealer per week even
 * if several instances run the job; a failed send releases that row so the next run retries it.
 * Off unless {@code app.dealer.weekly-report.enabled=true}.
 */
@Slf4j
@Component
public class DealerWeeklyReportJob {

    public record Summary(int sent, int skipped, int failed) {
    }

    private record DealerRow(long dealerId, long userId) {
    }

    private final JdbcTemplate jdbc;
    private final ListingStatsService stats;
    private final NotificationService notifications;
    private final NotificationPreferenceService preferences;
    private final boolean enabled;
    private final Clock clock;

    @Autowired
    public DealerWeeklyReportJob(JdbcTemplate jdbc, ListingStatsService stats, NotificationService notifications,
                                 NotificationPreferenceService preferences,
                                 @Value("${app.dealer.weekly-report.enabled:false}") boolean enabled) {
        this(jdbc, stats, notifications, preferences, enabled, Clock.system(AnalyticsDays.BAKU));
    }

    DealerWeeklyReportJob(JdbcTemplate jdbc, ListingStatsService stats, NotificationService notifications,
                          NotificationPreferenceService preferences, boolean enabled, Clock clock) {
        this.jdbc = jdbc;
        this.stats = stats;
        this.notifications = notifications;
        this.preferences = preferences;
        this.enabled = enabled;
        this.clock = clock;
    }

    @Scheduled(cron = "${app.dealer.weekly-report.cron:0 0 9 * * MON}", zone = "Asia/Baku")
    public void run() {
        if (!enabled) {
            return;
        }
        LocalDate lastMonday = LocalDate.now(clock)
                .with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY))
                .minusWeeks(1);
        Summary summary = runForWeek(lastMonday);
        log.info("Weekly dealer report for week of {}: sent {}, skipped {}, failed {}",
                lastMonday, summary.sent(), summary.skipped(), summary.failed());
    }

    /** Sends the report for the Mon–Sun week starting {@code weekStart}. */
    public Summary runForWeek(LocalDate weekStart) {
        LocalDate weekEnd = weekStart.plusDays(6);
        List<DealerRow> dealers = jdbc.query("""
                SELECT d.id AS dealer_id, u.id AS user_id
                FROM dealers d JOIN users u ON u.id = d.user_id
                WHERE u.enabled = TRUE AND COALESCE(u.disabled, FALSE) = FALSE
                ORDER BY d.id
                """, (rs, i) -> new DealerRow(rs.getLong("dealer_id"), rs.getLong("user_id")));
        int sent = 0;
        int skipped = 0;
        int failed = 0;
        for (DealerRow dealer : dealers) {
            try {
                if (!preferences.isEnabled(dealer.userId(), NotificationCategory.WEEKLY_REPORT)) {
                    skipped++;
                    continue;
                }
                StatsTotals week = stats.totalsForDealer(dealer.dealerId(), weekStart, weekEnd);
                if (week.views() == 0 && week.phoneReveals() == 0 && week.inquiries() == 0) {
                    skipped++;
                    continue;
                }
                int claimed = jdbc.update(
                        "INSERT INTO dealer_weekly_reports (dealer_id, week_start) VALUES (?, ?) ON CONFLICT DO NOTHING",
                        dealer.dealerId(), weekStart);
                if (claimed == 0) {
                    skipped++;
                    continue;
                }
                try {
                    notifications.weeklyDealerReport(dealer.userId(), week.views(), week.phoneReveals(), week.inquiries());
                    sent++;
                } catch (RuntimeException e) {
                    jdbc.update("DELETE FROM dealer_weekly_reports WHERE dealer_id = ? AND week_start = ?",
                            dealer.dealerId(), weekStart);
                    throw e;
                }
            } catch (RuntimeException e) {
                failed++;
                log.warn("Weekly dealer report failed for dealer {} (week of {})", dealer.dealerId(), weekStart, e);
            }
        }
        return new Summary(sent, skipped, failed);
    }
}
