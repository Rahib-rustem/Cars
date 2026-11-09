package com.cars.analytics;

import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Reads the dealer's analytics: views and phone reveals from `listing_daily_stats`, favorites and
 * inquiries counted live from their own tables (so a removed favorite no longer counts). All ranges
 * are inclusive Baku days. Callers check ownership — this class only counts.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ListingStatsService {

    public record StatsTotals(long views, long phoneReveals, long favorites, long inquiries) {
        public static final StatsTotals ZERO = new StatsTotals(0, 0, 0, 0);
    }

    public record DayStats(LocalDate day, long views, long phoneReveals, long favorites, long inquiries) {
    }

    private final NamedParameterJdbcTemplate jdbc;

    /** 30/7-day style totals for each of the given listings (missing listings → {@link StatsTotals#ZERO}). */
    public Map<Long, StatsTotals> totalsForCars(Collection<Long> carIds, LocalDate from, LocalDate to) {
        Map<Long, long[]> acc = new HashMap<>();
        if (carIds == null || carIds.isEmpty()) {
            return Map.of();
        }
        MapSqlParameterSource p = range(from, to).addValue("ids", carIds);
        jdbc.query("""
                SELECT car_id, COALESCE(SUM(views), 0) AS v, COALESCE(SUM(phone_reveals), 0) AS r
                FROM listing_daily_stats
                WHERE car_id IN (:ids) AND day BETWEEN :from AND :to
                GROUP BY car_id
                """, p, rs -> {
            long[] a = acc.computeIfAbsent(rs.getLong("car_id"), k -> new long[4]);
            a[0] = rs.getLong("v");
            a[1] = rs.getLong("r");
        });
        jdbc.query("""
                SELECT car_id, COUNT(*) AS n FROM favorites
                WHERE car_id IN (:ids) AND created_at >= :start AND created_at < :end
                GROUP BY car_id
                """, p, rs -> {
            acc.computeIfAbsent(rs.getLong("car_id"), k -> new long[4])[2] = rs.getLong("n");
        });
        jdbc.query("""
                SELECT car_id, COUNT(*) AS n FROM inquiries
                WHERE car_id IN (:ids) AND created_at >= :start AND created_at < :end
                GROUP BY car_id
                """, p, rs -> {
            acc.computeIfAbsent(rs.getLong("car_id"), k -> new long[4])[3] = rs.getLong("n");
        });
        Map<Long, StatsTotals> out = new HashMap<>();
        for (Long id : carIds) {
            long[] a = acc.get(id);
            out.put(id, a == null ? StatsTotals.ZERO : new StatsTotals(a[0], a[1], a[2], a[3]));
        }
        return out;
    }

    /** Totals over every listing the dealer has (any status). */
    public StatsTotals totalsForDealer(Long dealerId, LocalDate from, LocalDate to) {
        MapSqlParameterSource p = range(from, to).addValue("dealerId", dealerId);
        long[] vr = new long[2];
        jdbc.query("""
                SELECT COALESCE(SUM(s.views), 0) AS v, COALESCE(SUM(s.phone_reveals), 0) AS r
                FROM listing_daily_stats s JOIN cars c ON c.id = s.car_id
                WHERE c.dealer_id = :dealerId AND s.day BETWEEN :from AND :to
                """, p, rs -> {
            vr[0] = rs.getLong("v");
            vr[1] = rs.getLong("r");
        });
        Long favorites = jdbc.queryForObject("""
                SELECT COUNT(*) FROM favorites f JOIN cars c ON c.id = f.car_id
                WHERE c.dealer_id = :dealerId AND f.created_at >= :start AND f.created_at < :end
                """, p, Long.class);
        Long inquiries = jdbc.queryForObject("""
                SELECT COUNT(*) FROM inquiries i JOIN cars c ON c.id = i.car_id
                WHERE c.dealer_id = :dealerId AND i.created_at >= :start AND i.created_at < :end
                """, p, Long.class);
        return new StatsTotals(vr[0], vr[1], nz(favorites), nz(inquiries));
    }

    /** One row per Baku day in [from, to], days without activity filled with zeros. */
    public List<DayStats> dailyForCar(Long carId, LocalDate from, LocalDate to) {
        Map<LocalDate, long[]> byDay = new HashMap<>();
        MapSqlParameterSource p = range(from, to).addValue("carId", carId);
        jdbc.query("""
                SELECT day, views, phone_reveals FROM listing_daily_stats
                WHERE car_id = :carId AND day BETWEEN :from AND :to
                """, p, rs -> {
            long[] a = byDay.computeIfAbsent(rs.getDate("day").toLocalDate(), k -> new long[4]);
            a[0] = rs.getLong("views");
            a[1] = rs.getLong("phone_reveals");
        });
        bucket(byDay, 2, jdbc.queryForList("""
                SELECT created_at FROM favorites
                WHERE car_id = :carId AND created_at >= :start AND created_at < :end
                """, p, LocalDateTime.class));
        bucket(byDay, 3, jdbc.queryForList("""
                SELECT created_at FROM inquiries
                WHERE car_id = :carId AND created_at >= :start AND created_at < :end
                """, p, LocalDateTime.class));
        List<DayStats> days = new ArrayList<>();
        for (LocalDate d = from; !d.isAfter(to); d = d.plusDays(1)) {
            long[] a = byDay.getOrDefault(d, new long[4]);
            days.add(new DayStats(d, a[0], a[1], a[2], a[3]));
        }
        return days;
    }

    private static void bucket(Map<LocalDate, long[]> byDay, int slot, List<LocalDateTime> timestamps) {
        for (LocalDateTime t : timestamps) {
            byDay.computeIfAbsent(AnalyticsDays.bakuDayOf(t), k -> new long[4])[slot]++;
        }
    }

    private static MapSqlParameterSource range(LocalDate from, LocalDate to) {
        return new MapSqlParameterSource()
                .addValue("from", from)
                .addValue("to", to)
                .addValue("start", AnalyticsDays.startOf(from))
                .addValue("end", AnalyticsDays.startOf(to.plusDays(1)));
    }

    private static long nz(Long value) {
        return value == null ? 0 : value;
    }
}
