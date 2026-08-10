package com.cars.notification;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/** Default when Redis is off — fine for a single instance (local dev, one EB instance). */
@Component
@ConditionalOnProperty(name = "app.redis.enabled", havingValue = "false", matchIfMissing = true)
public class LocalWsTicketStore implements WsTicketStore {

    private static final long TTL_SECONDS = 30;

    private record Entry(Long userId, String username, Instant expiresAt) {}

    private final Map<String, Entry> tickets = new ConcurrentHashMap<>();

    @Override
    public String issue(Long userId, String username) {
        String ticket = UUID.randomUUID().toString();
        tickets.put(ticket, new Entry(userId, username, Instant.now().plusSeconds(TTL_SECONDS)));
        return ticket;
    }

    @Override
    public Ticket consume(String ticket) {
        if (ticket == null || ticket.isBlank()) return null;
        Entry entry = tickets.remove(ticket);
        if (entry == null || entry.expiresAt().isBefore(Instant.now())) {
            return null;
        }
        return new Ticket(entry.userId(), entry.username());
    }
}
