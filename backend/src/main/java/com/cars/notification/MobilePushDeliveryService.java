package com.cars.notification;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class MobilePushDeliveryService {

    private final PushSubscriptionRepository subscriptions;
    private final MobilePushGateway gateway;

    @Async
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    public void deliver(MobilePushEvent event) {
        List<PushSubscription> active =
                subscriptions.findByUserIdAndRevokedAtIsNull(event.userId());
        if (active.isEmpty()) return;
        try {
            List<MobilePushGateway.Result> results = gateway.send(
                    active.stream()
                            .map(item -> new MobilePushGateway.Target(item.getProviderToken()))
                            .toList(),
                    event.title(), event.body(), event.data());
            List<java.util.UUID> invalidIds = new ArrayList<>();
            for (int index = 0; index < Math.min(active.size(), results.size()); index++) {
                if (results.get(index).invalidToken()) invalidIds.add(active.get(index).getId());
            }
            if (!invalidIds.isEmpty()) {
                subscriptions.revokeInvalidSubscriptions(invalidIds, LocalDateTime.now());
            }
        } catch (RuntimeException exception) {
            // Notification persistence is authoritative; provider outages must not roll it back.
            log.warn("Mobile push delivery failed for userId={}", event.userId(), exception);
        }
    }
}
