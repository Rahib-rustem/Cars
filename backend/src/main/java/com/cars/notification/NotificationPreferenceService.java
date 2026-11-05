package com.cars.notification;

import com.cars.common.ApiErrors;
import com.cars.common.ErrorCode;
import com.cars.user.Role;
import com.cars.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Per-user on/off switches for notification categories that are a convenience, not a must
 * (a rejected listing or a new inquiry is never switchable). No stored row means "on".
 */
@Service
@RequiredArgsConstructor
public class NotificationPreferenceService {

    /** The categories a user may switch off, and which role sees each one. */
    static final Map<NotificationCategory, Set<Role>> CONFIGURABLE = Map.of(
            NotificationCategory.WEEKLY_REPORT, Set.of(Role.DEALER)
    );

    public record Preference(NotificationCategory category, boolean enabled) {
    }

    private final JdbcTemplate jdbc;

    public boolean isEnabled(Long userId, NotificationCategory category) {
        List<Boolean> rows = jdbc.queryForList(
                "SELECT enabled FROM notification_preferences WHERE user_id = ? AND category = ?",
                Boolean.class, userId, category.name());
        return rows.isEmpty() || Boolean.TRUE.equals(rows.get(0));
    }

    /** The switches this user's role has, with their current value. */
    public List<Preference> list(User user) {
        Map<String, Boolean> stored = new HashMap<>();
        jdbc.query("SELECT category, enabled FROM notification_preferences WHERE user_id = ?",
                rs -> {
                    stored.put(rs.getString("category"), rs.getBoolean("enabled"));
                }, user.getId());
        return CONFIGURABLE.entrySet().stream()
                .filter(e -> e.getValue().contains(user.getRole()))
                .map(e -> new Preference(e.getKey(), stored.getOrDefault(e.getKey().name(), true)))
                .sorted(java.util.Comparator.comparing(p -> p.category().name()))
                .toList();
    }

    public Preference set(User user, NotificationCategory category, boolean enabled) {
        Set<Role> roles = CONFIGURABLE.get(category);
        if (roles == null || !roles.contains(user.getRole())) {
            throw ApiErrors.badRequest(ErrorCode.NOTIFICATION_PREFERENCE_NOT_CONFIGURABLE);
        }
        jdbc.update("""
                INSERT INTO notification_preferences (user_id, category, enabled, updated_at) VALUES (?, ?, ?, now())
                ON CONFLICT (user_id, category) DO UPDATE SET enabled = EXCLUDED.enabled, updated_at = now()
                """, user.getId(), category.name(), enabled);
        return new Preference(category, enabled);
    }
}
