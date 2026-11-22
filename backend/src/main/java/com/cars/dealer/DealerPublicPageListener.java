package com.cars.dealer;

import com.cars.content.FrontendRevalidateService;
import jakarta.persistence.PostPersist;
import jakarta.persistence.PostRemove;
import jakarta.persistence.PostUpdate;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.util.LinkedHashSet;
import java.util.Set;

/**
 * Refreshes a salon's public pages whenever its row is written — every path that publishes, takes
 * offline, blocks, deletes or approves a salon goes through here, so none of them can forget to.
 * Runs after commit (the page must read the committed row) and once per salon per transaction.
 * The service is looked up on use: Hibernate builds this listener while the entity manager is
 * still being created, and the service's own dependencies (SlugService → CarRepository) need it.
 */
@Component
@RequiredArgsConstructor
public class DealerPublicPageListener {

    private static final String PENDING = DealerPublicPageListener.class.getName() + ".slugs";

    private final ObjectProvider<FrontendRevalidateService> revalidate;

    @PostPersist
    @PostUpdate
    @PostRemove
    void dealerWritten(Dealer dealer) {
        String slug = dealer.getSlug();
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            revalidate.getObject().revalidateDealer(slug);
            return;
        }
        @SuppressWarnings("unchecked")
        Set<String> pending = (Set<String>) TransactionSynchronizationManager.getResource(PENDING);
        if (pending == null) {
            Set<String> slugs = new LinkedHashSet<>();
            TransactionSynchronizationManager.bindResource(PENDING, slugs);
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    slugs.forEach(revalidate.getObject()::revalidateDealer);
                }

                @Override
                public void afterCompletion(int status) {
                    TransactionSynchronizationManager.unbindResourceIfPossible(PENDING);
                }
            });
            pending = slugs;
        }
        pending.add(slug == null ? "" : slug);
    }
}
