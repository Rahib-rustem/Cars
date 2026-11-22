package com.cars.dealer;

import com.cars.content.FrontendRevalidateService;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

/**
 * Before 2026-11-16 nothing told the frontend that a salon went live, offline, was blocked, deleted
 * or had a profile change approved — the directory and the salon page served the old state.
 * Case: docs/flows/dealer-onboarding/CASES.md DO-073.
 */
@SpringBootTest
class DealerPublicPageListenerIntegrationTest {

    @MockitoBean private FrontendRevalidateService revalidate;
    @Autowired private DealerRepository dealerRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private DealerSalonService salons;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private PlatformTransactionManager txManager;
    private TransactionTemplate tx;
    private final List<Long> users = new ArrayList<>();

    @BeforeEach
    void setUp() {
        tx = new TransactionTemplate(txManager);
    }

    @AfterEach
    void cleanUp() {
        for (Long id : users) {
            jdbc.update("DELETE FROM dealers WHERE user_id = ?", id);
            jdbc.update("DELETE FROM notifications WHERE user_id = ?", id);
            jdbc.update("DELETE FROM users WHERE id = ?", id);
        }
    }

    private User owner() {
        User u = userRepository.save(User.builder()
                .email("listener-" + System.nanoTime() + "@example.com")
                .password("")
                .firstName("Listener")
                .lastName("Test")
                .phone("+99455" + (1000000 + ThreadLocalRandom.current().nextInt(9000000)))
                .role(Role.DEALER)
                .build());
        users.add(u.getId());
        return u;
    }

    private Dealer salon(User owner, String slug, SalonStatus status) {
        Dealer d = Dealer.builder().companyName("Listener " + slug).slug(slug).user(owner).build();
        d.setSalonStatus(status);
        return dealerRepository.save(d);
    }

    @Test
    void everyWriteInOneTransaction_refreshesTheSalonOnceAfterCommit() {
        User owner = owner();
        String slug = "listener-" + System.nanoTime();
        tx.executeWithoutResult(s -> {
            Dealer d = salon(owner, slug, SalonStatus.READY);
            dealerRepository.flush();
            d.setDescription("first");
            dealerRepository.saveAndFlush(d);
            d.setDescription("second");
            dealerRepository.saveAndFlush(d);
            // nothing before commit — the page must read the committed row
            verify(revalidate, never()).revalidateDealer(anyString());
        });
        verify(revalidate, times(1)).revalidateDealer(slug);
    }

    @Test
    void aRolledBackWrite_refreshesNothing() {
        User owner = owner();
        tx.executeWithoutResult(s -> {
            salon(owner, "listener-rollback-" + System.nanoTime(), SalonStatus.READY);
            dealerRepository.flush();
            s.setRollbackOnly();
        });
        verify(revalidate, never()).revalidateDealer(anyString());
    }

    @Test
    void theOwnerTakesTheSalonOffline_itsPagesRefresh() {
        User owner = owner();
        String slug = "listener-offline-" + System.nanoTime();
        salon(owner, slug, SalonStatus.ACTIVE);
        org.mockito.Mockito.clearInvocations(revalidate);

        salons.deactivate(owner.getId());

        verify(revalidate, times(1)).revalidateDealer(slug);
    }
}
